//! Token use of each Claude Code session in a pane, for the tab header. A
//! session's pane carries its id (the `claude_session` token dotfiles'
//! `herdr-attention` reports from Claude Code's hooks; Herdr cuts a token at
//! 80 characters, too short for the transcript's path), its transcript is
//! `~/.claude/projects/<project>/<id>.jsonl`, and every response in it
//! records its `usage`. Subagents write
//! theirs beside it, in `<session>/subagents/*.jsonl`, and count toward the
//! session. Files are read from where the last read stopped, so polling is
//! cheap once a transcript has been read whole. A session's use also carries
//! the last time any of those files was written, and its latest prompt.

use serde::Serialize;
use serde_json::Value;
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::UNIX_EPOCH;

/// Minutes of history returned: the plan's 5-hour window and some slack.
const HISTORY_MINUTES: i64 = 6 * 60;
/// How far back [`Cache::history`] reaches: the dialog's seven calendar days
/// begin up to eight days ago.
const WEEK_SECONDS: i64 = 8 * 86_400;
/// The grain of [`Cache::history`]: fine enough for the 5-hour chart, coarse
/// enough to send a week of it every poll.
const BUCKET_SECONDS: i64 = 5 * 60;

/// Folders kept per session, most recent first: enough to see past a scratch
/// folder or two back to the one it works in.
const MAX_CWDS: usize = 8;

/// The tools that write a file, and the input naming it.
const WRITING_TOOLS: [(&str, &str); 4] = [
    ("Write", "file_path"),
    ("Edit", "file_path"),
    ("MultiEdit", "file_path"),
    ("NotebookEdit", "notebook_path"),
];

/// Characters of a prompt kept, for the tab header's tooltip: all of one you
/// typed, and only the start of a pasted wall of text, which would otherwise
/// travel to the webview every poll.
const MAX_PROMPT_CHARS: usize = 500;

/// Tokens by kind, as the API's `usage` reports them.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
pub struct Tokens {
    pub input: u64,
    pub output: u64,
    pub cache_read: u64,
    /// Cache writes kept 5 minutes and 1 hour, which cost differently.
    pub cache_write_5m: u64,
    pub cache_write_1h: u64,
}

impl Tokens {
    fn add(&mut self, other: Tokens) {
        self.input += other.input;
        self.output += other.output;
        self.cache_read += other.cache_read;
        self.cache_write_5m += other.cache_write_5m;
        self.cache_write_1h += other.cache_write_1h;
    }

    fn sub(&mut self, other: Tokens) {
        self.input = self.input.saturating_sub(other.input);
        self.output = self.output.saturating_sub(other.output);
        self.cache_read = self.cache_read.saturating_sub(other.cache_read);
        self.cache_write_5m = self.cache_write_5m.saturating_sub(other.cache_write_5m);
        self.cache_write_1h = self.cache_write_1h.saturating_sub(other.cache_write_1h);
    }

    /// The prompt this response was given: what the session's context holds.
    fn prompt(&self) -> u64 {
        self.input + self.cache_read + self.cache_write_5m + self.cache_write_1h
    }
}

/// One minute's tokens; `at` is its start in Unix seconds.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Minute {
    pub at: i64,
    #[serde(flatten)]
    pub tokens: Tokens,
}

/// A session's use, as the webview shows it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SessionUsage {
    /// The model of its last response, e.g. `claude-opus-5-5`.
    pub model: Option<String>,
    /// The last response's prompt: the context the next turn starts from.
    pub context: u64,
    /// Its tokens, subagents included, by minute over the last six hours.
    pub minutes: Vec<Minute>,
    /// When its transcript or a subagent's last changed, in Unix seconds. A
    /// session busy in a subagent leaves its own file alone.
    pub written_at: Option<i64>,
    /// When its last message was, a subagent's included, in Unix seconds and to
    /// the minute for a response. Unlike `written_at` nothing else moves it:
    /// Claude Code also touches the transcripts of sessions long idle.
    pub message_at: Option<i64>,
    /// When it began: its transcript's first timestamp, in Unix seconds.
    pub started_at: Option<i64>,
    /// Its latest prompt, cut to [`MAX_PROMPT_CHARS`].
    pub prompt: Option<String>,
    /// The folders it has worked in, latest first, each once. Entering a
    /// worktree moves Claude Code's own folder, not its process's, so only
    /// the transcript knows.
    pub cwds: Vec<String>,
    /// The folders of the files it has written, latest first, each once. A
    /// session can work in a worktree it never moved into, by its paths alone.
    pub edited: Vec<String>,
}

