# Changelog

Newest first. Times are UTC.

## 2027-01-01 18:17 — The app starts Herdr when it is not running

After a restart the app opens at login, before any terminal has started Herdr, and it sat on an empty window where
Reconnect could only fail. It now starts the daemon itself, through the login shell so panes get the usual `PATH`.
Stable and Edge opening together start one daemon between them.

## 2026-12-30 11:15 — The Sessions search reads the conversation

The search box looked only at a session's name, title, first and last prompt, branch, folder and commits, so a session
started with a slash command and a link could not be found by what it was about. It now also matches what was typed
and answered in it, and a row found that way shows the words around the match in place of its last prompt.

## 2026-12-22 17:15 — A file path with spaces in it is one link

⌘-click on `/Users/me/my finances/a.pdf` in a terminal read only the word under the pointer, so it opened nothing. A path
from `/`, `~/`, `./` or `../` now reads on across spaces up to the file's name. When no such file exists, the word
alone opens as before.

## 2026-12-22 12:22 — A pinned tab's pin shows wherever its agent or session is listed

The pin was only on the tab strip and, as a count, on the workspace card. An agent's row now carries it too, in the
Agents tab and on a card, and so does a session open in a pinned tab in the Sessions panel. Clean up marks pinned
sessions and no longer starts them ticked.

## 2026-12-21 20:50 — Sessions panel has a This workspace / All workspaces switch

The way to every workspace's sessions was a small All button beside the search box, and a workspace with no sessions
of its own hid it along with the box. A switch above the search now says whose sessions are listed, This workspace or
All workspaces, and always shows; the search box names what it searches.

## 2026-12-17 11:44 — Clean up closes old sessions in one go

**Clean up…**, beside Older in the Agents tab, lists the older idle sessions, longest idle first, each with how it ended,
its idle time and its memory. Tick the ones to close; the button says how much memory that frees. Those verified done
start ticked; one that left work open, never said how it ended or serves a port does not. Loops, working agents and ones
waiting on you are never listed, and a session that starts working while the dialog is open leaves it. It warns when a
workspace would lose its last tab, which closes it. Closed sessions can be resumed from the Sessions panel. This Mac only.

## 2026-12-17 11:42 — The Agents tab shows which sessions are old and heavy

Each row under Older gives the time since the session's last message and the memory its processes hold, in amber once
it is 3 days idle and holds 200 MB, with a ⚑ when it left work open (hover says what). Its workspace moves to the
hover. Older's heading adds up the memory, and lists every idle agent: it stopped at 20 and hid the oldest. The button
in the tab's head has a third order, by memory. The time comes from the transcript's last message, also in the tab
header's "active … ago": Claude Code touches the files of sessions long idle, which made them look recent.

## 2026-12-12 09:15 — The Agents tab lists by last activity

A clock button in the Agents tab's head swaps the sections by status for one list of every agent, closed sessions' asks
included, by when each last did something: those at work first, then by when their status last changed. The window now
notes every status change, not only going idle, and keeps the choice with the rest of the sidebar's view.

## 2026-12-04 16:39 — A bare file name opens wherever it is in the checkout

⌘-clicking a file name an agent wrote without its folder, such as `towel-holder-back.png` for
`docs/renders/towel-holder-back.png`, now opens it: when it is neither in the pane's folder nor at the checkout's
top, the checkout's file of that name in any folder opens, the newest when several share it.

## 2026-11-28 07:17 — A queue says what it waits for, and a prompt can run now

A loop in another workspace on the same folder, such as a workspace kept for loops, no longer holds that folder's
queue forever: it holds it only while it is working. The next prompt says what it waits for ("Waits for
“loop-trading” in loops, working."), in its queue and in the All view. A waiting prompt's right-click, now also in the
All view, has **Run Now**, which starts it at once in the checkout without waiting its turn.

## 2026-11-27 23:05 — Doable tasks handed to Claude run at once

A task handed to Claude in Doable no longer waits its turn: it starts right away beside its queue, even a busy or
paused one, without the clean-checkout check. One with no repo link goes to a workspace labelled "Doable tasks", so
most tasks no longer sit as a suggestion. Open a workspace with that label once, in the folder its agents should work
in. The queue still waits for such an agent before starting its next prompt.

## 2026-11-27 22:50 — Click a parked note to read it all

Parked notes and Doable suggestions in the queue panel are cut to three lines. Clicking one, or pressing Enter on it,
shows the whole text, and a suggestion's description with it; clicking again cuts it back.

## 2026-11-27 22:14 — Doable tasks say how their agent is doing

A task handed to Claude in Doable's Mac app (state `queued`) joins its repo's queue by itself, with the template its
labels pick, as long as that repo's workspace is open; one that routes nowhere waits as a suggestion, as an `@agent`
task from anywhere else still does. Sending a prompt from a task marks it `running` in Doable, and each outcome its
agent reports sets where it stands: a verified done is `done`, a `left` is `left`, and a `you`, a `not-started` or an
unverified done is `you`, with the note, so Doable puts it in Today. Completing the task and adding a subtask still wait
for a click in the Day dialog.

## 2026-11-27 12:41 — Select and copy terminal text

Dragging in a terminal pane selects its text, and a double-click selects a word, path or URL. ⌘C (Ctrl+Shift+C
off macOS) or Copy on the right-click menu copies it. Before this the window had no selection of its own: text
could only be copied where the program in the pane drew one itself, such as Claude Code's fullscreen mode, and a plain
shell gave nothing. Where the program takes the mouse, Shift-drag still selects. A selection stays inside its pane and
clears on a click, a key, the wheel, or when its pane moves or closes.

## 2026-11-27 09:39 — Tasks come from Doable, not Todoist

The task panel, the status bar's `☐ n today`, quick add, To Doable and Remind in Doable on the Queue panel, `@agent`
suggestions, triage and the Day dialog's write-back now talk to the Doable server instead of Todoist. The token is
the keychain item `doable` (or `DOABLE_TOKEN`); the server is `DOABLE_URL`, else https://doable-chi.vercel.app.
The `todoist.filter` setting is now `doable.view` (`today`, `upcoming`, `inbox`, `project:`, `label:` or `repo:` a
name), `todoist.projects` is `doable.projects`, and a task's repo comes from its repo link rather than an `@repo:`
label. Doable has no comments, so the opened task shows none and `{{task.comments}}` is gone, and an agent waiting
on you no longer writes to the task. A verified done appends its commits to the task's notes before completing it.

## 2026-11-24 18:01 — Tabs and workspaces show the memory their processes hold

The tab header shows how much memory the focused tab's processes hold, and an expanded workspace card shows its total.
Clicking either opens a list of those processes, largest first, with each one's command, tab and pid. A process
belongs to the pane its environment names, or to its parent's. On macOS the figure is the footprint Activity Monitor
shows; resident size leaves out compressed memory, a third of an idle Claude Code. Rescanned every 5 s, on this Mac only.

## 2026-11-24 09:26 — Changes follows an agent into a worktree it only writes in

An agent working in a worktree that sits beside the checkout, as a project's own worktree script makes them, never moves
its folder there: it writes by full path. The Changes panel, tab header and tab marks went on showing the main checkout.
Now the files an agent writes count too: when its latest write in the repo is inside one of its linked worktrees, the pane
is taken to be there.

## 2026-11-19 09:11 — Workspace cards show how many tabs are open

A small, faint number just after a workspace's name counts its tabs. A workspace with a single tab shows none.

## 2026-11-18 10:38 — Agents tab: Older section, and Recent says its range

Recent still holds agents that went idle in the last 12 hours, 10 at most, and hovering its head now says so. Under it, a
new **Older** section, folded at first, lists the other idle agents still open: 20 at most, latest first.

## 2026-11-18 10:45 — Star, name and search closed sessions

The Sessions panel helps find a session again. A star keeps a session in a Starred group on top. Rename (right-click a
row) gives it a name of your own. The search box now looks at the first prompt and the titles of the commits the
session made too, and searches all sessions, not only the newest 200. History is grouped by day. Each row shows its
last commit and its latest outcome (Left for later, Waiting on you, Done), and Unfinished keeps only the open ones.
All shows and searches every workspace's sessions.

## 2026-11-14 12:05 — Todoist view picker moves under the panel's head

The picker sat in the head, where a narrow column cut it to a few letters. It now leads a strip under the head, full
width, with This repo / All beside it and the add and filter boxes below.

## 2026-11-14 11:50 — Loops section folds like Done and Recent

A click on its heading folds the Agents tab's Loops section to one line, and the window remembers it. Open at first.

## 2026-11-14 11:48 — Todoist quick add reads dates, priority, #project and @label

The panel's add box now goes through Todoist's own quick add, so `dentista tomorrow 10am p1 #Personal @agent` sets the
date, priority, project and labels. A task typed without a date is due today, so the Today view shows it; one without a
`#project` goes to the picked project, else the repo's, else the Inbox.

## 2026-11-14 11:44 — Pick the Todoist panel's view: Today, a project, all tasks

The filter name in the Todoist panel's head is now a picker: the `todoist.filter` setting (still what the status bar
counts), Today, Next 7 days, All tasks, or any project with its sub-projects. The choice is kept per window, and adding
a task while a project is picked adds it there. The tick boxes that queued several tasks at once are gone.

## 2026-11-14 11:36 — Agents tab lists /loop sessions under Loops

A session `/loop` will run again stays active for good, so it no longer sits in Done between ticks or in Working
during one: it has a Loops section of its own, after Done. One waiting on you still shows under Needs you.

## 2026-11-14 09:29 — Complete a Todoist task from the panel

Each task in the Todoist panel has a round button at its end, as in Todoist, and an opened task has ✓ Complete. The
task closes in Todoist and leaves the list at once; Undo reopens it. Its open subtasks close with it, and a recurring
task moves to its next date.

## 2026-11-13 14:11 — Todoist panel gets a refresh button

The panel reads Todoist every minute while open, every five minutes closed, and on window focus. A task added in
Todoist could take up to a minute to show; the ↻ in the panel head reads again now and turns while it does.

## 2026-11-13 13:16 — Changes panel drops its new-terminal-tab button

The checkout row keeps VS Code, Finder and copy clone URL; a new tab in the checkout is a click away elsewhere.

## 2026-11-13 13:00 — Tab history arrows read as history, and ‹ › step along the strip

The strip's Back and Forward are curved return arrows (↶ ↷) in their own group, set off from the tabs by a divider.
Hovering one outlines the tab it would go to, or that tab's workspace card when it is elsewhere, and the tooltip names
the workspace. Right-click or a long press lists up to ten tabs from that side of the history; a pick moves through the
history as steps would, so Forward still leads back. New ‹ › beside the tabs go to the previous and next tab on this
strip (⌘⇧[ ⌘⇧]), off when there is only one tab.

## 2026-11-13 12:54 — Todoist @agent tasks, batches and triage

Todoist tasks labelled `@agent` show above the Queue panel's track as suggestions, for its repo or for none; **Queue it**
adds one, filled with its template. Nothing is added or started without that click, and a task already queued is not
suggested again. In the Todoist panel, tick several tasks to queue them as one prompt (a block each) or one prompt each.
**Suggest repo and template** asks Haiku (no tools, no settings) for each listed task's repo and template; accepting
sets its labels in Todoist, refusing drops it.

