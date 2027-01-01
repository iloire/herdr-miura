//! Starting this machine's daemon when nothing listens on its socket, as
//! `herdr` itself and herdr-gpui do: after a restart the app opens at login,
//! before any terminal has run `herdr`.
//!
//! The daemon hands its environment to every pane, and an app opened at
//! login has launchd's bare one, so it is started through the user's login
//! shell. It gets its own process group, since it outlives this window.

use std::{
    fs::{File, OpenOptions},
    io,
    os::unix::{net::UnixStream, process::CommandExt},
    path::Path,
    process::{Command, Stdio},
    sync::atomic::{AtomicBool, Ordering},
    thread,
    time::{Duration, Instant},
};

/// Restoring a large session takes a few seconds before the socket is there.
const TIMEOUT: Duration = Duration::from_secs(20);
const POLL: Duration = Duration::from_millis(50);

/// `herdr server`, run by the login shell so it has the user's `PATH`.
pub fn command() -> Command {
    let herdr = crate::process::find("herdr").map_or_else(|| "herdr".into(), |path| path.into_os_string());
    let shell = std::env::var_os("SHELL").filter(|shell| !shell.is_empty());
    let mut command = crate::process::command(shell.as_deref().unwrap_or("/bin/sh".as_ref()));
    if shell.is_some() {
        command.args(["-l", "-i"]);
    }
    command.args(["-c", r#"exec "$0" server"#]).arg(herdr);
    command
}

/// Whether nothing listens at the socket, as opposed to a daemon refusing us.
pub fn absent(error: &io::Error) -> bool {
    matches!(error.kind(), io::ErrorKind::NotFound | io::ErrorKind::ConnectionRefused)
}

/// Runs `command` and waits for `socket` to answer. Stable and Edge open
/// together at login, so a lock beside the socket lets one of them start the
/// daemon while the other waits and then finds it running.
pub fn start(socket: &Path, mut command: Command, stop: &AtomicBool) -> io::Result<UnixStream> {
    let _lock = lock(socket);
    match UnixStream::connect(socket) {
        Err(error) if absent(&error) => {}
        answer => return answer,
    }
    command
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .process_group(0);
    let mut child = command.spawn()?;
    let deadline = Instant::now() + TIMEOUT;
    let result = loop {
        match UnixStream::connect(socket) {
            Err(error) if absent(&error) => {
                // A clean exit may be a daemon that forked; a failed one started nothing.
                let failed = child.try_wait()?.is_some_and(|status| !status.success());
                if failed || stop.load(Ordering::Acquire) || Instant::now() >= deadline {
                    break Err(error);
                }
                thread::sleep(POLL);
            }
            answer => break answer,
        }
    };
    // Reap the daemon if it exits while this app is still open.
    let _ = thread::Builder::new().name("herdr-daemon-wait".into()).spawn(move || child.wait());
    result
}

fn lock(socket: &Path) -> Option<File> {
    let file = OpenOptions::new()
        .create(true)
        .truncate(false)
        .write(true)
        .open(socket.with_extension("starting.lock"))
        .ok()?;
    file.lock().ok()?;
    Some(file)
}