/// A project's use over the last week, in five-minute buckets.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct ProjectUsage {
    pub name: String,
    pub minutes: Vec<Minute>,
}

/// What has been read of one file.
#[derive(Debug, Default)]
struct FileState {
    offset: u64,
    /// Each response's minute and tokens by message id. A response can be
    /// written more than once as it streams; the last copy counts.
    responses: HashMap<String, (i64, Tokens)>,
    minutes: BTreeMap<i64, Tokens>,
    model: Option<String>,
    context: u64,
    /// See [`SessionUsage::started_at`].
    started_at: Option<i64>,
    /// See [`SessionUsage::message_at`].
    message_at: Option<i64>,
    /// Where it started: the session may `cd` into a subfolder later.
    cwd: Option<String>,
    /// The latest prompt typed or pasted into it.
    prompt: Option<String>,
    /// See [`SessionUsage::cwds`].
    cwds: Vec<String>,
    /// See [`SessionUsage::edited`].
    edited: Vec<String>,
}

impl FileState {
    /// Reads what was appended since the last call; starts over when the
    /// file shrank, as a rewritten transcript does.
    fn update(&mut self, path: &Path) -> std::io::Result<()> {
        let mut file = File::open(path)?;
        let len = file.metadata()?.len();
        if len < self.offset {
            *self = FileState::default();
        }
        if len == self.offset {
            return Ok(());
        }
        file.seek(SeekFrom::Start(self.offset))?;
        let mut bytes = Vec::new();
        file.read_to_end(&mut bytes)?;
        // A line still being written is left for the next read.
        let Some(end) = bytes.iter().rposition(|&b| b == b'\n') else {
            return Ok(());
        };
        for line in bytes[..end].split(|&b| b == b'\n') {
            self.line(line);
        }
        self.offset += end as u64 + 1;
        Ok(())
    }

    fn line(&mut self, line: &[u8]) {
        // A transcript opens with a few short lines that carry no time, and a
        // snapshot's sits deeper down, so this parses little and never again.
        if self.started_at.is_none()
            && let Ok(value) = serde_json::from_slice::<Value>(line)
        {
            self.started_at = value
                .get("timestamp")
                .and_then(Value::as_str)
                .and_then(unix_seconds);
        }
        // JSON escapes a quote inside a string, so these cannot match text. It
        // spares parsing the tool results, by far the largest lines.
        if contains(line, b"\"kind\":\"human\"")
            && let Ok(value) = serde_json::from_slice::<Value>(line)
            && let Some(prompt) = prompt(&value)
        {
            self.prompt = Some(prompt);
            let at = value.get("timestamp").and_then(Value::as_str);
            self.message_at = self.message_at.max(at.and_then(unix_seconds));
        }
        // Most lines are not responses; skip them before parsing.
        if !contains(line, b"\"usage\"") {
            return;
        }
        let Ok(value) = serde_json::from_slice::<Value>(line) else {
            return;
        };
        let Some(response) = Response::read(&value) else {
            return;
        };
        self.message_at = self.message_at.max(Some(response.minute));
        if self.cwd.is_none() {
            self.cwd = value.get("cwd").and_then(Value::as_str).map(str::to_owned);
        }
        if let Some((minute, tokens)) = self
            .responses
            .insert(response.id, (response.minute, response.tokens))
            && let Some(bucket) = self.minutes.get_mut(&minute)
        {
            bucket.sub(tokens);
        }
        self.minutes
            .entry(response.minute)
            .or_default()
            .add(response.tokens);
        if !response.sidechain {
            if let Some(cwd) = value.get("cwd").and_then(Value::as_str) {
                latest_first(&mut self.cwds, cwd);
            }
            for folder in written_folders(&value) {
                latest_first(&mut self.edited, folder);
            }
            self.context = response.tokens.prompt();
            if let Some(model) = response.model {
                self.model = Some(model);
            }
        }
    }

}