## 2026-11-13 12:44 — Parked notes and queued prompts go to Todoist

A parked note in the Queue panel has **To Todoist**: it becomes a task with its repo and branch, in the workspace's
mapped project (else the Inbox), and leaves Parked. A waiting prompt has ☐, **Remind in Todoist**: a due date in
Todoist's own words (`tomorrow 9am`) makes it a dated task holding the whole prompt, and it leaves the queue once
Todoist has it. Both hide without a token, and the token stays in the app's Rust side.

## 2026-11-13 12:37 — Todoist: today count, quick add, comments, link back

The status bar shows `☐ n today`, the Todoist tasks due today or overdue, and opens the Todoist panel; it hides without
a token and stays off the Dock badge. The panel has a box that adds a task to the workspace's mapped project, else the
Inbox. An opened task shows its comments above the prompt, with Add to prompt, and templates can use
`{{task.comments}}`. A tab whose prompt came from a task shows that task in its header, linked to Todoist, and a queue
item from a task names it with a link.

## 2026-11-13 12:34 — A seen verified check turns grey

The filled check of an agent whose task is finished for sure stays green only until you have seen it, then goes grey as
the idle mark does. Green now always means a finished agent you have not looked at.

## 2026-11-13 12:40 — Agent outcomes go back to their Todoist task

A prompt sent from the Todoist panel (to an agent, a new tab or the queue) now remembers its task. When that agent
reports with `herdr-outcome`, the Day dialog shows the task under the outcome: a verified `done` offers **Complete in
Todoist**, which comments with the commits and the note and then closes it; a `left` offers **Add to Todoist**, a
subtask with its text. A `you` comments on the task by itself, so Todoist on the phone shows the agent waiting. The
status bar counts the offers (`☐ 2`), and the Day dialog counts the tasks completed in Todoist today.

## 2026-11-13 12:01 — Todoist tasks go to their repo

A `[todoist.projects]` table in the settings maps Todoist projects to repo folders (`Herdr = "~/code/herdr-miura"`).
When the focused workspace's folder is mapped, the Todoist panel lists only its tasks, with **This repo** and **All**
to switch. A `@repo:<name>` label sends one task to another repo. A task opened for another open workspace's repo
offers **New tab there** and **Queue there**.

## 2026-11-13 11:50 — Agents tab keeps recent agents

The Agents tab lists a **Recent** section under Done: agents that went idle in the last 12 hours, latest first, 10 at
most. Marking a finished agent seen no longer drops it out of sight. It folds like Done, and survives a restart.

## 2026-11-13 11:49 — Todoist tasks in the right panel, sent as prompts

A fifth panel in the drawer (the ticked box in the panel switch, or Todoist Tasks in the command list) lists the
Todoist tasks the `todoist.filter` setting matches, `today | overdue` by default. Click one and it opens as a prompt:
the library prompt named after one of its labels, else `/todoist`, else the task alone, filled with the task's
title, description and link, ready to edit and send to the agent, a new tab or the queue. The token is read from
the keychain (`security add-generic-password -U -s todoist -a "$USER" -w`) or `TODOIST_TOKEN`, never the settings
file. See docs/plan-todoist.md.

## 2026-11-13 11:19 — Send a `! command` from the output to the prompt

When Claude Code asks you to run something with `! cmd`, right-click it for Send to Prompt (or ⌘-click it). Herdr types
`!` and the command into that pane's prompt, so Claude Code is in shell mode, and leaves Enter to you. Copy Command is
there too. The command is found by its code colour, so a `!` in prose is left alone, and it follows Claude Code's word
wrap onto the next row.

## 2026-11-13 00:42 — Closing a tab no longer lists its agent under Needs you

An agent that was waiting on you came back in the Agents tab's Needs you as a closed session once you closed its tab,
and clicking it reopened the tab. Closing a tab or pane now counts as dealing with it. A session that ends another way
(it exits, Herdr quits) is still listed.

## 2026-11-12 21:45 — Changes panel: check out, branch from and revert a commit, and line links

A commit's right-click menu can check it out detached, start a branch at it, and revert it after a confirmation. All
three need a clean tree with nothing under way, and the menu says why when they can't run. A merge commit is not
reverted, and a revert that conflicts is left for you to finish, with the panel showing it under way. Ask Claude to
Review This Commit joins Ask Claude about it. In a diff, a line number copies its GitHub or GitLab link; ⌘-click opens it.

## 2026-11-12 21:17 — Changes panel: the repository and its actions get their own strip

The repository link and the VS Code, Finder, terminal and clone-URL buttons moved from the header to a strip under it.
The header shares its row with the drawer's switch, so they ran under it.

## 2026-11-12 21:02 — Changes panel: branches, stashes and a more readable commit list

Clicking the branch name lists local branches by newest commit, with ↑/↓ against each one's upstream. A branch
switches the checkout only on a clean tree with no rebase or merge under way; otherwise its row says why (uncommitted
changes, a rebase, checked out in another worktree). Below, branches already merged into the default branch can be
deleted after a confirmation, with `git branch -d` only, never one checked out in a worktree. The GitHub link moved to
the icon beside the name. Commits now carry their author's initials, tags as round pills, a bar of the lines they
changed, and sit under Today, Yesterday, This week and Older; a filter narrows them by subject, and Load more reads 50
more, up to 1,000. A file's right-click has History, its last 20 commits. The stash is listed, read-only. The header
opens the checkout in VS Code, Finder or a new terminal tab, and copies the clone URL.

## 2026-11-12 20:49 — The Changes panel links to GitHub, with the PR and CI state

When `origin` is on GitHub (or GitLab), the panel's header opens the repository, and a pushed branch's name opens it
there. Under the branch sit Compare, when it is ahead of the default branch, and Actions. With the `gh` CLI logged in,
the branch's open pull request shows as a badge (number, draft or open, review state) and HEAD's checks as a dot beside
the top commit; with no pull request, Create PR opens GitHub's form. `gh` is asked when the branch or HEAD changes, on
focus at most once a minute, and after a fetch or push. Without `gh`, on a remote host, or with no recognised remote,
those parts stay hidden. A commit's right-click adds Copy Short SHA, Copy Subject, Open on GitHub, and Ask Claude about
This Commit, which queues a prompt to explain it; a file's adds Open on GitHub when the pushed branch has it.

## 2026-11-12 20:13 — Workspaces and Agents as two sidebar tabs

The sidebar's head now has two tabs instead of the workspaces with an Agents section under them. Workspaces is the
list by folder, as before, at full height. Agents lists the same agents by status: Needs you (closed sessions' asks
included), Working, then Done folded to one line. Each row names its workspace in its color. The Agents tab shows how
many need you whichever tab is open. ⌘⇧G switches between them, and ⌘⇧F goes to Workspaces. The Agents section's drag
handle is gone with it.

## 2026-11-12 20:12 — Back to the tab you came from

