// Prevents an extra console window on Windows in release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    #[cfg(windows)]
    if !ai_ics_guide_lib::ensure_webview2() {
        return;
    }
    ai_ics_guide_lib::run()
}