/// `folder` put first in `list`, once, which keeps [`MAX_CWDS`].
fn latest_first(list: &mut Vec<String>, folder: &str) {
    if list.first().is_some_and(|latest| latest == folder) {
        return;
    }
    list.retain(|known| known != folder);
    list.insert(0, folder.to_owned());
    list.truncate(MAX_CWDS);
}

/// The folders of the files a response's tool calls write, in order.
fn written_folders(value: &Value) -> Vec<&str> {
    let Some(blocks) = value
        .get("message")
        .and_then(|message| message.get("content"))
        .and_then(Value::as_array)
    else {
        return Vec::new();
    };
    blocks
        .iter()
        .filter(|block| block.get("type").and_then(Value::as_str) == Some("tool_use"))
        .filter_map(|block| {
            let name = block.get("name")?.as_str()?;
            let (_, key) = WRITING_TOOLS.iter().find(|(tool, _)| *tool == name)?;
            let path = block.get("input")?.get(key)?.as_str()?;
            Path::new(path).parent()?.to_str()
        })
        .filter(|folder| folder.starts_with('/'))
        .collect()
}

/// One response line of a transcript.
struct Response {
    id: String,
    minute: i64,
    tokens: Tokens,
    model: Option<String>,
    sidechain: bool,
}

impl Response {
    fn read(value: &Value) -> Option<Self> {
        if value.get("type")?.as_str()? != "assistant" {
            return None;
        }
        let message = value.get("message")?;
        let usage = message.get("usage")?;
        let count =
            |object: &Value, key: &str| object.get(key).and_then(Value::as_u64).unwrap_or(0);
        let written = count(usage, "cache_creation_input_tokens");
        let (cache_write_5m, cache_write_1h) = match usage.get("cache_creation") {
            Some(split) => (
                count(split, "ephemeral_5m_input_tokens"),
                count(split, "ephemeral_1h_input_tokens"),
            ),
            None => (written, 0),
        };
        let model = message
            .get("model")
            .and_then(Value::as_str)
            .filter(|model| !model.starts_with('<'))
            .map(str::to_owned);
        Some(Self {
            id: message.get("id")?.as_str()?.to_owned(),
            minute: unix_seconds(value.get("timestamp")?.as_str()?)? / 60 * 60,
            tokens: Tokens {
                input: count(usage, "input_tokens"),
                output: count(usage, "output_tokens"),
                cache_read: count(usage, "cache_read_input_tokens"),
                cache_write_5m,
                cache_write_1h,
            },
            model,
            sidechain: value
                .get("isSidechain")
                .and_then(Value::as_bool)
                .unwrap_or(false),
        })
    }
}

/// The prompt of a transcript line someone typed or pasted. Claude Code marks
/// those `origin: {kind: human}`, and only those: tool results, hook output,
/// task notifications, skill text, interruptions, compaction summaries and
/// `/exit`'s wrapper have no such origin or another kind. A command's wrapper is
/// refused by its tag too, in case another command or version marks it human.
fn prompt(value: &Value) -> Option<String> {
    let flag = |key: &str| value.get(key).and_then(Value::as_bool).unwrap_or(false);
    if value.get("type")?.as_str()? != "user" || flag("isSidechain") || flag("isMeta") {
        return None;
    }
    if value.get("origin")?.get("kind")?.as_str()? != "human" {
        return None;
    }
    let text = match value.get("message")?.get("content")? {
        Value::String(text) => text.clone(),
        Value::Array(blocks) => blocks
            .iter()
            .filter(|block| block.get("type").and_then(Value::as_str) == Some("text"))
            .filter_map(|block| block.get("text")?.as_str())
            .collect::<Vec<_>>()
            .join("\n"),
        _ => return None,
    };
    let text = without_paste_tags(&text);
    let text = text.trim();
    let wrapper = ["<command-", "<local-command-", "<bash-"]
        .iter()
        .any(|tag| text.starts_with(tag));
    if text.is_empty() || wrapper {
        return None;
    }
    Some(match text.char_indices().nth(MAX_PROMPT_CHARS) {
        Some((end, _)) => format!("{}…", text[..end].trim_end()),
        None => text.to_owned(),
    })
}

