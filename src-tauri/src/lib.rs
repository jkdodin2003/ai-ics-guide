//! Native shell for 「AI 工控实战向导」.
//!
//! The shell stays deliberately small: it never touches system settings and
//! never runs scripts. It only
//!   * reads an optional external `catalog.json` (next to the executable and in
//!     the per-user app data folder) so the author can extend the catalog
//!     without rebuilding,
//!   * opens http(s) links in the system browser,
//!   * writes an exported `catalog.json` where the user chose in a save dialog,
//!   * sizes the window to the current screen and shows it once the UI is painted.

use serde::Serialize;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::{AppHandle, LogicalSize, Manager, WebviewWindow};
use tauri_plugin_opener::OpenerExt;

const CATALOG_FILE: &str = "catalog.json";
const MAX_CATALOG_BYTES: u64 = 4 * 1024 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ExternalCatalog {
    source: &'static str,
    found: bool,
    content: Option<String>,
    error: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AppPaths {
    exe_dir: Option<String>,
    app_data_dir: Option<String>,
}

/// Folders that count as "next to the program". On macOS the executable sits
/// inside `X.app/Contents/MacOS`, so the folder holding `X.app` comes first.
fn exe_dirs() -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    if let Some(dir) = std::env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf)) {
        #[cfg(target_os = "macos")]
        if dir.ends_with("Contents/MacOS") {
            if let Some(bundle_parent) = dir.parent().and_then(Path::parent).and_then(Path::parent) {
                dirs.push(bundle_parent.to_path_buf());
            }
        }
        dirs.push(dir);
    }
    dirs
}

fn primary_exe_dir() -> Option<PathBuf> {
    exe_dirs().into_iter().next()
}

/// Decode text the way Windows editors save it: UTF-8 (with or without BOM)
/// or UTF-16 with BOM.
fn decode_text(bytes: &[u8]) -> Result<String, String> {
    if let Some(rest) = bytes.strip_prefix(&[0xEF, 0xBB, 0xBF]) {
        return String::from_utf8(rest.to_vec()).map_err(|_| utf8_hint());
    }
    let utf16 = |rest: &[u8], le: bool| -> Result<String, String> {
        if rest.len() % 2 != 0 {
            return Err(utf8_hint());
        }
        let units: Vec<u16> = rest
            .chunks_exact(2)
            .map(|c| if le { u16::from_le_bytes([c[0], c[1]]) } else { u16::from_be_bytes([c[0], c[1]]) })
            .collect();
        String::from_utf16(&units).map_err(|_| utf8_hint())
    };
    if let Some(rest) = bytes.strip_prefix(&[0xFF, 0xFE]) {
        return utf16(rest, true);
    }
    if let Some(rest) = bytes.strip_prefix(&[0xFE, 0xFF]) {
        return utf16(rest, false);
    }
    String::from_utf8(bytes.to_vec()).map_err(|_| utf8_hint())
}

fn utf8_hint() -> String {
    "文件编码无法识别，请用记事本「另存为」并选择 UTF-8 编码后重试".to_string()
}

fn read_catalog(dir: &Path) -> Option<Result<String, String>> {
    let path = dir.join(CATALOG_FILE);
    let meta = std::fs::metadata(&path).ok()?;
    if !meta.is_file() {
        return None;
    }
    if meta.len() > MAX_CATALOG_BYTES {
        return Some(Err("文件超过 4 MB，已忽略".to_string()));
    }
    Some(
        std::fs::read(&path)
            .map_err(|e| format!("无法读取文件：{e}"))
            .and_then(|b| decode_text(&b)),
    )
}

fn to_external(source: &'static str, found: Option<Result<String, String>>) -> ExternalCatalog {
    match found {
        None => ExternalCatalog { source, found: false, content: None, error: None },
        Some(Ok(text)) => ExternalCatalog { source, found: true, content: Some(text), error: None },
        Some(Err(e)) => ExternalCatalog { source, found: true, content: None, error: Some(e) },
    }
}

#[tauri::command]
fn load_external_catalogs(app: AppHandle) -> Vec<ExternalCatalog> {
    let exe = exe_dirs().iter().find_map(|d| read_catalog(d));
    let data = app.path().app_data_dir().ok().and_then(|d| read_catalog(&d));
    vec![to_external("exe_dir", exe), to_external("app_data", data)]
}

#[tauri::command]
fn get_paths(app: AppHandle) -> AppPaths {
    AppPaths {
        exe_dir: primary_exe_dir().map(|p| p.to_string_lossy().into_owned()),
        app_data_dir: app.path().app_data_dir().ok().map(|p| p.to_string_lossy().into_owned()),
    }
}

fn is_http_url(url: &str) -> bool {
    let lower = url.trim().to_ascii_lowercase();
    (lower.starts_with("https://") || lower.starts_with("http://"))
        && !url.chars().any(|c| c.is_whitespace() || c.is_control() || c == '"' || c == '<' || c == '>')
}

#[tauri::command]
fn open_external(app: AppHandle, url: String) -> Result<(), String> {
    if !is_http_url(&url) {
        return Err("只允许打开 http(s) 链接".into());
    }
    app.opener().open_url(url.trim(), None::<&str>).map_err(|e| e.to_string())
}