A ← button at the start of the tab bar, and ⌘[ (Ctrl+Shift+[ elsewhere), returns to the tab focused before, in
whichever workspace it is: after jumping to an agent's card and dealing with it, one press brings you back. The →
beside it, or ⌘], goes forward again. The history skips closed tabs and starts over on reconnect.

## 2026-11-12 13:33 — Right-click menu in the Files tab

Right-clicking a file or folder in the Files tab opens Herdr's own menu instead of the webview's Reload. A file offers
Open, Open with Default App, Open in VS Code and Reveal in Finder; a folder Expand or Collapse, Open in VS Code and Reveal
in Finder. Both can paste their path into the terminal (handy for a Claude prompt) and copy the full path, the path
relative to the checkout, or the name.

## 2026-11-10 22:02 — Resume sessions after a restart

When the Herdr daemon restarts, after a reboot most often, its tabs come back without the Claude Code sessions in them.
The app now keeps a record of which session each pane holds, shared by Stable, Edge and dev windows, and the first window
to see the new daemon resumes each session in the pane it was in, with `claude --resume`. A notice says how many came
back. A pane that is gone, has moved, or already has an agent is left alone; its session stays in the Sessions panel.

## 2026-11-10 10:15 — Find a workspace by what is in it

⌘⇧F (or the magnifier in the sidebar's head) opens a field under Workspaces that narrows the list as you type, to the
workspaces whose name, folder, branch, tab names or agent titles hold every word. Matches show even inside folded
groups. Enter goes to the first match, marked with a dashed outline, and Esc closes the filter.

## 2026-11-10 09:57 — Resize and fold the sidebar's Agents section

The Agents section took what it needed up to a fixed share of the sidebar, so a long list of agents squeezed the
workspaces with no way to give them the room back. Its top edge now drags up and down to set its height (double-click
returns it to its natural size, arrow keys work when the edge is focused), and its head folds it to one line that keeps
the count. Both are remembered by the window.

## 2026-11-10 00:54 — The sidebar's Agents section is back

With many workspaces, and groups folded away, the cards no longer showed at a glance which agents were working: a
collapsed card names only the ones waiting on you. A section at the foot of the sidebar again lists every agent that is
working, waiting on you or finished unseen, under its workspace and on its card's color, folded groups included. A row
goes to the agent's tab. It is on by default; `ui.sidebar_agents = false`, or Settings → Sidebar, turns it off.

## 2026-11-09 19:58 — A folded group hides all its workspaces

A folded group kept the focused workspace and any with an agent waiting on you, which read as if they were outside the
group. Folding now hides every row. The header shows a folder icon and the agents' tally, whose gold mark still says
something needs you.

## 2026-11-09 14:28 — Workspaces can be put in groups that fold away

With twenty workspaces open, the list held far more than the work in hand, and closing them lost their tabs. A
workspace's right-click now has Move to Group, and each group gets a header that folds it. Show Only This Group folds the
rest. A folded group keeps its agents' tally, and still shows the focused workspace and any agent waiting on you. Groups
live in the settings file's `workspace_groups`; sorting by attention ignores them.

## 2026-11-09 14:18 — The status bar's "claude finished" notice goes to that agent's tab

With many workspaces the agent that just finished was hard to find. An agent's notification in the status bar is now a
button: clicking it focuses the tab and pane it came from, in whichever workspace. Any other notice, such as an error,
stays plain text, and replacing the notice drops the old target so it never leads to a stale tab.

## 2026-11-08 23:23 — The folder path over the terminal has a right-click menu

The path the tab strip shows when the focused pane is away from its workspace's root now opens the folder menu on a
right-click, as a tab or a sidebar card does: Open in VS Code, Open in GitHub Desktop, Open Folder and Copy Path.

## 2026-11-08 20:12 — A link to a folder in a pane can be revealed or opened in VS Code

Right-clicking a folder path an agent printed, like `~/code/some-worktree`, said "No such file" and offered only Copy
Text, as only files were looked up. A folder now offers Reveal in Finder, Open in VS Code and Copy Path, and ⌘-click
shows it in Finder. It never opens in its default app, since an app bundle is a folder.

## 2026-11-08 16:50 — The tab strip says when an idle agent was last active

Next to when its session started, the strip now shows `active 3h 12m ago` for an agent that is not working, taken from
when its transcript was last written, so unlike the status age it survives an app restart. While the agent works it is
hidden: it is active now, and `quiet` already flags a stall.

## 2026-11-06 19:39 — The Changes and Files panels read a remote host's checkouts

On a remote host the Changes and Files panels only said the workspace was on another machine. They now read the
host's checkouts over the window's own ssh login: the branch, changed files, diffs, commits, the file tree, ignored
folders and a file's text or image, and a ⌘-clicked commit hash opens there too. It is read-only: commit, discard,
fetch, push and pull stay hidden, a file view there says `Read-only: on another machine`, and this Mac's drafts are
left alone. A path is resolved on the host with `realpath` and refused when it leaves the checkout.

## 2026-11-06 12:50 — Terminal links get a right-click menu, and open outside a checkout

A path outside any checkout, such as a screenshot under `/tmp`, did nothing on ⌘-click but say there was no such file,
and a right-click on the terminal showed the web view's own Reload / AutoFill menu. ⌘-click on such a path now shows an
image over the window and opens anything else in its default app. A right-click on a link offers what can be done with
it: a file opens here, in its default app or VS Code, shows in Finder, or has its full path copied; a URL opens or is
copied; a commit shows or has its hash copied; an `[Image #1]` shows. Anywhere else the menu offers Paste, except in a
program that takes the mouse itself, which still gets the click. The default app is refused for a file that would run,
an executable or a script, since a link is only text a program printed.

## 2026-11-05 14:38 — The Files panel can show ignored files

The Files panel listed only what `git ls-files` lists without ignored files, so `.env.local`, build output and the like
could not be opened. An `Ignored` toggle in the panel's header now lists them too, dimmed. A folder Git ignores whole,
`node_modules` say, shows as one folder whose contents are read when it is opened, so it cannot swamp the listing. The
toggle is remembered by the window.

## 2026-11-04 17:44 — Ctrl+Shift+V pastes on Linux

The terminal's only paste key was Cmd+V, which macOS turns into a paste through its Edit menu. Linux has no such menu,
and Ctrl+Shift+V and Shift+Insert reached the pane as ordinary key presses, so nothing pasted. Off macOS those two keys
now read the clipboard and paste its text into the focused pane. Ctrl+V still goes to the program, as `^V`.

## 2026-11-04 13:11 — Cmd+click opens a program's own links

A link Claude Code draws for `[improvmx.com](https://improvmx.com)` shows only `improvmx.com`, which looked like a file
name, so Cmd+click said "No file improvmx.com in a checkout". The daemon already sends each cell's OSC 8 target; the app
now passes it to the terminal view, where it wins over what the text looks like. Web and `mailto:` links open in the
browser, `file://` ones in the file view.

## 2026-11-04 12:04 — "This computer", not "This Mac"

The host picker and the messages about the local machine said "this Mac" on Linux too. They now say "this computer"
everywhere.

## 2026-11-04 11:35 — Open on Linux with NVIDIA on Wayland

The window died at launch with `Gdk-Message: Error 71 (Protocol error) dispatching to Wayland display`: WebKitGTK's
DMA-BUF renderer and NVIDIA's driver don't get along on Wayland. The app now sets `WEBKIT_DISABLE_DMABUF_RENDERER=1`
on Linux before it starts, unless the environment already sets it. macOS is unaffected.

## 2026-11-04 11:24 — Dependencies with no known vulnerabilities

`npm audit` found two critical and one moderate advisory, all in vitest 3.2.7 (tinypool, @vitest/mocker); vitest is now
5.1.0 and the audit is clean. Shiki moves to 4.6.0 and the rest to their latest in-range versions. `cargo audit` finds
no vulnerabilities; `cargo update` replaces a yanked async-executor. What it still warns about are unmaintained crates
that Tauri pulls in, which we can't change from here.

## 2026-11-03 01:25 — Attach by itself once the daemon is up

A window opened before the daemon, as at login after a restart, stayed disconnected until something forced a new
connection. It now tries again every 2 seconds while this machine's daemon is out of reach, and also when a running
daemon goes away. It does not start the daemon, and it does not retry after Detach, a version mismatch or on a remote
host. The status bar shortens a long message so Reconnect stays visible.

## 2026-11-03 01:02 — Count changed files on the Changes button

The Changes button at the window's top right carries the focused workspace's uncommitted file count, in the green of the
diff stat, and hides it at zero. Unpushed commits are not counted: the panel already shows those as ↑N.

## 2026-11-02 13:59 — Filter the Sessions panel

The Sessions panel has a filter box, as the Files panel does. Every word typed has to appear in a session's title, last
prompt or branch, in any order. Enter opens the first match, Esc clears the box, and a second Esc goes back to the
terminal. It searches the 200 sessions the panel lists, not the whole of each transcript.

## 2026-11-02 13:52 — See the image behind `[Image #1]`

⌘-click `[Image #1]` in a Claude Code pane to see the image pasted into that session, over the window, until Esc or a
click outside. It is read from the session's transcript, so it still opens after a reboot clears Claude Code's temporary
copy. A pane with no session, or an image not yet sent, gives a notice.

## 2026-11-02 13:40 — Remove New Tab from the tab menu

The tab strip's right-click menu no longer has New Tab, which did the same as the + and ⌘⇧T. Those stay, as does ⌘T, and
Close Tab is now the last group by itself. `menu-tab.png` is retaken, so it also shows the tab colors and Sort Tabs.

## 2026-11-02 13:25 — Read a session before resuming it

Clicking a closed session in the Sessions panel no longer resumes it at once. It opens a dialog with the session's latest
messages, its folder, branch, model and context size, and a Resume button, as the title alone does not always say which
session it was. A running or removed session can be read the same way, with no Resume. An open row still goes to its tab,
and ⌘⇧R still resumes straight away. The panel now lists every session, Active above History, with no queue-run checkbox.

## 2026-11-02 12:52 — Bring a Claude session back

A Claude tab closed by accident, or lost to a crash or a quit, can now be brought back without `claude --resume` in a
terminal. ⌘⇧R, or File > Reopen Closed Session, resumes the newest session of the focused workspace that no tab holds. The
new Sessions panel in the drawer lists the workspace's sessions, its worktrees' included, with title, last prompt, branch
and age: clicking one resumes it in a new tab in its folder, or goes to the tab that already has it.

A session running in a plain terminal is marked and cannot be resumed, so two Claude Codes never write one session. A
removed worktree's session opens in its main checkout and says so, and a session whose folder has gone with nothing to
stand in says that instead of opening. Sessions with a Claude Code running sit under Active, in the workspace's color, above a quieter History. Queue runs are
listed with the rest and labelled, and ⌘⇧R skips them, along with sessions of removed worktrees.

## 2026-11-02 12:10 — A tab can have a color

A tab's right-click menu has a row of swatches, the six palette colors and None, for marking what kind of work a tab
holds. Only a tab you color gets a tint, faint enough to leave the status marks and the gold "needs you" mark the loudest
thing on the strip. The window keeps the choice as it keeps pins, so it survives reloading the window but not a daemon
restart, and a tab moved to another workspace loses it.

## 2026-11-02 11:40 — A queue follows a renamed folder

A queue stayed under its folder's old path when the repo was renamed: prompts queued from the workspace joined a queue on
a folder that was gone, and the panel paused on `could not start`. A rename is now noticed with the window open as well as
at launch, and the queue moves to the workspace's new folder, history included. Waiting prompts arrive paused, with Resume
to run them, since a repo deleted looks the same as one renamed and its prompts must not start in another repo by accident.

## 2026-11-02 11:32 — ⌘W closes the file in front of the terminal

⌘W in the file view closed the terminal pane hidden behind it, losing that pane's scrollback and leaving the file open.
⌘W and ⌘⇧W now close an open file, diff or commit first, wherever the keyboard is, and edits not saved stay as a draft.
With nothing covering the terminal they close the pane and the tab as before.

## 2026-11-02 11:19 — ⌘-click a file path in a terminal

A file path in a terminal now works like a commit hash: hold ⌘ to underline it and click to open it in the file view, a
Markdown file as a page. Absolute, `~/` and relative paths work, as do bare names like `CHANGELOG.md`, and a path into a
worktree opens from that worktree. A `:12` after a path is not followed: the file opens at the top.

## 2026-11-02 00:19 — A workspace leaves a folder that is gone

A workspace kept the folder it was first seen on even after that folder was renamed or deleted, so the prompt library
showed none of the project's prompts and the queue stayed on the old path. At launch, a workspace whose folder is gone
now takes the folder its tabs are in. A queue stays under its old path, so one left on a renamed folder no longer shows.

## 2026-11-01 22:47 — A new workspace takes the keyboard

Creating a workspace now puts focus in its terminal, as a new tab does, so you can start typing straight away. A file or
diff open over the terminal closes, as it does when moving to another workspace.

## 2026-11-01 22:34 — Edit files in the file view

Text and code files opened from the Files panel can now be edited in place, with undo and syntax colors; a Markdown file
edits in its Source view. ⌘S saves. If an agent changed the file since it was read, the save stops and offers Overwrite or
Revert. Unsaved edits stay as a draft when you close the file or the app restarts, and come back when it opens again.

## 2026-11-01 19:57 — The queue's prompt box stops taking the keyboard

With the Queue panel open, typing could jump from the terminal into its prompt box. A `cd` in a workspace's lone shell
leaves the queue's folder unknown until Git answers, which rebuilt the panel, and every rebuild took the cursor, as did
any change of workspace. Now only opening the panel by hand puts the cursor in the box.

## 2026-11-01 12:40 — A workspace's color is its own

Choosing a color for a workspace no longer colors every other workspace on the same folder: `workspace_colors` is now
keyed by folder and name, `"<folder>#<name>"`, and a sidebar rename takes the color along. Entries keyed by the folder
alone no longer apply, so a color chosen before this is picked again.

## 2026-11-01 12:30 — Menus open their submenus on hover

A right-click menu's submenus (Folder, Move to Workspace, Sort Tabs) now fly out beside their row when you hover it, as
menus normally do, instead of replacing the menu with a page you had to click into. They flip to the other side at the
window's edge. Click, Enter and → open one too, and ← or Escape closes it.

## 2026-11-01 10:55 — See what fills a session's context, and what to cut

Clicking `ctx` in the tab header, or in the usage dialog's open sessions, opens a Context dialog. Each open session gets a
strip split into what is fixed, what you can cut from its startup load, and its conversation, ticked at the 150k and 300k
marks. What to Cut First ranks everything loaded at startup by what cutting it would free across the open sessions. A
session opens into a tree: memory files by `##` section, skills by plugin, MCP servers, and tool calls by the file or
command, with a button to open a memory file. Totals are measured; the split is estimated from the transcript's characters.

## 2026-11-01 10:37 — Show when a session started, and mark old ones

The tab header gives each agent's session its start after the model: the time today, the date before, with the exact
moment and age on hover. It comes from the transcript, so it survives a restart. From four hours back it turns amber, and
red once it is also from an earlier day, so old sessions don't read like current work. A session from before midnight
stays plain for its first four hours.

## 2026-11-01 10:31 — Sort a workspace's tabs by what needs you

Sort Tabs on a tab's right-click offers Needs You First: tabs waiting on you, then finished ones, then working, then
idle, after any pinned tabs. Working First stays the default. The order is the strip's alone, so a tab goes back to its
place once dealt with, and ⌘1–9 keep their tabs. The strip still holds still while the pointer is on it, and on one row
it now follows the open tab when the sort moves it.

## 2026-11-01 10:19 — A tighter status bar

The Herdr version and the mark beside the Claude usage are gone, as neither told you anything you act on. The connection
now shows only while it is down or connecting.

## 2026-11-01 01:49 — Make Run in a Worktree Now work with git-crypt, and show its failures

The action did nothing in a repository under git-crypt: `herdr worktree create` failed on its first file, since git-crypt
looks for its key in the new worktree's own Git folder, and the only sign was a line in the status bar. The app now makes
the worktree itself, links the key in before the checkout, and removes what it made if a step fails, where the old way
left a branch that blocked the next try. A large repository takes minutes to check out, so the card reads "Creating the
worktree…" meanwhile.

A failed run now opens a dialog with Git's or Herdr's own message, including an agent in a worktree that never starts or
refuses its prompt, which used to end in the history without a word.

## 2026-11-01 01:36 — Make Clear Needs You work

The row did nothing but show a `Not sent` notice: Herdr does not offer `pane.report_metadata` to GUI clients, so the app
dropped the request. It now goes through the `herdr` CLI, as the tab move does, on this machine's daemon only.

## 2026-11-01 01:23 — Clear a tab's needs-you mark by hand

A tab whose agent finished with `herdr-outcome you` stayed gold until the next prompt to that session, even when the note
was already dealt with. Its right-click now has Clear Needs You, which drops the outcome without using a turn. The row
shows only on such a tab, and a live prompt is not offered it: that one still waits for an answer.

## 2026-11-01 01:01 — Take out the command palette

The palette and its `⇧⌘P commands` hint in the status bar are gone until it is built properly. The dialogs and the prompt
library keep the styles they shared with it. Move Tab, Swap Pane, Resize Pane, Open Scrollback in Editor and Detach had no
other way in, so they are out of reach for now; they stay in the command catalog for the rebuilt palette.

## 2026-11-01 00:16 — Show when a tab is in a worktree

A Claude Code session that enters a worktree moves its own folder but not its process's, so Herdr went on reading the main
checkout: the Changes panel and tab header showed `main` and the main checkout's files for an agent working on a branch
elsewhere. The session's transcript records where it really is, so the panel, the tab header and the `N agents here`
warning now follow that.

A linked worktree is also hard to miss now: a boxed `worktree` chip in the tab header, a branch mark on its tab, and a
`Worktree of <repo>` band over the branch in the Changes panel, which names the main checkout in its tooltip.

## 2026-10-31 23:06 — Move a tab to a new workspace

The tab menu's Move to Workspace now opens on New Workspace…, so a tab can get a workspace of its own in one step. The
name starts as the tab's title, Enter takes it, and focus follows. The tab keeps its folder, its label and its running
process. It is off for a workspace's last tab, and the Move to Workspace row stays on whenever it has something to offer.

The new workspace has a prompt queue of its own, though it shares a folder with the one it left, so neither holds the
other back. Prompts still waiting when it closes join the folder's queue.

## 2026-10-31 22:58 — Tick every changed file at once

The Changes panel's count now has a tick box above the rows' boxes. It ticks every file, or unticks them once all are
ticked, and shows a dash when only some are. Conflicts stay out, and a file that appears later comes in unticked.

## 2026-10-31 22:44 — The pin shows on a collapsed card

A workspace with pinned tabs now shows its pin on the card's name line while collapsed, between the queue and any loop,
with the count when more than one. It used to appear only in the tray of an expanded card.

## 2026-10-31 18:24 — Tab menu and theme screenshots retaken

`menu-tab.png` shows the regrouped tab menu, and `theme.png` replaces the white `light.png` with the app in Catppuccin
Mocha, as the other shots are in Gruvbox Material Dark and `themes.png` already covers the rest.

## 2026-10-31 18:16 — One gold button in the Changes panel

Once a commit has its files and message, Commit is the panel's only gold button: Push, Pull and Publish drop to their
outline until it is done, as a push at that point would leave the commit behind.

## 2026-10-31 18:20 — The docs checked against the code

A review of every doc found drift in `docs/architecture.md`: the commands that block, Land's lock, the queue's prompt
options, contrast ratios, a team mark and a card's ports that are gone, and the tab menu's new items. It gains rows for
`TabBar`, `StatusBar`, the two panels and `process.rs`. Each plan that has moved on from its design now says so at the
top, and points to the doc that wins. CLAUDE.md, the README, `settings.md` and `ssh.md` had smaller fixes: a dev window
on `main` can run the daily queue when Stable is closed, Node needs 20.19 or 22.12, and teams and more are this Mac's only.

## 2026-10-31 18:00 — A tab's right-click menu in groups

The tab menu now opens on Rename, Pin and Mark as Seen, then Add to Queue, Folder and Move to Workspace, with New Tab and
Close Tab last, and writes each shortcut beside its row. Mark as Seen clears one tab's finished agents, and Folder opens
the tab's own folder, which can differ from its workspace's. New Tab in the menu now does what the + does, where it used
to open a plain terminal whatever `new_tab.command` said. A pinned tab has no × any more and its menu's Close Tab is
disabled until it is unpinned; ⌘⇧W still closes it.

## 2026-10-31 17:01 — One sync line in the Changes panel

Moving between checkouts left the last one's sync line behind, with its Push button, its count and its note, stacked
above the current one's. A leftover Push still pushed the checkout it came from, not the one the panel showed. Each
sync line and file list shared a React key, so the old line was never removed; they now share one keyed parent.

## 2026-10-31 16:55 — CI is green again

The tests that commit, merge or rebase no longer lean on the machine's Git identity, which a CI runner doesn't have. A
Land check that ends with `exit` under Bash no longer finishes its reason with a stray `logout`.

## 2026-10-31 16:51 — A logo of its own

The Tauri logo is gone. The app icon is now a terminal window with horns and a gold cursor, on a dark tile for Stable, a
violet one for Edge and a red one for dev. `src-tauri/icons/icon.svg` is the source and `scripts/icons.sh` redraws
every size from it.

## 2026-10-31 16:30 — ⌥←/→ follow the strip

⌥←/→ and Next / Previous Tab now step through tabs in the order the strip shows them. They used the daemon's order, so
they jumped around once a working tab had moved to the front.

## 2026-10-31 16:45 — Screenshots in Gruvbox, and the right-click menus

The README's main screenshots now use the theme and font the app is used with day to day, still on made-up projects,
and two new ones show the workspace and tab menus.

## 2026-10-31 16:50 — Herdr Miura

The app and repo are now Herdr Miura, and the binary is `herdr-miura`. The window title stays Herdr. The identifiers and
the files and keys already on disk keep their names, so settings, queues and data carry over.

## 2026-10-31 15:20 — Branches and tags on the commit list

Commit rows in the Changes panel now show the names pointing at them, before the subject: branches, remote branches and
tags, with the current branch in gold. A branch and its remote on one commit share a label, `main origin`, a remote's
own HEAD is left out, and a row shows two labels and a count. The tooltip lists them all. Only commits in the list get
labels, so a branch that has diverged from this one doesn't appear.

## 2026-10-31 14:05 — Workspace cards that open and close themselves

`workspace_cards.details` has a new value, `auto` (Automatic in Settings): a card is open while one of its agents is
blocked, needs you, is working or finished unseen, and closes once they are seen or idle. It opens at once and closes
2 seconds later, so an agent that stops and starts again doesn't make it flicker. The chevron overrides the rule for
that card until its automatic state next changes. `manual` stays the default, and nothing `auto` does touches the list
it keeps, so going back restores what you had.

## 2026-10-31 13:31 — Choose what workspace cards show

Settings has a Workspace cards section: `workspace_cards.git_status`, `agent_status`, `details` (manual, always or
never) and `compact`, for every card at once, all defaulting to today's look. No setting hides an agent that needs
you: with details on never, a card lists every blocked agent, since `+N more` would have nowhere to open. Neither
always nor never shows a chevron, and both leave what the chevron chose for when you go back to manual. The dialog's
sections are now Appearance, Tabs and Workspace cards.

## 2026-10-31 13:25 — Choose a workspace's color from its menu

A workspace's right-click menu has a row of swatches below Mark as Seen: Automatic and the six palette colors. A chosen
color replaces the automatic hue everywhere the workspace's hue shows (tab strip, status bar, Queue panel, Worktrees and
Team dialogs), and on the card it colors the rail with a faint tint. Automatic cards stay neutral, and the current
card's highlight and the gold of a card that needs you replace the color while they show. The swatches work with the
arrow keys and Enter. A worktree takes its main checkout's color and has no swatches of its own, and neither does a
workspace with no local folder. The choice is kept in the settings file as `workspace_colors`, by folder, so it survives
a rename and follows the theme. A new `settings_set_entry` command writes tables keyed by paths, which `settings_set`
refuses.

## 2026-10-31 13:14 — A README that shows the app at work

The README now opens with two sentences and a large screenshot, then gives each main feature a short section and a
picture, with the setup and architecture notes after them. The stale roadmap became a short list of what isn't built
yet. All the screenshots are new, taken from a clean copy of `main` on a throwaway daemon with made-up projects, at a
busy day's load: 12 workspaces, 20 agents and 16 queued prompts.

## 2026-10-31 13:00 — Dividers in the workspace right-click menu

The workspace card's menu now has three groups with a thin line between them: Rename… and Mark as Seen; New Team and
Add to Queue…; then the folder actions. Mark as Seen stays when nothing is unseen, greyed out, so the rows below it
don't jump. A workspace with no local folder shows the first group alone. A menu can now be a list of groups, and any
empty group is dropped, so it never leaves a stray line. Menus with one flat list look as they did.

## 2026-10-31 12:46 — ⌘-click a commit hash in a terminal to see its diff

A hash in a pane's text now works like a URL: hold ⌘ to underline it and ⌘-click to open that commit in the diff view,
with the Changes panel beside it. Any lone run of 7 or more hex digits counts, and Git decides when you click, read
from the folder of the pane holding the text, so a worktree's commits work. A hash that isn't a commit there leaves a
notice. A hash inside a URL still opens the URL. On a remote host the click is refused, as commits only open on this Mac.

## 2026-10-31 12:35 — Gold for a finished session that needs you

A session that ends with `herdr-outcome you "<what>"` cannot move on until you act: run a command, make a decision,
check something. Its tab, tab header and workspace card now go the same gold as a blocked agent, the card's row says
"Needs you", the tooltip says what to do, and the Dock badge and the attention sort count it. It does not fade when
seen or with Mark as Seen, and clears at your next prompt to that session or when the session ends. A `!` command does
not clear it, because Claude Code fires no UserPromptSubmit for one. `left` and `unverified` stay unmarked, and nothing
is guessed from an agent's last message.

## 2026-10-31 12:18 — Ask before closing a tab or pane with a working agent

Closing a tab or pane stops its agent and whatever it is running, and a queued prompt's run with it, so one stray
click on a × could lose work. A dialog now asks first, by default, when an agent there is working, blocked or looping.
The ×, middle click, the tab menu, ⌘⇧W and ⌘W all go through it, and ⌘W counts only that pane's agent. Idle and
finished agents, shells and servers close at once, and Esc or Cancel leaves everything running. `confirm_close_tab`
is now on by default and is the way to turn this off: Settings' checkbox could not do that before. The old prompt used
`window.confirm`, which WKWebView answers with Cancel when no handler is set, so it is gone.

## 2026-10-31 12:05 — Mark a workspace's finished agents as seen

Right-click a workspace card with finished agents and choose Mark as Seen to clear their marks and lower the Dock badge
in one go, without visiting each pane. The focused tab and any open file or diff stay as they are, and the card drops
in the attention sort. Blocked agents are left alone, a verified agent keeps its filled check, and an agent that runs
or finishes again gets its mark back. Herdr has no such call, so this is this window's own record: the TUI, `herdr
agent list` and other windows still say `done`.

## 2026-10-31 11:44 — Diffs are syntax highlighted

The diff view and a commit's view color code as the file view does, in the same theme colors, on top of the green and
red line backgrounds. Plain text shows first and colors arrive without moving anything. Old and new lines are colored
separately, each hunk on its own. A diff over 256 KiB, or in a language Herdr does not know, stays plain.

## 2026-10-31 11:41 — Tabs hold still under the pointer

A tab jumps ahead when its agent starts working, so a × aimed at one tab could close another that had just moved
under the pointer. The strip now keeps its order while the pointer is over it and for a moment after it leaves, then
catches up. A × or middle click within half a second of a move is ignored, for a move that came just before the
pointer arrived. New and closed tabs and pins still show at once.

## 2026-10-31 12:55 — Commit ticked files from the Changes panel

Each file row has a tick box. Tick some and a message box and a Commit button appear. The commit takes those paths
and nothing else: what an agent has staged stays staged and out of it, and the panel leaves nothing staged, since all
agents in a checkout share one index. New files and folders go in too, and a rename takes both its paths. If a hook
refuses, the note shows its output, the ticks and message stay, and new files go back to untracked. It is hidden in a
merge or rebase, on a detached HEAD, on an unborn branch and on a remote host. Push stays a separate click.

## 2026-10-31 12:40 — Discard one file from the Changes panel, and row menus

A file row's right-click now has Copy Path, Open in VS Code and Discard Changes…, and a commit row's has Copy SHA. The
diff header has Discard… too, and moves on to the next file afterwards. A copy of what you throw away goes to the
Trash first, and if the Trash fails the file stays as it was. The dialog reads the file when it opens, and the discard
is refused if the file, its staged version or HEAD changed since, so a write from an agent is not lost to a stale
click. A busy agent in the checkout is a warning. Folders, symlinks, submodules and conflicts are refused, with the
reason in the dialog. There is no Discard all, and nothing is left staged.

## 2026-10-31 11:16 — ⌥↑ / ⌥↓ moves between workspaces from a text field

Stepping through the sidebar stopped at any workspace with its Queue panel open, because the panel's prompt box took
focus and kept the keys. They now work from any text field, which gives up macOS's jump to the paragraph's end there.
Every other Option chord stays with the field. A field in a dialog keeps them, as do a rename and the edit of a queued
prompt, so nothing moves behind a dialog or drops an edit, and so does an IME composition.

## 2026-10-31 11:10 — The file view highlights code

Files from the Files panel, and a Markdown file's Source view, now show syntax colors for 22 languages, picked by
extension or by a well-known name such as `Dockerfile`. The colors come from the active theme's palette, so they change
with it, including the macOS light/dark switch. The plain text shows at once and the colors replace it without moving
anything. Shiki runs in a worker, because a grammar's first use held the UI thread for 1.4 s in WKWebView. Files over
256 KiB stay plain, and a line over 5,000 characters is plain on its own.

## 2026-10-31 10:48 — Holding ⌥ shows the + will open a plain terminal

With `new_tab.command` set, the gold + does two things. While ⌥ is held it now shows which: an outlined terminal
icon, with the tooltip and label to match. Without a command ⌥ changes nothing, so neither does the button.

## 2026-10-31 10:31 — The Team dialog's pills say what they are

Every pill on a role card now has a tooltip. Tools say what they do, with their scope or MCP server when they have
one, the model pill says where it is set, and a skill says what a skill is.

## 2026-10-31 10:17 — Workspace rails are one quiet color, and gold means needs-you

The rails colored by a hash of the name had drifted into near-identical olives that blended with the green status marks.
Every card now has the same neutral rail, the selected card a thicker white one, and only a card that needs you is gold.
The selected card's rail no longer matches its tab. The tab, status bar, dialogs and team roles keep their hues.

## 2026-10-31 10:30 — The running prompt's card says what its buttons do

A click anywhere on the card opens its tab, so the Open tab button is gone. The × read like a kill switch, though it
only ever stopped the queue following the prompt. It is now **Leave queue, keep running**, never red, and the history
row says "left the queue, agent kept running" instead of "removed by you".

## 2026-10-31 10:08 — Esc closes the Team dialog wherever you clicked

A click on a card's text, a pill or the header moved focus out of the dialog, and Esc then did nothing. The dialog now
keeps focus, as the prompt dialog does.

## 2026-10-31 10:05 — The tab header is two lines

The strip over the terminal is now two lines tall, 44 px instead of 25. The first holds the warnings, Git state and
ports, with the prompt library at its right end; the second holds the agents and their titles or prompts, so neither
pushes the other off a narrow window. The height never changes, so facts coming and going do not resize the terminal.
A tab without agents keeps its second line empty.

## 2026-10-31 09:54 — A new workspace's card follows its shell

A workspace opens in the folder of the one it came from, and its root was fixed there before you could `cd` away. So
Venturi's card showed herdr-tauri's ±17 until that checkout's commit landed, while its Changes panel said there was
nothing to commit. Its queue pointed at herdr-tauri too. A workspace that is still one shell with no agent now follows
that shell, and an agent or a second pane fixes the root. Workspaces already on the wrong root correct themselves.

## 2026-10-31 09:50 — The tab header warns about shared checkouts, quiet agents and rebases

The strip over the terminal now shows four things, each only when it has something to say. `⚠ 2 agents here` means
more than one agent can write in this checkout; the tooltip names the others. Subfolders count as one checkout, a
linked worktree as its own, and idle or finished agents do not count. `quiet 6m` means an agent says it is working but
its transcript, subagents included, has not moved for five minutes, so it may be hung. With no title to show, the
strip shows the session's latest prompt, as `▸ Fix the sidebar contrast…`, with the text in the tooltip. And
`rebasing 3/7`, `merging`, `cherry-picking` and `2 conflicts` say a new prompt would land badly. The warning and the
Git state outlast everything else on a tight strip. Push, pull and Land now also refuse during a cherry-pick.

## 2026-10-31 09:49 — Save a prompt, and nothing typed in the library is lost

The prompt library's box could be edited but never saved. Save (⌘S) now writes the text to the file, keeping its
frontmatter and writing through a link into dotfiles. If the file changed since the edit began it is refused, with
the edit kept and the file left alone, and a second Save replaces it. Revert throws the edit away.

Text typed in the library used to go whenever it closed. Edits and the new prompt form are now stored as they are
typed, until saved, sent or thrown away by hand, so Esc, ×, ⌘⇧L, opening the command palette, a reload or quitting
loses nothing: opening the library brings them back, on the prompt that was edited. A click outside no longer closes
it while there is unsaved text on screen. In the form Esc is now Back, keeping the draft, and Cancel became Discard.

## 2026-10-31 09:38 — One pause button for the queue

The running prompt's card no longer has Pause after. It did the same as the pause button in the panel's header, which
also lets the running prompt finish and starts nothing after it, except that it waited to say so. It could also outlive
its prompt: removing the running prompt left it armed for the next one.

## 2026-10-31 09:34 — The header strip says a tab came from the queue

A queued prompt's tab is now labelled with its title alone and shows the usual status mark, dropping the `⧗ 43 ·`
prefix left from when the queue's icon was an hourglass. The header strip says where the tab came from instead:
`From queue #43 · 2 of 4` comes first, with the queue icon, and stays once the prompt has finished or when it went
to a worktree, without the position. `next:` keeps its place at the right. Tabs already open keep their old label.

## 2026-10-31 09:50 — A commit opens in the main area

Recent commits now lists 50 instead of 5, each on one line, and picking a commit no longer unfolds it in the
narrow panel. The main area shows the commit instead: its title, whole message, author, date and full name, a
compact list of its files that jumps to each one, and then the diffs. ↑ and ↓ step through the commits from
there, j and k through the files, and Space and Page Up/Down scroll. The same goes for the commits a push or
pull would move. Older commits that kept everything on one line, in the `type: what - details` form, show a
title and a paragraph. Holding an arrow key reads only the commit it stops on, and going back to a recent commit
is immediate. Closing a commit now clears its row.

## 2026-10-31 00:25 — Claude usage opens into a dialog with charts

Clicking the Claude usage in the status bar opens everything known about it. Each limit gets a meter whose tick marks how
much of the window has gone by, its reset time, and where the rate so far lands: the 5-hour and weekly windows, and now any
model's own weekly limit, this week's split between Claude Code and chats, and extra usage. Below them are charts of spend
across the 5-hour window and the last seven days, each split by kind of token, then spend by project and by open session.
The charts cover every session on this Mac from the last week, not just the ones in a pane; the first opening reads a week
of transcripts, a few seconds, and later ones are immediate.

## 2026-10-30 23:15 — Readable text in every theme

Secondary text, status colors and workspace colors were too faint in most themes: muted text was 2.5:1 in Catppuccin Latte
and below 4.5:1 in six of the eight built-in themes, status colors were only held to 3:1 although the chrome also writes
words in them, and workspace colors used the raw palette with no check at all. All of them now reach 4.5:1 on the
background, the sidebar and a selected row, in any theme, including a Ghostty theme of your own. Line numbers reach 3:1. Where a color has
to move it keeps its hue as far as it can, so Catppuccin Latte's gold is a deeper rust than before, and the terminal's own colors never change.
Herdr Night's muted text and line numbers are slightly lighter too, the paths in the prompt library and the labels in the theme
list use the muted color, and the queue box's placeholder and a tab's × are less dimmed. With the gold now
dark enough, words on it are back in the background color, so the `--on-lantern` color from the previous entry is gone and the
New tab button again shares its colors with the other gold buttons. The Settings preview draws its rail the same way.

## 2026-10-30 23:09 — One solid gold main action in the side panels

The Queue and Changes panels now mark their main action the way the New tab button does: solid in the theme's lantern, so it
is found at a glance. In the queue that is Add to queue and Save. An open edit outranks the box below it, and of several open
edits the first that can be saved wins, so one button is gold at a time. Add first and Cancel stay secondary. In Changes it
is Push, Pull or Publish, whichever the checkout offers. Pull wins on a diverged checkout, which shows both, and after a
rejected push the Pull in its note takes the gold. Land on a workspace card stays as it was, and the Files panel has no main
action. A disabled button keeps its muted look, since gold in the sidebar means an agent waits on you. Words on gold use a
new `--on-lantern` color that reaches 4.5:1 in every theme: it only differs from the background in Catppuccin Latte, where
the background's 3.6:1 was too faint for small text. The New tab button is unchanged.

## 2026-10-30 23:00 — The panel switch carries the lantern gold

The open panel in the Changes, Files and Queue switch was a raised pill in the focused workspace's color. It now carries
the gold of the New tab button beside it: the icon in the theme's lantern, a faint gold wash and a gold underline along its
bottom edge, so the top right matches the tab row. The Queue icon still pulses blue while a prompt runs, panel open or not,
and the waiting count is unchanged. The prompt library's button keeps the workspace color.

## 2026-10-30 22:56 — The sidebar title in the lantern gold

The window title at the top of the sidebar is now the color of the New tab button, so the gold sits at the top left too and
balances the tab row. It is the theme's lantern, so it follows every theme. The workspace list, where gold means an agent
waits on you, is unchanged.

## 2026-10-30 22:44 — A close button on the prompt library

The prompt library closed only with Esc or a click outside it. It now has the × the other dialogs have, at the end of the
search row. While a new prompt is open, Esc still steps back to the list, and the × closes the library as a click outside it
does.

## 2026-10-30 22:27 — The queue's prompt box takes the panel's width

An empty queue opened on four lines of explanation, and the `+` node beside the box took 28 px of its width. Both are
gone: the explanation is now the tooltip of a `?` beside the buttons, there whether the queue is empty or not, and the
track's line ends at the box.

## 2026-10-30 22:21 — Add a prompt from the prompt library

The library could only send what was already a file, so a new prompt meant leaving for an editor. New prompt (⌘N, the
button under the list, or Enter on a search that matches nothing) now asks for a name, this project or global, an
optional description and the text, writes the `.md` file and selects it. It never writes over a file. A global prompt
follows the links in `~/.claude/commands` into dotfiles, where it still has to be committed.

## 2026-10-30 22:06 — The New tab button is solid yellow

It was a muted outline that faded into the tab row. It now sits on a solid lantern chip with the icon in the background
color, and follows the theme like every other lantern mark.

## 2026-10-30 21:56 — Dialogs sit above the pane resizers

The resizers and the panel switch have a z-index and the dialogs' backdrop had none, so they painted over any open
dialog and took its clicks: the drawer's resizer could land on the Settings dialog's close button.

## 2026-10-30 21:52 — The Settings dialog loses its Open settings file button

The dialog edits every key, so its foot now only shows the file's path. The `settings_open` command went with the
button.

## 2026-10-30 21:48 — Finished queue rows give their width to the title

A finished prompt's row kept room for two buttons that only showed on hover, so its title stopped well short of the
panel's edge. The copy button is gone, since clicking the row opens the dialog that has Copy prompt, and the button for
the prompt's tab takes up room only while the row is hovered or focused.

## 2026-10-30 21:35 — A mark for work finished for sure

Herdr's done only says a turn ended, so a tab looked the same whether the agent finished, left something or never
started. An agent now reports how the task ended through dotfiles' `herdr-outcome`, and when it says done and Git agrees
nothing is left, its agent row, tab header and tab show a filled check instead of the outlined one, kept after you have
looked and cleared by the next prompt.

## 2026-10-30 21:21 — Workspace cards stop listing idle agents

An expanded card listed every agent, so a dozen idle sessions buried the ones that were working or waiting on you. Its
Agents section now leaves the idle ones out, and the count beside the card's name still includes them when nothing else
is going on. A card with only idle agents and nothing else to show has no chevron.

## 2026-10-30 21:17 — One row of tabs scrolls, and stays in the window

With `tabs.wrap` off and more tabs than fit, the main column grew to the width of all the tabs instead of the row
scrolling, so the terminal grew with it and the wheel did nothing. Moving to a tab past the edge then scrolled the whole
window, pushing the sidebar out of sight until a reload. The column now keeps the window's width and only the row scrolls.

## 2026-10-30 21:08 — The running queue card shows what it is doing

The card's track node was the same ring whatever the prompt was doing, with a faint pulse. It now carries the spinner
the agents use elsewhere while Claude is starting, being prompted or working, the amber "needs you" mark while it waits
on you, and a still dot while it finishes, so a stalled prompt no longer looks busy. When the tab in front is the one
running the prompt, Open tab gives way to a plain "In this tab" of the same width, so Pause after stays where it is.

## 2026-10-30 21:03 — Going to a tab leaves the diff

A diff or file open over the terminal stayed there when an agent row or a workspace card was clicked, so the click
seemed to do nothing, and typing went to the hidden terminal. Any move to a tab, workspace or pane now closes that view,
even a move to the tab already focused. That covers the sidebar, the team list, the queue, the palette and the
shortcuts. The drawer stays as it was, with its commit still open.

## 2026-10-30 18:45 — Eight built-in themes

The Settings list had 34 themes, most of them variations on each other. It now has eight: Herdr Night, Catppuccin
Latte, Catppuccin Mocha, Dracula, GitHub Light Default, Gruvbox Material Dark, Nord and TokyoNight. The other 26,
`Default` included, are gone from the app. A `theme` value naming one of them shows Herdr Night with a warning, until
its Ghostty file is in `~/.config/herdr/themes`. The search box only appears when installed themes join the list, and
the dialog takes focus itself, so Esc still closes it without the box.

## 2026-10-30 18:35 — Land a worktree from its card

Every piece of work ends the same way: rebase onto main, fast-forward main, remove the worktree, delete the branch.
That was done by hand, and finished work sat in worktrees assumed to be merged. A worktree's row on a card now has
**Land** when its branch has commits local main lacks. It asks first, naming the branch, the commits, the check and
the removal, then runs the repo's check, rebases, fast-forwards main with `--ff-only`, removes the worktree and deletes
the branch, showing the current step on the card and then the result, which stays after the row is gone. It stops at
the first failure and says which step stopped and what state things were left in. A dirty worktree, an agent at work
in it, or a main checkout that is not on main refuses. A conflict aborts the rebase and leaves the branch as it was.
Uncommitted work in the main checkout is never stashed or touched. A published branch is kept, since `git branch -d`
compares it with its upstream. Nothing is forced or pushed, one land runs per repo across every window, and it is
hidden and refused on a remote host. The check comes from `.herdr/land.json`, a `check` script in `package.json` or a
`check:` make target. A workspace open on the worktree stays open, and the confirmation says so.

## 2026-10-30 17:56 — The Changes panel fetches, pushes and pulls

The panel's ↑ and ↓ only knew the last fetch that ran in the checkout. While it is open it now fetches by itself,
when the window comes back and every 3 minutes, and says when (`fetched 2m ago`). A failed fetch is a quiet note. Each
count lists exactly the commits that would move, past the five Recent commits shows, with the same rows and diff
view, and **Push** and **Pull** beside it move them. A branch with no upstream gets **Publish**. A rejected push shows
Git's reason and offers Pull. Pull only ever fast-forwards: diverged branches are refused and left alone, and it
never stashes, even with `merge.autoStash` set. Force-pushing is not offered, and a repository whose config would
make a plain push force is refused. One operation runs per checkout. All of it stays hidden on a detached HEAD,
during a rebase or merge, on an unborn branch, and on a remote host. To back this, a Git command that overruns its
limit now stops everything it started, gently enough to leave no lock file behind.

## 2026-10-30 17:34 — Tabs can stay on one row

A new setting, `tabs.wrap`, and a checkbox under Behavior in Settings, choose what tabs do when they do not fit.
On, the default, they wrap onto more rows as before. Off, they stay on one row of at least 140 px each that
scrolls sideways with no scrollbar, by trackpad or mouse wheel. The + stays at the row's end, and the open tab is
scrolled into view whenever it changes.

## 2026-10-30 17:30 — Stable, Edge and dev each have their own icon

All three showed the same icon, so the Dock could not tell them apart. Stable keeps the yellow and cyan, Edge is
violet, and a `tauri dev` window or a build made by hand is red. `tauri.conf.json` names the red icon, because Tauri
reads a dev run's Dock icon from there and offers no other way to set it, and the channel builds pass Stable and
Edge their own with `--config`.

## 2026-10-30 17:18 — An expanded card lists three ports, then `+N more`

An expanded workspace card listed every listening port, so a workspace running Docker could push the rest of the
sidebar down by eight rows or more. The Ports section now shows the first three and a `+N more` toggle under them
that opens the rest and turns into `Show less`. Three ports or fewer show as before, with no toggle. Whether the
list is open is `PortList`'s own state, so it closes with the card and is not saved.

## 2026-10-30 17:18 — The picked workspace card's background is gray in every hue

The card's rail keeps the workspace's color, but the wash behind it no longer takes that color, so a purple or
red workspace reads as clearly as a teal one. The hover on any card goes gray too, and so does the card in the
Settings preview. A card with an agent waiting on you keeps its amber.

## 2026-10-30 15:13 — Open a finished prompt to read it

Clicking a prompt in the Queue panel's finished list now opens a dialog with its whole text, when it was added,
started and finished, how long it waited and ran, what queued it, the folder and branch it ran in, and the commits
it left, each with its short hash and subject. A stopped prompt says why at the top. The dialog can copy the prompt
and go to its tab while that is open. Commits are read from Git when it opens, so one whose worktree was removed
says it cannot read them. The row's copy and open-tab buttons stay, and its time now reads `1h 5m` past the hour,
and `<1m` under a minute.

## 2026-10-30 15:07 — A collapsed card lists only the agents that need you

A collapsed workspace card had a row for every agent that finished, so three of them and a `+2 more` turned a
one-line card back into a tall one. It now has rows only for blocked agents, with the same limit of three and
`+N more`. Finished agents are still counted in the card's tally, and each one has a row in the Agents section
when the card is expanded.

||||||| parent of 3e758ab (feat: a finished prompt opens to show how it ran - a finished row only had a clipped title, a tooltip and two numbers, so clicking it now opens a dialog with the whole prompt, a timeline of when it was added, started and ended with the wait and the run between them, what queued it, where it ran and the commits it left. The commits are not stored: queue_log takes the count oldest after the item's head, so what landed later stays out and items already in history work too. A stopped prompt says why, and a removed worktree says its commits cannot be read. Times now share formatSpan, so a row reads 1h 5m past the hour. Checked with the real queue_log over IPC in a dev window on a separate Herdr session, and the real panel in a browser with a stubbed backend, since an uncovered WKWebView window does not paint)
## 2026-10-30 14:53 — Workspace cards stay on their own folder

A workspace card took its Git data from whichever folder its active tab was in. A notes workspace with a tab
in another repo listed that repo's worktrees, and a workspace on one of them nested under notes as if notes
were its main checkout. A card's changed-file count, worktree list and nesting, team file, tooltip and folder
menu now read the folder the workspace was fixed on, whichever tab is active. A workspace the window has not
seen yet, and any on a remote host, still use the active tab's folder. The tab strip's Git state and the
stray-path warning still follow the focused pane.

## 2026-10-30 14:47 — Run a queued prompt now, in a worktree of its own

Right-clicking a waiting prompt in the Queue panel now offers Run in a Worktree Now, for the quick job stuck
behind a long one or a dirty checkout. It makes `.claude/worktrees/<title>-<id>` on `feat/<title>-<id>` from the
checkout's current commit, in a workspace of its own, and starts the prompt there straight away, even while the
queue is paused. If the worktree cannot be made, the prompt goes back to the front of those waiting.

The prompt stays in the main checkout's queue, shown as a running card with its branch, so removing the worktree
strands nothing. Its agent does not hold the queue back, and whatever ends it, the worktree being removed included,
never pauses the queue: it goes to the finished list with its prompt, and the next prompt carries on. It does not
use up Pause after. Claude asks to trust each new folder, so the card waits there until that is answered in its tab.
The agent is told to commit on the branch and stop; landing it stays with you, and the `⑂` mark shows it pending.

Queued prompts now open in the main checkout's workspace when one is open. `herdr worktree remove` closes the
worktree's whole workspace, so a prompt that had started in a worktree's workspace, as could happen when that
workspace came first, was closed with it. With only a worktree's workspace open, it is still used. The worktrees
folder is added to the repo's `.git/info/exclude` when missing, or it would read as a change in the checkout and
pause any queue set to wait for a clean tree.

## 2026-10-30 14:34 — A queue lives on the main checkout, never on a worktree

A workspace's queue followed its active tab, so with the tab in `.claude/worktrees/agent-age` two prompts
were filed under that worktree, and removing it stranded them: the first failed and the queue paused. Queues
are now kept on the workspace's fixed root mapped to its main checkout, from any worktree wherever it lives.
Git answers once while the worktree exists and the answer is saved, so it survives the removal; a root that
was already gone uses the folder most of the tabs are in. `herdr-queue` does the same for `--folder` and for
the checkout it falls back to. A worktree's workspace now shares its main checkout's queue, so a prompt meant
for a branch has to name it. A folder that really is gone now says so instead of "not a pane, tab, or
workspace id", in the queue and in the team dialog. The item still fails and the queue still pauses then.

## 2026-10-30 14:13 — The tab strip shows how long an agent has been working or blocked

Each agent in the strip over the terminal now shows `working 40m` or `blocked 12m` right after its name, the
blocked one in the blocked colour, to help decide which tab needs you first. Only working and blocked show, and
only from one minute up.

The snapshot carries no time for an agent, so the app keeps one for every agent, background tabs included. The
time counts from when the app first saw the status, so it restarts with the app, and the tooltip says so.

## 2026-10-30 13:24 — The right panels lose their × and the switch hands focus back

Changes, Files and Queue no longer have a × in their header: it sat next to the panel switch, whose lit toggle already
closes the panel. Closing a panel with its toggle, ⌘⇧E, ⌘⇧A or the command palette now puts the cursor back in the
terminal, as the × did, so you can type straight away. Opening a panel moves nothing, and the queue still puts the
cursor in its prompt box. A diff left open comes back when Changes reopens, and a diff or file view keeps its own × and
Esc.

## 2026-10-30 13:14 — Workspace cards collapse to one line and expand to show more

A workspace card is now a single line: the name, its Git counts, the queue, any loop and the agent tally. Agents that
finished or wait on you still get a row under it, three at most and then `+N more`, and a click goes to their tab. The
chevron opens the card to show the branch, chips and three lists: worktrees with what is pending in each, every agent,
and every port with its process. Each row goes where it names, and a card stays open until you close it. A card with
nothing more to show has no chevron.

The Agents section at the bottom of the sidebar and its `ui.sidebar_agents` setting are gone, because the cards now
hold those agents next to their workspace. A settings file that still sets the key gets the usual warning that it does
nothing.

## 2026-10-30 13:08 — A queued tab's tooltip shows its whole title

A queued prompt's tab label was cut to 40 characters when the tab opened, so its tooltip ended in `…` too. The label
now keeps the prompt's first line, up to 200 characters, and the pill still cuts it to its width. Tabs that are
already open keep the label they were given.

## 2026-10-30 13:05 — The tab strip shows this tab's listening ports

The strip over the terminal now shows the ports of the servers started in this tab, after the Git state, each number
opening its page, so a dev server in a feature worktree is one click away. A tab with no servers shows nothing, and
the status bar's ports and the card's globe stay as they were, per workspace.

The scan reads each listener's `HERDR_PANE_ID` and the strip matches it against the snapshot's panes, so a server
follows its pane to another tab of the workspace. Moved to another workspace, a pane takes a new id, so its servers
leave the strip and keep counting under the old workspace; Herdr never gives the old id out again, so they cannot show
in the wrong tab. A listener from an older Herdr, with no pane id, stays out of the strip. The ports do not shrink on a
tight strip, and a tab with very many stops at half of it, the rest in the status bar.

## 2026-10-30 12:50 — The tab strip shows the agent's title

Each agent's group over the terminal now ends in the agent's title, in full when there is room, with the whole
text in its tooltip. It is the first thing to give way on a tight strip: the titles shrink to nothing before the
branch name, the queue line or any fact moves. Nothing else changed size, and a title squeezed out leaves no gap.

The title comes from `terminal_title_stripped`, not `Agent.title`, which Claude Code leaves empty. So it is the
terminal title without its `✳` or spinner, and for a queued tab it is not the prompt the tab's label cuts short.
An integration's reported title wins if there is one. A blank title or one that repeats the agent's name, such as
Claude Code's default `Claude Code`, shows nothing.

## 2026-10-30 12:47 — The tab strip shows a pane in an unexpected place

To catch an agent working in the wrong place, the strip now starts with a short amber path when the focused pane's
checkout is not its workspace's root: `.claude/worktrees/foo` for a worktree inside the root, `~/code/other-repo`
for anywhere else. The full path is in its tooltip and a long path truncates. Outside Git the pane's directory
stands in for the checkout. It stays quiet on the root, in a subdirectory of the same checkout, and for a workspace
opened on a repo's subfolder.

Herdr keeps no fixed folder for a workspace: `new_workspace_cwd` follows the focused pane, so the window now
fixes a root itself the first time it sees a workspace, the folder most of its tabs are in, and remembers it for
as long as the daemon runs. Workspaces open when this first runs, and all of them after a daemon restart, get
that estimate rather than the folder they were opened on.

## 2026-10-30 12:30 — The tab strip shows the tab's Git state

The strip over the terminal now starts with the Git state of the focused pane's checkout, because tabs of one
workspace can sit in different worktrees and the sidebar card cannot tell them apart. It shows the branch (not
main or master), ±changed files, ↑ahead, ↓behind and `N unmerged` with the base branch in its tooltip, each only
when it has something to say, so a clean, pushed main shows none of it. Unpushed work on main does show.

The checkout is now read every 15 s with the Changes and Files panels closed, on this Mac only; an open panel
keeps its 5 s. The strip ignores a read of any other directory, so on a tab switch it is empty until the new read
is in and never shows the last tab's branch. The panels go by the last read they saw, so these reads do not close
an open commit or use up the diff waiting to reopen.

The strip stays one line. When it runs out of room the branch name truncates down to 12 characters, then the
queue line, then each agent's rightmost facts are cut off. The Git counts and the prompt library always stay.

## 2026-10-30 12:17 — The drawer is resizable

The right-hand drawer that holds Changes, Files and Queue was stuck at 320 px. Its left edge now resizes it the
way the sidebar's does: drag it, double-click for 320 px, or focus it and use the arrow keys. It goes from 260 to
640 px, and the width is remembered between launches. All three panels share the one width.

The drawer takes at most half of what the sidebar leaves, so the terminal is never narrower than the drawer. In
a window too narrow for that, the drawer goes under 260 px rather than squeeze the terminal, and it returns to
the saved width when there is room again, as it does when the sidebar is narrowed or hidden. A click on either
edge that moves nothing no longer saves a width the window had only shrunk.

## 2026-10-30 12:07 — The ports globe is gray and sits on the name line

A workspace whose only extra was its ports gave a whole row to one green chip. The globe is now a plain gray
mark beside the agent tally, so it takes no row and no longer reads as a status.

## 2026-10-30 11:55 — An optional Agents section in the sidebar

A new setting, `ui.sidebar_agents` (off by default, and in Settings under Appearance), lists every running
agent at the bottom of the sidebar, above the Team section, grouped by workspace on the same rail colors as
the cards. A row shows the agent's tab and its status mark, and a click focuses that tab. While the section
shows, the workspaces, agents and team each scroll in their own space, so a long list cannot push the team
off screen. With the setting off the sidebar is as it was. Herdr's agent age is left out: the snapshot
carries no time for an agent, only sequence numbers.

## 2026-10-30 11:46 — The new tab button has its own icon

The tab bar's + sat beside the tabs' × and was easy to mistake for it, so it is now a small tab with a plus
inside.

## 2026-10-30 11:41 — New icons for Changes, Files and Queue

Changes is now a path from one commit to the next instead of a page with a plus and a minus, and Files is a
page with a folded corner instead of a folder; the same page marks a file in the Files tree. The Queue's
hourglass is now a list with a play mark, in the panel switch, on the card and in the status bar. A list can't
flip like the hourglass did, so while a prompt runs the icon pulses instead.

## 2026-10-30 11:37 — A workspace card shows a globe, not its ports

A workspace with more ports than fit ran off the card's right edge, because the chip holding them could
not wrap. The card now shows only the globe, with every port and its process in the tooltip. A click
focuses the workspace, and the status bar lists its ports, each one opening its page.

## 2026-10-30 11:31 — No title bar: the tab row is the top of the window

The 30 px title strip is gone, so the terminal gets that height back. The traffic lights and the app's name
now sit at the top of the sidebar, in a row that stays put while the list scrolls, and tabs take the row
beside them; the tab bar's empty space drags the window. The window's full title is the name's tooltip. The
Changes, Files and Queue switch is pinned to the window's top right corner, over the tab row and over the
open drawer, whose header is now as tall as the tab row: a diff covers the tabs, so the switch could not
live in the tab bar.

## 2026-10-30 11:26 — A quieter chrome and pill tabs

The sidebar and bars now sit barely off the terminal's background (2% toward the text, was 5%) with softer
rules (7%, was 10%), so a hover or a selection does the separating. Herdr Night's hand-drawn values moved to
match. The open tab is a raised pill edged in the workspace's hue instead of an underline, the tab bar loses
its hue tint, and a tab's status mark moves after its name.

## 2026-10-30 10:25 — No Start button in the Team section

The Team header's **Start all** / **Start N** button is gone, so the header is only its title, which
still opens the team dialog. To start a role, click its row: one that is not running starts, and one
that is running focuses its tab.

## 2026-10-30 10:04 — The workspace card no longer shows its folder

The name and the path under it said the same thing on nearly every card, so the path is gone and
each card is a line shorter. Hovering the name shows the full folder, and the right-click menu still
copies or opens it.

## 2026-10-30 09:57 — The running prompt's buttons stay on one line

In the queue panel, Open tab, Pause after and Remove squeezed into a row too narrow for them, so
their labels broke onto two lines. Remove is now the × the waiting prompts use, pushed to the right
edge with its full meaning on hover, and a label never wraps: a narrower panel moves a button to the
next row instead.

## 2026-10-30 09:56 — The card drops the branch name on main and master

The Git line said `main ±8` on the default branch, where the name tells you nothing. A card on `main` or
`master` now shows only `±8`, and a card with nothing pending there has no Git line at all. Any other
branch still shows, because it warns the checkout is off the default branch. ↑, ↓, ± and ⑂ are unchanged,
and ↑ or ↓ alone now keep the line, which the old test only did by leaning on the branch being there.
The names are matched literally. The Changes panel still shows the branch.

## 2026-10-30 09:51 — No team mark on the workspace card

The card showed a violet team icon and count beside its other chips. It added little: the Team section
under the workspace list already shows the focused workspace's roles and their state, so the mark is
gone. A team file with a mistake in it now shows only there too.

## 2026-10-30 09:35 — The + has a plain-terminal click and a shortcut

With `new_tab.command` set, the mouse could only open a tab running it, and the keyboard only a plain
one. ⌥-click on + now opens a plain terminal, and ⌘⇧T does what + does (the palette's New Tab with
Command). ⌘T stays a plain terminal.

## 2026-10-29 23:50 — Markdown files open as a page

A Markdown file opened from the Files panel was shown as its source with line numbers, hard to read
for anything longer than a page. It now opens rendered: headings, lists, tables, code blocks and the
checkout's own images, at a reading width, with Preview / Source in the header to see the text. A link
to another file of the checkout opens it in the same view, one to a heading scrolls there, and a web
link opens in the browser. The file's raw HTML is shown as text, never run, and web images (a README's
badges) show their alt text, since the window loads no images from the web.

## 2026-10-30 00:45 — A commit's diff stays in its column

Opening a commit with a long subject drew its diff wider than the window, over the Changes panel:
the subject never wraps, and the diff view's grid column grew to fit it. The column is now held to
the view's width, so the subject ends in an ellipsis and the diff scrolls inside its own column.

## 2026-10-29 19:30 — A frontend role in the starter team

New Team wrote a lead, a reviewer and a qa, so a repo with a UI had nobody whose job was how it looks.
The starter team now has a frontend role between the lead and the reviewer: it owns layout, type, colour,
motion and accessibility, extends the UI the repo already has, and screenshots its work at phone and
desktop widths before handing it to the reviewer and qa. Create from template writes it too.

## 2026-10-29 18:03 — Rename a workspace from its card

A workspace kept the name it was opened with, even after its panes moved to another folder, and nothing in
the app could change it. Right-click a workspace card and pick Rename…, or double-click the card: the name
becomes a field holding the current one. Enter renames it in Herdr, Escape or clicking away cancels. Tabs
use the same field.

## 2026-10-29 17:24 — Typing follows a move to another tab

Only a click on a tab handed the keyboard to its terminal. Moving with ⌥← / ⌥→, ⌘⇧[ / ⌘⇧], ⌘1–9, ⌥↑ / ⌥↓,
the palette, a workspace card, a team member or a queue item's tab left focus where it was, often on the
button just clicked, so typing went nowhere. `Controller.request` now gives the terminal focus after any
`tab.focus`, `workspace.focus` or `pane.focus`, whatever asked for it.

## 2026-10-29 17:10 — The panel switch moves to the title bar

The Changes, Files and Queue switch and the library's book sat at the tab bar's top right and took that
width from every row of tabs. The window now draws its own title bar over macOS's (`titleBarStyle:
Overlay`, the title hidden): a strip as tall as the old one that drags the window, shows its title centred
and holds the switch at its right end, so the tabs get the full width. The book moves into the tab header,
at its right end, since the library sends its prompts to that tab's agent rather than opening a panel; a
tab without agents now has a header holding only the book.

## 2026-10-29 15:32 — One switch for the side panel

The Changes, Files and Queue buttons sat after the tab rows, centred against them, so with tabs on several
rows they ended up beside some tab in the middle, and they did not match: Changes was a "±" glyph, the
Queue button was wider than the rest with its count beside the hourglass. They are now one switch held to
the tab bar's top right, level with the drawer's header however many rows the tabs take: a recessed track
of three keys of one size, Changes drawn as a page with a line added and one taken away, and the open
panel's key raised in the workspace's color. The waiting count is a badge on the hourglass's corner, which
still turns blue while a prompt runs. The prompt library's book stands just apart from it, since it opens a
palette rather than a panel.

## 2026-10-29 15:12 — A button for the prompt library

The prompt library opened only with ⌘⇧L or the command palette, so nothing on screen said it was there. A
book button at the right end of the tab strip, after the Queue hourglass, now opens it, and shows pressed
while it is open. It sits with the drawer's buttons because it acts on the focused workspace, as they do.

## 2026-10-29 15:10 — A calmer workspace card

A busy workspace's card put the team, queue, pins, loop, agent count and every status mark in one row beside
the name, and squeezed the name down to nothing. The card now reads in lines: the name with a tally of its
agents by status, the folder, the Git line, and a tray of chips under it for the team, queue, pinned tabs, loop
and ports, each in its own color, wrapping instead of crowding. A quiet workspace shows no tray at all. Ports
moved into the tray instead of hanging under the card.

## 2026-10-29 15:05 — A prompt library

Prompts you send often had nowhere to live but a note, and reached an agent by copy and paste. They are now
Claude Code's own command files, `~/.claude/commands/*.md` and a repo's `.claude/commands/*.md`, so one
file is `/name` inside Claude and an entry in Herdr's ⌘⇧L palette. Project prompts list first and hide a
global one of the same name; a file that cannot be used (frontmatter that does not parse, too large, a link
out of the repo) is listed as broken with the reason rather than skipped. The selected prompt's text can be
edited before it goes to the focused agent (⌘1), a fresh Claude in a new tab (⌘2) or the workspace's queue
(⌘3). An optional `herdr.run` key picks what Enter does. Pins, variables and the rest are later steps in
[docs/plan-prompt-library.md](docs/plan-prompt-library.md).

## 2026-10-29 14:25 — Copy a finished prompt

A prompt that stopped or failed (its tab closed, its agent exited, you removed it) showed only its first line
in the done list, so there was no easy way to get its text back to queue it again. Each finished row now has
a copy button beside its open-tab button that puts the whole prompt, every line, on the clipboard and shows a
check for a moment. It goes through Tauri's clipboard plugin (already in the Rust side; its JS package and
`clipboard-manager:allow-write-text` are new) rather than `navigator.clipboard`, which the built app's custom
scheme may not allow.

## 2026-10-29 14:10 — A workspace's queue stays on one folder

Queues are kept by folder, and a workspace that herdr names no folder for took the focused tab's, so focusing
a tab in another checkout (an agent started in another repo, say), or a restart that focused one, showed that
folder's empty queue in place of the real one. Nothing was lost, but it looked lost. Such a workspace's folder
is now the one most of its tabs are in, whichever tab is focused, and the panel's header shows it. A window
that does not own the queue (another window holds `queue.lock`) says so instead of showing an empty queue
whose Add button silently did nothing, and a dev build started with its own app id labels its queue a test
queue.

## 2026-10-29 13:54 — A gear for Settings in the status bar

The Settings dialog opened only with ⌘, or from the command palette. A gear button at the right end of the
status bar, after the commands hint, now opens it too (through the same `open_settings` command). It sits
with the app-wide things in the status bar rather than with the tab strip's panel buttons, since settings
belong to the whole app.

## 2026-10-29 13:25 — Settings… in the macOS app menu

The Settings dialog could only be opened with ⌘, or from the command palette. The Herdr menu now has
**Settings…** (⌘,) under About. The rest of Tauri's default menu stays as it was (About, Hide, Quit, and the
Edit menu that copy and paste go through). A click emits `menu://open_settings`, and the webview runs the
catalog's `open_settings` for it. On macOS the menu item owns ⌘,, so the webview's own binding steps aside
and the dialog opens once. Linux and Windows keep Ctrl+,.

## 2026-10-29 13:20 — One window owns the queue, with backups

Two windows of the app (the daily one and a worktree's dev build) share one data folder and each saved the
queue whole from memory, so one overwrote prompts the other had taken from the inbox: two queued prompts
were lost. Now the first window to load the queue holds an exclusive lock on `queue.lock` until it exits,
and any other leaves the queue and its inbox alone, retrying every 5 s. A save first copies the file it
replaces into `queue-backups/` (hourly, last 48 kept), and inbox files move to `queue-inbox/taken/`
(kept 30 days) instead of being deleted.

## 2026-10-29 12:55 — No dev bar on main

A `tauri dev` window on `main` no longer shows the `DEV · main` strip or `[main]` in its title; feature
branches and worktrees still do.

## 2026-10-29 12:47 — Settings docs

- `docs/settings.md` documents every key of `config-tauri.toml` and how a theme is found. The README, its status
  and roadmap, and the architecture tables cover settings and themes; a screenshot shows GitHub Light Default.

## 2026-10-29 12:43 — Provisioned settings file

- `~/.config/herdr/config-tauri.toml` can be a symlink, with every key commented out at its default. A write from the
  Settings dialog lands in the linked file, below its comments, with the link intact.
- Fixed: the read on launch and a read after a write could answer out of order and leave the older settings on
  screen. Only the latest read is applied now.

## 2026-10-29 12:39 — Settings dialog

- ⌘, opens Settings: the theme (one, or a light and dark pair that follows macOS) with a search and a preview in
  the theme's own colors, the terminal font, size and line height, the interface text size, the close
  confirmation and the new tab command. Each change is written to the file at once; there is no Save.
- "Open settings file" opens it in VS Code.
- Fixed: changing a terminal font setting no longer moves the focus out of the dialog.

## 2026-10-29 12:34 — Settings from config-tauri.toml

- The window reads `~/.config/herdr/config-tauri.toml` on launch and whenever it comes back to the front. A bad
  value or an unknown key is a dismissible warning, never a failed load.
- ⌘+ / ⌘- / ⌘0 save the terminal size, so it survives a relaunch.
- New settings: `terminal.font_family`, `terminal.line_height`, `ui.font_size`, `confirm_close_tab` and
  `new_tab.command`.

## 2026-10-29 12:28 — Settings file and theme folders (Rust)

- `settings_load` / `settings_set` read the file and write one key at a time with `toml_edit`, keeping comments;
  `theme_list` / `theme_read` read Ghostty's theme folders, and a path only when the file names it.

## 2026-10-29 12:23 — Themes apply live

- A theme sets the chrome's colors, the terminal's colors and the workspace hues at once, without reconnecting.

## 2026-10-29 12:18 — Theme model

- Ghostty theme files, herdr-gpui's 28 bundled themes and five hand palettes under the same names, and chrome
  colors derived from a theme, with status colors nudged to 3:1 on the chrome. Terminal colors are never changed.
  The current colors are the theme Herdr Night, the default.

## 2026-10-29 12:12 — Chrome colors as tokens

- Every color in `styles.css` is a CSS token, so a theme can set all of them. Nothing looks different.