/// `text` without the `<pasted_content id="…">` tags around a paste, in which
/// a queued prompt arrives whole.
pub(crate) fn without_paste_tags(text: &str) -> String {
    const NAME: &str = "pasted_content";
    let mut kept = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(at) = rest.find(NAME) {
        let before = &rest[..at];
        let open = before.strip_suffix("</").or(before.strip_suffix('<'));
        match (open, rest[at..].find('>')) {
            (Some(before), Some(close)) => {
                kept.push_str(before);
                rest = &rest[at + close + 1..];
            }
            _ => {
                kept.push_str(&rest[..at + NAME.len()]);
                rest = &rest[at + NAME.len()..];
            }
        }
    }
    kept.push_str(rest);
    kept
}

pub(crate) fn contains(haystack: &[u8], needle: &[u8]) -> bool {
    haystack
        .windows(needle.len())
        .any(|window| window == needle)
}

/// `2026-10-29T09:33:17.123Z` in Unix seconds; transcripts write UTC.
fn unix_seconds(timestamp: &str) -> Option<i64> {
    let field = |range: std::ops::Range<usize>| timestamp.get(range)?.parse::<i64>().ok();
    let (year, month, day) = (field(0..4)?, field(5..7)?, field(8..10)?);
    let (hour, minute, second) = (field(11..13)?, field(14..16)?, field(17..19)?);
    if !(1..=12).contains(&month) || !(1..=31).contains(&day) {
        return None;
    }
    // Days from the civil date, after Howard Hinnant's `days_from_civil`.
    let y = if month <= 2 { year - 1 } else { year };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let mp = (month + 9) % 12;
    let doy = (153 * mp + 2) / 5 + day - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = era * 146_097 + doe - 719_468;
    Some(days * 86_400 + hour * 3600 + minute * 60 + second)
}

/// What has been read so far, kept between polls.
#[derive(Default)]
pub struct Cache(Mutex<State>);

#[derive(Default)]
struct State {
    /// Each session's transcript, once found.
    transcripts: HashMap<String, PathBuf>,
    files: HashMap<PathBuf, FileState>,
}

impl Cache {
    /// Each session's use, by id; `None` for an id that is not a UUID or
    /// whose transcript is not under `projects` or cannot be read.
    pub fn read(
        &self,
        projects: &Path,
        sessions: &[String],
        now: i64,
    ) -> Vec<Option<SessionUsage>> {
        let Ok(mut state) = self.0.lock() else {
            return vec![None; sessions.len()];
        };
        sessions
            .iter()
            .map(|id| {
                let transcript = state.transcript(projects, id)?;
                session(&mut state.files, &transcript, now)
            })
            .collect()
    }

    /// The transcript of a session; `None` as for [`Cache::read`].
    pub fn transcript(&self, projects: &Path, session: &str) -> Option<PathBuf> {
        self.0.lock().ok()?.transcript(projects, session)
    }

    /// Every project's use over the last week, closed sessions included, from
    /// the transcripts changed in that time. A resumed session repeats
    /// responses in a new file, so each message id counts once across files.
    pub fn history(&self, projects: &Path, now: i64) -> Vec<ProjectUsage> {
        let Ok(mut state) = self.0.lock() else {
            return Vec::new();
        };
        let since = now - WEEK_SECONDS;
        let paths = recent_transcripts(projects, since);
        for path in &paths {
            // One unreadable file should not cost the chart the others.
            let _ = state.files.entry(path.clone()).or_default().update(path);
        }
        let mut seen = HashSet::new();
        let mut buckets = BTreeMap::<&str, BTreeMap<i64, Tokens>>::new();
        for file in paths.iter().filter_map(|path| state.files.get(path)) {
            let name = project_name(file.cwd.as_deref().unwrap_or("unknown"));
            for (id, (minute, tokens)) in &file.responses {
                if *minute >= since && seen.insert(id.as_str()) {
                    buckets
                        .entry(name)
                        .or_default()
                        .entry(minute / BUCKET_SECONDS * BUCKET_SECONDS)
                        .or_default()
                        .add(*tokens);
                }
            }
        }
        buckets
            .into_iter()
            .map(|(name, minutes)| ProjectUsage {
                name: name.to_owned(),
                minutes: minutes
                    .into_iter()
                    .map(|(at, tokens)| Minute { at, tokens })
                    .collect(),
            })
            .collect()
    }
}