#[tauri::command]
fn open_folder(app: AppHandle, which: String) -> Result<(), String> {
    let dir = match which.as_str() {
        "exe_dir" => primary_exe_dir(),
        "app_data" => app.path().app_data_dir().ok(),
        _ => None,
    }
    .ok_or_else(|| "找不到该文件夹".to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    app.opener()
        .open_path(dir.to_string_lossy(), None::<&str>)
        .map_err(|e| e.to_string())
}

/// Only used for the catalog export; the path comes from a native save dialog.
#[tauri::command]
fn write_text_file(path: String, content: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    let is_json = p.extension().map(|e| e.eq_ignore_ascii_case("json")).unwrap_or(false);
    if !is_json {
        return Err("只能导出 .json 文件".into());
    }
    std::fs::write(&p, content).map_err(|e| format!("写入失败：{e}"))
}

/// The UI calls this after its first paint so the window appears without a blank flash.
#[tauri::command]
fn app_ready(window: WebviewWindow) {
    if !window.is_visible().unwrap_or(true) {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// Fit the default window to small laptop screens (e.g. 1366×768 at 100 %).
fn fit_to_screen(window: &WebviewWindow) {
    let Ok(Some(monitor)) = window.current_monitor() else { return };
    let scale = monitor.scale_factor();
    let area = monitor.work_area().size.to_logical::<f64>(scale);
    let width = (area.width * 0.94).min(1360.0).max(960.0_f64.min(area.width));
    let height = (area.height * 0.92).min(860.0).max(640.0_f64.min(area.height));
    let _ = window.set_size(LogicalSize::new(width.round(), height.round()));
    let _ = window.center();
}

#[cfg(feature = "selftest")]
#[tauri::command]
fn selftest_report(app: AppHandle, window: WebviewWindow, report: String) {
    if let Ok(path) = std::env::var("AIGK_SELFTEST") {
        let visible = window.is_visible().unwrap_or(false);
        let size = window.inner_size().map(|s| format!("{}x{}", s.width, s.height)).unwrap_or_default();
        let wrapped = format!("{{\"windowVisible\":{visible},\"innerSize\":\"{size}\",\"ui\":{report}}}");
        let _ = std::fs::write(path, wrapped);
    }
    app.exit(0);
}

#[cfg(windows)]
pub fn ensure_webview2() -> bool {
    if wry::webview_version().is_ok() {
        return true;
    }
    let choice = rfd::MessageDialog::new()
        .set_level(rfd::MessageLevel::Warning)
        .set_title("AI 工控实战向导 · 需要 WebView2 运行时")
        .set_description(
            "本软件的界面需要 Microsoft Edge WebView2 运行时（Windows 11 已自带，多数 Windows 10 也已通过系统更新装好）。\n\n\
             点击「确定」打开微软官方下载页，安装「常青版引导程序（Evergreen Bootstrapper）」后，重新打开本软件即可。",
        )
        .set_buttons(rfd::MessageButtons::OkCancel)
        .show();
    if matches!(choice, rfd::MessageDialogResult::Ok) {
        let _ = tauri_plugin_opener::open_url("https://developer.microsoft.com/microsoft-edge/webview2/", None::<&str>);
    }
    false
}

#[cfg(not(feature = "selftest"))]
fn handlers() -> impl Fn(tauri::ipc::Invoke) -> bool + Send + Sync + 'static {
    tauri::generate_handler![load_external_catalogs, get_paths, open_external, open_folder, write_text_file, app_ready]
}

#[cfg(feature = "selftest")]
fn handlers() -> impl Fn(tauri::ipc::Invoke) -> bool + Send + Sync + 'static {
    tauri::generate_handler![
        load_external_catalogs,
        get_paths,
        open_external,
        open_folder,
        write_text_file,
        app_ready,
        selftest_report
    ]
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }));
    }

    builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(handlers())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                fit_to_screen(&window);
                #[cfg(feature = "selftest")]
                if std::env::var("AIGK_SELFTEST").is_ok() {
                    let w = window.clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(Duration::from_millis(4000));
                        let _ = w.eval("window.__aigkSelfTest && window.__aigkSelfTest()");
                    });
                }
                // Safety net: show the window even if the UI never reports ready.
                let w = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(2500));
                    if !w.is_visible().unwrap_or(true) {
                        let _ = w.show();
                    }
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("failed to start AI 工控实战向导");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decodes_bom_variants() {
        assert_eq!(decode_text(b"\xEF\xBB\xBF{\"a\":1}").unwrap(), "{\"a\":1}");
        assert_eq!(decode_text(b"{}").unwrap(), "{}");
        let le: Vec<u8> = [0xFF, 0xFE].into_iter().chain("{\"中\":1}".encode_utf16().flat_map(|u| u.to_le_bytes())).collect();
        assert_eq!(decode_text(&le).unwrap(), "{\"中\":1}");
        assert!(decode_text(&[0xC4, 0xE3, 0xBA, 0xC3]).is_err()); // GBK bytes
    }

    #[test]
    fn only_http_urls() {
        assert!(is_http_url("https://github.com/jkdodin2003"));
        assert!(is_http_url("http://example.com"));
        assert!(!is_http_url("file:///C:/Windows"));
        assert!(!is_http_url("javascript:alert(1)"));
        assert!(!is_http_url("https://a.com/ b"));
        assert!(!is_http_url("calc.exe"));
    }
}