/// The transcripts under `projects`, subagents' included, last written from
/// `since` on, in a fixed order so a repeated response always counts for the
/// same file.
fn recent_transcripts(projects: &Path, since: i64) -> Vec<PathBuf> {
    let children = |folder: &Path| {
        std::fs::read_dir(folder)
            .into_iter()
            .flatten()
            .filter_map(|entry| entry.ok().map(|entry| entry.path()))
            .collect::<Vec<_>>()
    };
    let written_since = |path: &PathBuf| written_at(path).is_some_and(|written| written >= since);
    let mut paths: Vec<_> = children(projects)
        .iter()
        .flat_map(|project| children(project))
        .filter(|path| {
            path.extension()
                .is_some_and(|extension| extension == "jsonl")
        })
        .flat_map(|transcript| {
            let mut paths = subagents(&transcript);
            paths.push(transcript);
            paths
        })
        .filter(written_since)
        .collect();
    paths.sort();
    paths
}

/// When a file last changed, in Unix seconds.
fn written_at(path: &Path) -> Option<i64> {
    let modified = std::fs::metadata(path).ok()?.modified().ok()?;
    Some(modified.duration_since(UNIX_EPOCH).ok()?.as_secs() as i64)
}

/// The folder a project goes by: a worktree counts as its main checkout.
fn project_name(cwd: &str) -> &str {
    let root = cwd.split("/.claude/worktrees/").next().unwrap_or(cwd);
    root.rsplit('/').next().unwrap_or(root)
}

impl State {
    /// `<projects>/*/<id>.jsonl`, looked for once and then remembered while
    /// it exists.
    fn transcript(&mut self, projects: &Path, id: &str) -> Option<PathBuf> {
        // The id comes from a pane's metadata, which anything in the pane can set.
        if !is_session_id(id) {
            return None;
        }
        if let Some(path) = self.transcripts.get(id).filter(|path| path.is_file()) {
            return Some(path.clone());
        }
        let name = format!("{id}.jsonl");
        let path = std::fs::read_dir(projects)
            .ok()?
            .filter_map(|entry| entry.ok().map(|entry| entry.path().join(&name)))
            .find(|path| path.is_file())?;
        self.transcripts.insert(id.to_owned(), path.clone());
        Some(path)
    }
}

/// A Claude Code session id: a UUID, so never a path.
pub(crate) fn is_session_id(id: &str) -> bool {
    id.len() == 36
        && id.char_indices().all(|(i, c)| match i {
            8 | 13 | 18 | 23 => c == '-',
            _ => c.is_ascii_hexdigit(),
        })
}

fn session(
    files: &mut HashMap<PathBuf, FileState>,
    transcript: &Path,
    now: i64,
) -> Option<SessionUsage> {
    let main = files.entry(transcript.to_owned()).or_default();
    main.update(transcript).ok()?;
    let (model, context, prompt) = (main.model.clone(), main.context, main.prompt.clone());
    let started_at = main.started_at;
    let mut message_at = main.message_at;
    let cwds = main.cwds.clone();
    let edited = main.edited.clone();
    let mut minutes = main.minutes.clone();
    let mut written = written_at(transcript);
    for path in subagents(transcript) {
        written = written.max(written_at(&path));
        let state = files.entry(path.clone()).or_default();
        if state.update(&path).is_ok() {
            message_at = message_at.max(state.message_at);
            for (at, tokens) in &state.minutes {
                minutes.entry(*at).or_default().add(*tokens);
            }
        }
    }
    let since = now - HISTORY_MINUTES * 60;
    Some(SessionUsage {
        model,
        context,
        minutes: minutes
            .range(since..)
            .filter(|(_, tokens)| **tokens != Tokens::default())
            .map(|(at, tokens)| Minute {
                at: *at,
                tokens: *tokens,
            })
            .collect(),
        written_at: written,
        message_at,
        started_at,
        prompt,
        cwds,
        edited,
    })
}

/// `<session>.jsonl`'s subagent transcripts, in `<session>/subagents/`.
fn subagents(transcript: &Path) -> Vec<PathBuf> {
    let Ok(entries) = std::fs::read_dir(transcript.with_extension("").join("subagents")) else {
        return Vec::new();
    };
    entries
        .filter_map(|entry| entry.ok().map(|entry| entry.path()))
        .filter(|path| {
            path.extension()
                .is_some_and(|extension| extension == "jsonl")
        })
        .collect()
}

#[cfg(test)]
mod tests;
