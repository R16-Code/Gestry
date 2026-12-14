mod win_media;

use std::collections::HashSet;
use std::path::Path;
use std::sync::Mutex;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, Position, Size, WebviewWindow,
    WindowEvent,
};
use serde::{Deserialize, Serialize};
use tauri_plugin_opener::OpenerExt;
use win_media::{
    control_media_sync, get_keep_awake_sync, get_media_session_sync, get_system_pulse_sync,
    get_system_volume_sync, list_audio_sessions_sync, pick_screen_color_sync,
    read_clipboard_if_changed_sync, recognize_image_ocr_sync, scroll_os_sync,
    set_audio_session_mute_sync, set_audio_session_volume_sync, set_keep_awake_sync,
    set_system_volume_sync, start_global_hotkey_listener, toggle_pin_active_window_sync,
    toggle_system_mute_sync, unpin_all_windows_sync, update_global_hotkeys_sync,
    write_clipboard_text_sync, AudioAppSession, ClipboardUpdate, GlobalShortcutsSpec,
    PinnedWindowResult, WindowsMediaInfo, WindowsSystemPulse,
};

const DASHBOARD_DEFAULT_W: f64 = 960.0;
const DASHBOARD_DEFAULT_H: f64 = 600.0;
const ISLAND_SLIM_W: f64 = 208.0;
const ISLAND_SLIM_H: f64 = 32.0;
const ISLAND_COLLAPSED_W: f64 = 356.0;
const ISLAND_COLLAPSED_H: f64 = 52.0;
const ISLAND_HOVER_W: f64 = 436.0;
const ISLAND_HOVER_H: f64 = 58.0;
const ISLAND_EXPANDED_W: f64 = 448.0;
const ISLAND_EXPANDED_H: f64 = 444.0;

#[derive(Clone)]
struct IslandLayout {
    mode: String,
    position: String,
    monitor_index: Option<usize>,
}

struct IslandLayoutState(Mutex<IslandLayout>);

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct MonitorInfo {
    index: usize,
    name: String,
    width: u32,
    height: u32,
    is_primary: bool,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct InstalledApp {
    name: String,
    target: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DroppedFileInfo {
    name: String,
    path: String,
    size_label: String,
    is_image: bool,
    is_dir: bool,
    preview_data_url: Option<String>,
}

fn format_file_size(bytes: u64) -> String {
    if bytes < 1024 {
        format!("{bytes} B")
    } else if bytes < 1024 * 1024 {
        format!("{} KB", (bytes / 1024).max(1))
    } else if bytes < 1024 * 1024 * 1024 {
        format!("{:.1} MB", (bytes as f64) / (1024.0 * 1024.0))
    } else {
        format!("{:.1} GB", (bytes as f64) / (1024.0 * 1024.0 * 1024.0))
    }
}

fn encode_base64(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(((input.len() + 2) / 3) * 4);
    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((n >> 18) & 63) as usize] as char);
        out.push(TABLE[((n >> 12) & 63) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((n >> 6) & 63) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(n & 63) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

fn position_dashboard_safely(window: &WebviewWindow) {
    let monitor = window
        .primary_monitor()
        .ok()
        .flatten()
        .or_else(|| window.current_monitor().ok().flatten());

    if let Some(m) = monitor {
        let scale = window.scale_factor().unwrap_or(m.scale_factor());
        let mon_pos = m.position();
        let mon_size = m.size();
        let mon_logical_w = (mon_size.width as f64) / scale;
        let mon_logical_h = (mon_size.height as f64) / scale;

        let target_w = DASHBOARD_DEFAULT_W.min(mon_logical_w * 0.90).max(680.0);
        let target_h = DASHBOARD_DEFAULT_H.min(mon_logical_h * 0.80).max(460.0);
        let _ = window.set_size(Size::Logical(LogicalSize::new(target_w, target_h)));

        let phys_w = (target_w * scale).round() as i32;
        let x = mon_pos.x + ((mon_size.width as i32 - phys_w) / 2);
        let y = mon_pos.y + (58.0 * scale).round() as i32;
        let _ = window.set_position(Position::Physical(PhysicalPosition::new(x, y)));
    }
}

fn island_dimensions(mode: &str) -> (f64, f64) {
    match mode {
        "slim" => (ISLAND_SLIM_W, ISLAND_SLIM_H),
        "hover" => (ISLAND_HOVER_W, ISLAND_HOVER_H),
        "expanded" => (ISLAND_EXPANDED_W, ISLAND_EXPANDED_H),
        _ => (ISLAND_COLLAPSED_W, ISLAND_COLLAPSED_H),
    }
}

fn position_island(
    window: &WebviewWindow,
    mode: &str,
    position: &str,
    monitor_index: Option<usize>,
) {
    let (logical_w, logical_h) = island_dimensions(mode);
    let _ = window.set_size(Size::Logical(LogicalSize::new(logical_w, logical_h)));

    let monitor = monitor_index
        .and_then(|idx| {
            window
                .available_monitors()
                .ok()
                .and_then(|list| list.into_iter().nth(idx))
        })
        .or_else(|| window.primary_monitor().ok().flatten())
        .or_else(|| window.current_monitor().ok().flatten());

    if let Some(m) = monitor {
        let scale = m.scale_factor();
        let phys_w = (logical_w * scale).round() as i32;
        let phys_h = (logical_h * scale).round() as i32;
        let mon_pos = m.position();
        let mon_size = m.size();

        let (x, y) = match position {
            "top_right" => {
                // Leave room on the right for browser minimize/maximize/close window controls
                let right_margin = (155.0 * scale).round() as i32;
                let max_x = mon_pos.x + mon_size.width as i32 - phys_w - right_margin;
                (max_x.max(mon_pos.x + 8), mon_pos.y)
            }
            "bottom_center" => {
                let cx = mon_pos.x + ((mon_size.width as i32 - phys_w) / 2);
                let taskbar_offset = (52.0 * scale).round() as i32;
                let by = mon_pos.y + mon_size.height as i32 - phys_h - taskbar_offset;
                (cx, by.max(mon_pos.y))
            }
            _ => {
                let cx = mon_pos.x + ((mon_size.width as i32 - phys_w) / 2);
                (cx, mon_pos.y)
            }
        };
        let _ = window.set_position(Position::Physical(PhysicalPosition::new(x, y)));
    }
}

#[tauri::command]
fn list_monitors(app: AppHandle) -> Vec<MonitorInfo> {
    let primary = app
        .get_webview_window("main")
        .or_else(|| app.get_webview_window("island"))
        .and_then(|w| w.primary_monitor().ok().flatten());
    let monitors = app
        .get_webview_window("main")
        .or_else(|| app.get_webview_window("island"))
        .and_then(|w| w.available_monitors().ok())
        .unwrap_or_default();

    monitors
        .into_iter()
        .enumerate()
        .map(|(index, m)| {
            let size = m.size();
            let pos = m.position();
            let is_primary = primary
                .as_ref()
                .map(|p| p.position() == pos && p.size() == size)
                .unwrap_or(index == 0);
            MonitorInfo {
                index,
                name: format!("Monitor {} ({}×{})", index + 1, size.width, size.height),
                width: size.width,
                height: size.height,
                is_primary,
            }
        })
        .collect()
}

#[tauri::command]
async fn get_windows_media_session() -> WindowsMediaInfo {
    tauri::async_runtime::spawn_blocking(get_media_session_sync)
        .await
        .unwrap_or_default()
}

#[tauri::command]
async fn control_windows_media(action: String) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || control_media_sync(&action))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn get_windows_volume() -> Result<u8, String> {
    tauri::async_runtime::spawn_blocking(get_system_volume_sync)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn set_windows_volume(percent: u8) -> Result<u8, String> {
    tauri::async_runtime::spawn_blocking(move || set_system_volume_sync(percent))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn toggle_windows_mute() -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(toggle_system_mute_sync)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn scroll_windows_os(delta: i32) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || scroll_os_sync(delta))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
fn open_external_target(app: AppHandle, url: String) -> Result<(), String> {
    let lower = url.to_ascii_lowercase();
    if !(lower.starts_with("https://")
        || lower.starts_with("http://")
        || lower.starts_with("spotify:"))
    {
        return Err("Skema URL tidak diizinkan".to_string());
    }
    app.opener()
        .open_url(&url, None::<&str>)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn inspect_dropped_file(path: String) -> Result<DroppedFileInfo, String> {
    let target = std::path::Path::new(&path);
    let meta = std::fs::metadata(target).map_err(|e| e.to_string())?;
    let is_dir = meta.is_dir();
    let name = target
        .file_name()
        .and_then(|n| n.to_str())
        .filter(|s| !s.is_empty())
        .unwrap_or(&path)
        .to_string();

    let ext = target
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    let image_mime = match ext.as_str() {
        "png" => Some("image/png"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "webp" => Some("image/webp"),
        "gif" => Some("image/gif"),
        "bmp" => Some("image/bmp"),
        _ => None,
    };
    let is_image = !is_dir && image_mime.is_some();

    let preview_data_url = if is_image && meta.len() <= 8_000_000 {
        image_mime.and_then(|mime| {
            std::fs::read(target)
                .ok()
                .map(|bytes| format!("data:{mime};base64,{}", encode_base64(&bytes)))
        })
    } else {
        None
    };

    Ok(DroppedFileInfo {
        name,
        path,
        size_label: if is_dir {
            "Folder".to_string()
        } else {
            format_file_size(meta.len())
        },
        is_image,
        is_dir,
        preview_data_url,
    })
}

#[tauri::command]
fn open_local_file(app: AppHandle, path: String) -> Result<(), String> {
    if !std::path::Path::new(&path).exists() {
        return Err("File atau folder tidak ditemukan".to_string());
    }
    app.opener()
        .open_path(&path, None::<&str>)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn reveal_local_file(app: AppHandle, path: String) -> Result<(), String> {
    if !std::path::Path::new(&path).exists() {
        return Err("File atau folder tidak ditemukan".to_string());
    }
    app.opener()
        .reveal_item_in_dir(&path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn copy_file_to_clipboard(path: String) -> Result<String, String> {
    let target = path.trim().to_string();
    if target.is_empty() || !std::path::Path::new(&target).exists() {
        return Err("File atau folder tidak ditemukan".to_string());
    }
    tauri::async_runtime::spawn_blocking(move || {
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            let script = r#"
$p = $env:GESTRY_CLIP_PATH
if (-not $p -or -not (Test-Path -LiteralPath $p)) { throw 'Missing file' }
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$data = New-Object System.Windows.Forms.DataObject
$col = New-Object System.Collections.Specialized.StringCollection
$null = $col.Add($p)
$data.SetFileDropList($col)
$ext = [System.IO.Path]::GetExtension($p).ToLowerInvariant()
if ($ext -in @('.png', '.jpg', '.jpeg', '.bmp', '.gif')) {
    $src = $null
    try {
        $src = [System.Drawing.Image]::FromFile($p)
        $bmp = New-Object System.Drawing.Bitmap($src)
        $data.SetImage($bmp)
    } finally {
        if ($src) { $src.Dispose() }
    }
}
[System.Windows.Forms.Clipboard]::SetDataObject($data, $true)
"#;
            let out = std::process::Command::new("powershell.exe")
                .args([
                    "-NoProfile",
                    "-NonInteractive",
                    "-STA",
                    "-WindowStyle",
                    "Hidden",
                    "-Command",
                    script,
                ])
                .env("GESTRY_CLIP_PATH", &target)
                .creation_flags(0x08000000)
                .output()
                .map_err(|e| e.to_string())?;
            if !out.status.success() {
                let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
                return Err(if err.is_empty() {
                    "Gagal menyalin file ke clipboard".to_string()
                } else {
                    err
                });
            }
            return Ok(target);
        }
        #[cfg(not(windows))]
        {
            let _ = target;
            Err("Clipboard file hanya didukung di Windows".to_string())
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn configure_island_window(
    app: AppHandle,
    state: tauri::State<'_, IslandLayoutState>,
    mode: String,
    position: String,
    monitor_index: Option<usize>,
) -> Result<(), String> {
    if let Ok(mut guard) = state.0.lock() {
        *guard = IslandLayout {
            mode: mode.clone(),
            position: position.clone(),
            monitor_index,
        };
    }
    if let Some(island) = app.get_webview_window("island") {
        position_island(&island, &mode, &position, monitor_index);
    }
    Ok(())
}

#[tauri::command]
fn resize_island(
    app: AppHandle,
    state: tauri::State<'_, IslandLayoutState>,
    expanded: bool,
) -> Result<(), String> {
    let mode = if expanded { "expanded" } else { "collapsed" };
    let (pos, mon_idx) = state
        .0
        .lock()
        .map(|g| (g.position.clone(), g.monitor_index))
        .unwrap_or_else(|_| ("top_center".to_string(), None));
    if let Ok(mut guard) = state.0.lock() {
        guard.mode = mode.to_string();
    }
    if let Some(island) = app.get_webview_window("island") {
        position_island(&island, mode, &pos, mon_idx);
    }
    Ok(())
}

#[tauri::command]
fn get_island_visible(app: AppHandle) -> bool {
    app.get_webview_window("island")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false)
}

#[tauri::command]
fn get_dashboard_visible(app: AppHandle) -> bool {
    app.get_webview_window("main")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false)
}

#[tauri::command]
fn show_dashboard(app: AppHandle) -> Result<(), String> {
    if let Some(main_win) = app.get_webview_window("main") {
        position_dashboard_safely(&main_win);
        let _ = main_win.unminimize();
        let _ = main_win.show();
        let _ = main_win.set_focus();
        let _ = app.emit("gestry://dashboard-visibility", true);
    }
    Ok(())
}

#[tauri::command]
fn hide_dashboard(app: AppHandle) -> Result<(), String> {
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.hide();
        let _ = app.emit("gestry://dashboard-visibility", false);
    }
    Ok(())
}

#[derive(Deserialize)]
struct PsStartApp {
    #[serde(rename = "Name")]
    name: Option<String>,
    #[serde(rename = "AppID")]
    app_id: Option<String>,
}

fn should_skip_app_name(lower: &str) -> bool {
    const SKIP: &[&str] = &[
        "uninstall",
        "readme",
        "help",
        "license",
        "manual",
        "website",
        "documentation",
    ];
    SKIP.iter().any(|k| lower.contains(k))
}

fn scan_start_apps_powershell() -> Vec<InstalledApp> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let output = std::process::Command::new("powershell.exe")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-WindowStyle",
                "Hidden",
                "-Command",
                "[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false); @(Get-StartApps) | Select-Object Name,AppID | ConvertTo-Json -Compress",
            ])
            .creation_flags(0x08000000)
            .output();

        let Ok(out) = output else {
            return Vec::new();
        };
        if !out.status.success() {
            return Vec::new();
        }
        let stdout = String::from_utf8_lossy(&out.stdout);
        let raw = stdout.trim_start_matches('\u{feff}').trim();
        if raw.is_empty() {
            return Vec::new();
        }

        let parsed = serde_json::from_str::<Vec<PsStartApp>>(raw)
            .or_else(|_| serde_json::from_str::<PsStartApp>(raw).map(|one| vec![one]))
            .unwrap_or_default();

        return parsed
            .into_iter()
            .filter_map(|item| {
                let name = item.name?.trim().to_string();
                let app_id = item.app_id?.trim().to_string();
                if name.is_empty() || app_id.is_empty() {
                    return None;
                }
                let lower = name.to_ascii_lowercase();
                if should_skip_app_name(&lower) {
                    return None;
                }
                Some(InstalledApp {
                    name,
                    target: format!("appsfolder:{app_id}"),
                })
            })
            .collect();
    }
    #[cfg(not(windows))]
    {
        Vec::new()
    }
}

fn collect_lnk_recursive(dir: &Path, depth: u8, out: &mut Vec<InstalledApp>, seen: &mut HashSet<String>) {
    if depth > 3 {
        return;
    }
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            collect_lnk_recursive(&path, depth + 1, out, seen);
            continue;
        }
        let is_lnk = path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("lnk"))
            .unwrap_or(false);
        if !is_lnk {
            continue;
        }
        let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
            continue;
        };
        let lower = stem.to_ascii_lowercase();
        if should_skip_app_name(&lower) {
            continue;
        }
        if seen.insert(lower) {
            out.push(InstalledApp {
                name: stem.trim().to_string(),
                target: path.to_string_lossy().to_string(),
            });
        }
    }
}

fn scan_start_menu_apps() -> Vec<InstalledApp> {
    let mut out = Vec::new();
    let mut seen = HashSet::new();

    for app_item in scan_start_apps_powershell() {
        let lower = app_item.name.to_ascii_lowercase();
        if seen.insert(lower) {
            out.push(app_item);
        }
    }

    if let Ok(program_data) = std::env::var("ProgramData") {
        let p = Path::new(&program_data).join(r"Microsoft\Windows\Start Menu\Programs");
        collect_lnk_recursive(&p, 0, &mut out, &mut seen);
    } else {
        collect_lnk_recursive(
            Path::new(r"C:\ProgramData\Microsoft\Windows\Start Menu\Programs"),
            0,
            &mut out,
            &mut seen,
        );
    }

    if let Ok(appdata) = std::env::var("APPDATA") {
        let p = Path::new(&appdata).join(r"Microsoft\Windows\Start Menu\Programs");
        collect_lnk_recursive(&p, 0, &mut out, &mut seen);
    }

    out.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));
    out.truncate(250);
    out
}

fn spawn_detached_command(bin: &str) -> Result<(), String> {
    let mut cmd = std::process::Command::new(bin);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    cmd.spawn().map_err(|e| e.to_string())?;
    Ok(())
}

fn open_appsfolder_id(app: &AppHandle, app_id: &str) -> Result<(), String> {
    let clean_id = app_id.trim();
    if clean_id.is_empty() {
        return Err("AppID kosong".to_string());
    }
    if Path::new(clean_id).exists() {
        if app.opener().open_path(clean_id, None::<&str>).is_ok() {
            return Ok(());
        }
    }
    let mut cmd = std::process::Command::new("explorer.exe");
    cmd.arg(format!("shell:AppsFolder\\{clean_id}"));
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    cmd.spawn().map_err(|e| e.to_string())?;
    Ok(())
}

fn open_shell_target(app: &AppHandle, target: &str) -> Result<(), String> {
    if app.opener().open_path(target, None::<&str>).is_ok() {
        return Ok(());
    }
    let mut cmd = std::process::Command::new("explorer.exe");
    cmd.arg(target);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    cmd.spawn().map_err(|e| e.to_string())?;
    Ok(())
}

fn resolve_and_open_target_with_catalog(
    app: &AppHandle,
    raw: &str,
    catalog: Option<&[InstalledApp]>,
) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Target aplikasi kosong".to_string());
    }

    let lower = trimmed.to_ascii_lowercase();
    if let Some(app_id) = trimmed
        .strip_prefix("appsfolder:")
        .or_else(|| trimmed.strip_prefix("APPSFOLDER:"))
    {
        open_appsfolder_id(app, app_id)?;
        return Ok(app_id.trim().to_string());
    }

    if lower.starts_with("http://") || lower.starts_with("https://") || lower.starts_with("spotify:") {
        app.opener()
            .open_url(trimmed, None::<&str>)
            .map_err(|e| e.to_string())?;
        return Ok(trimmed.to_string());
    }

    if Path::new(trimmed).exists() {
        let label = Path::new(trimmed)
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or(trimmed)
            .to_string();
        app.opener()
            .open_path(trimmed, None::<&str>)
            .map_err(|e| e.to_string())?;
        return Ok(label);
    }

    if lower == "spotify" {
        if app.opener().open_url("spotify:", None::<&str>).is_ok() {
            return Ok("Spotify".to_string());
        }
    }
    if lower == "notepad" {
        spawn_detached_command("notepad.exe")?;
        return Ok("Notepad".to_string());
    }
    if lower == "kalkulator" || lower == "calculator" || lower == "calc" {
        spawn_detached_command("calc.exe")?;
        return Ok("Kalkulator".to_string());
    }
    if lower == "terminal" || lower == "windows terminal" || lower == "wt" {
        if spawn_detached_command("wt.exe").is_ok() {
            return Ok("Terminal".to_string());
        }
        spawn_detached_command("powershell.exe")?;
        return Ok("PowerShell".to_string());
    }
    if lower == "explorer" || lower == "file explorer" {
        spawn_detached_command("explorer.exe")?;
        return Ok("File Explorer".to_string());
    }
    if lower == "task manager" || lower == "taskmgr" || lower == "pengelola tugas" {
        open_shell_target(app, "taskmgr.exe")?;
        return Ok("Task Manager".to_string());
    }
    if lower == "settings"
        || lower == "windows settings"
        || lower == "pengaturan windows"
        || lower == "setting"
    {
        app.opener()
            .open_url("ms-settings:", None::<&str>)
            .map_err(|e| e.to_string())?;
        return Ok("Windows Settings".to_string());
    }
    if lower == "bluetooth settings" || lower == "pengaturan bluetooth" {
        app.opener()
            .open_url("ms-settings:bluetooth", None::<&str>)
            .map_err(|e| e.to_string())?;
        return Ok("Bluetooth Settings".to_string());
    }
    if lower == "wifi settings" || lower == "wi-fi settings" || lower == "pengaturan wifi" {
        app.opener()
            .open_url("ms-settings:network-wifi", None::<&str>)
            .map_err(|e| e.to_string())?;
        return Ok("Wi-Fi Settings".to_string());
    }
    if lower == "sound settings" || lower == "pengaturan suara" || lower == "pengaturan audio" {
        app.opener()
            .open_url("ms-settings:sound", None::<&str>)
            .map_err(|e| e.to_string())?;
        return Ok("Sound Settings".to_string());
    }
    if lower == "display settings" || lower == "pengaturan layar" {
        app.opener()
            .open_url("ms-settings:display", None::<&str>)
            .map_err(|e| e.to_string())?;
        return Ok("Display Settings".to_string());
    }
    if lower == "control panel" || lower == "panel kontrol" || lower == "control" {
        open_shell_target(app, "control.exe")?;
        return Ok("Control Panel".to_string());
    }
    if lower == "paint" || lower == "mspaint" {
        open_shell_target(app, "mspaint.exe")?;
        return Ok("Paint".to_string());
    }
    if lower == "snipping tool" || lower == "alat pemotong" || lower == "screenshot tool" {
        if app.opener().open_url("ms-screenclip:", None::<&str>).is_ok() {
            return Ok("Snipping Tool".to_string());
        }
        open_shell_target(app, "SnippingTool.exe")?;
        return Ok("Snipping Tool".to_string());
    }
    if lower == "cmd" || lower == "command prompt" {
        open_shell_target(app, "cmd.exe")?;
        return Ok("Command Prompt".to_string());
    }
    if lower == "powershell" {
        open_shell_target(app, "powershell.exe")?;
        return Ok("PowerShell".to_string());
    }
    if lower == "device manager" || lower == "manajer perangkat" || lower == "devmgmt" {
        open_shell_target(app, "devmgmt.msc")?;
        return Ok("Device Manager".to_string());
    }
    if lower == "resource monitor" || lower == "resmon" {
        open_shell_target(app, "resmon.exe")?;
        return Ok("Resource Monitor".to_string());
    }

    let query = match lower.as_str() {
        "vs code" | "vscode" => "visual studio code",
        "ms word" | "microsoft word" => "word",
        "ms excel" | "microsoft excel" => "excel",
        "chrome" => "google chrome",
        "edge" => "microsoft edge",
        "wa" => "whatsapp",
        _ => lower.as_str(),
    };

    let owned_apps;
    let apps: &[InstalledApp] = match catalog {
        Some(c) => c,
        None => {
            owned_apps = scan_start_menu_apps();
            &owned_apps
        }
    };

    let found = apps
        .iter()
        .find(|a| a.name.to_ascii_lowercase() == query)
        .or_else(|| apps.iter().find(|a| a.name.to_ascii_lowercase() == lower))
        .or_else(|| apps.iter().find(|a| a.name.to_ascii_lowercase().starts_with(query)))
        .or_else(|| apps.iter().find(|a| a.name.to_ascii_lowercase().contains(query)))
        .or_else(|| {
            apps.iter()
                .find(|a| a.name.to_ascii_lowercase().contains(&lower))
        });

    if let Some(matched) = found {
        if let Some(app_id) = matched.target.strip_prefix("appsfolder:") {
            open_appsfolder_id(app, app_id)?;
        } else {
            app.opener()
                .open_path(&matched.target, None::<&str>)
                .map_err(|e| e.to_string())?;
        }
        return Ok(matched.name.clone());
    }

    Err(format!("Aplikasi \"{trimmed}\" tidak ditemukan di Windows"))
}

fn resolve_and_open_target(app: &AppHandle, raw: &str) -> Result<String, String> {
    resolve_and_open_target_with_catalog(app, raw, None)
}

#[tauri::command]
async fn get_windows_system_pulse() -> WindowsSystemPulse {
    tauri::async_runtime::spawn_blocking(get_system_pulse_sync)
        .await
        .unwrap_or_default()
}

#[tauri::command]
async fn list_installed_apps() -> Vec<InstalledApp> {
    tauri::async_runtime::spawn_blocking(scan_start_menu_apps)
        .await
        .unwrap_or_default()
}

#[tauri::command]
fn launch_app_target(app: AppHandle, target: String) -> Result<String, String> {
    resolve_and_open_target(&app, &target)
}

#[tauri::command]
async fn launch_workspace_routine(
    app: AppHandle,
    targets: Vec<String>,
) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let catalog = scan_start_menu_apps();
        let mut launched = Vec::new();
        for target in targets.into_iter().take(8) {
            if let Ok(name) = resolve_and_open_target_with_catalog(&app, &target, Some(&catalog)) {
                launched.push(name);
                std::thread::sleep(std::time::Duration::from_millis(350));
            }
        }
        launched
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
fn get_windows_autostart() -> bool {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let out = std::process::Command::new("reg.exe")
            .args([
                "query",
                r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                "/v",
                "Gestry",
            ])
            .creation_flags(0x08000000)
            .output();
        return out.map(|o| o.status.success()).unwrap_or(false);
    }
    #[cfg(not(windows))]
    {
        false
    }
}

#[tauri::command]
fn set_windows_autostart(enabled: bool) -> Result<bool, String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let quoted = format!("\"{}\"", exe.to_string_lossy());
            let out = std::process::Command::new("reg.exe")
                .args([
                    "add",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    "Gestry",
                    "/t",
                    "REG_SZ",
                    "/d",
                    &quoted,
                    "/f",
                ])
                .creation_flags(0x08000000)
                .output()
                .map_err(|e| e.to_string())?;
            if !out.status.success() {
                return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
            }
            return Ok(true);
        } else {
            let _ = std::process::Command::new("reg.exe")
                .args([
                    "delete",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    "Gestry",
                    "/f",
                ])
                .creation_flags(0x08000000)
                .output();
            return Ok(false);
        }
    }
    #[cfg(not(windows))]
    {
        Ok(false)
    }
}

#[tauri::command]
fn get_keep_awake() -> bool {
    get_keep_awake_sync()
}

#[tauri::command]
fn set_keep_awake(enabled: bool) -> bool {
    set_keep_awake_sync(enabled)
}

#[tauri::command]
async fn pick_screen_color(app: AppHandle) -> Result<Option<String>, String> {
    let app_for_hover = app.clone();
    let res = tauri::async_runtime::spawn_blocking(move || {
        pick_screen_color_sync(|hex| {
            let _ = app_for_hover.emit("gestry://color-hover", Some(hex.to_string()));
        })
    })
    .await
    .map_err(|e| e.to_string())?;
    let _ = app.emit("gestry://color-hover", Option::<String>::None);
    res
}

#[tauri::command]
async fn get_clipboard_update(last_seq: u32) -> Option<ClipboardUpdate> {
    tauri::async_runtime::spawn_blocking(move || read_clipboard_if_changed_sync(last_seq))
        .await
        .ok()
        .flatten()
}

#[tauri::command]
async fn write_clipboard_text(text: String) -> Result<u32, String> {
    tauri::async_runtime::spawn_blocking(move || write_clipboard_text_sync(&text))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn capture_screenshot_to_shelf(
    app: AppHandle,
    monitor_index: Option<usize>,
) -> Result<DroppedFileInfo, String> {
    let was_visible = app
        .get_webview_window("island")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false);
    if was_visible {
        if let Some(island) = app.get_webview_window("island") {
            let _ = island.hide();
        }
    }

    let captures_dir = app
        .path()
        .app_local_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir())
        .join("captures");
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let out_path = captures_dir.join(format!("Gestry_Capture_{ts}.png"));
    let out_path_str = out_path.to_string_lossy().to_string();

    let capture_res = tauri::async_runtime::spawn_blocking(move || {
        if was_visible {
            std::thread::sleep(std::time::Duration::from_millis(160));
        }
        if let Some(parent) = out_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            let script = r#"
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class GestryDpi {
    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();
}
"@
[void][GestryDpi]::SetProcessDPIAware()
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screens = [System.Windows.Forms.Screen]::AllScreens
$idx = -1
if ($env:GESTRY_MON_IDX -match '^\d+$') { $idx = [int]$env:GESTRY_MON_IDX }
if ($idx -ge 0 -and $idx -lt $screens.Length) {
    $scr = $screens[$idx]
} else {
    $scr = [System.Windows.Forms.Screen]::PrimaryScreen
}
$b = $scr.Bounds
$bmp = New-Object System.Drawing.Bitmap($b.Width, $b.Height)
$g = [System.Drawing.Graphics]::FromImage($bmp)
try {
    $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
    $bmp.Save($env:GESTRY_SHOT_OUT, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
    $g.Dispose()
    $bmp.Dispose()
}
"#;
            let mut cmd = std::process::Command::new("powershell.exe");
            cmd.args([
                "-NoProfile",
                "-NonInteractive",
                "-STA",
                "-WindowStyle",
                "Hidden",
                "-Command",
                script,
            ])
            .env("GESTRY_SHOT_OUT", &out_path_str)
            .creation_flags(0x08000000);
            if let Some(idx) = monitor_index {
                cmd.env("GESTRY_MON_IDX", idx.to_string());
            }
            let out = cmd.output().map_err(|e| e.to_string())?;
            if !out.status.success() {
                let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
                return Err(if err.is_empty() {
                    "Gagal menangkap screenshot".to_string()
                } else {
                    err
                });
            }
            Ok(out_path_str)
        }
        #[cfg(not(windows))]
        {
            let _ = monitor_index;
            Err("Screenshot capture hanya didukung di Windows".to_string())
        }
    })
    .await
    .map_err(|e| e.to_string())?;

    if was_visible {
        if let Some(island) = app.get_webview_window("island") {
            let _ = island.show();
            let _ = island.set_always_on_top(true);
        }
    }

    let final_path = capture_res?;
    inspect_dropped_file(final_path)
}

fn run_region_capture_powershell(
    out_path: &Path,
    monitor_index: Option<usize>,
) -> Result<bool, String> {
    if let Some(parent) = out_path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let out_path_str = out_path.to_string_lossy().to_string();
        let script = r#"
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class GestryDpi {
    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();
}
"@
[void][GestryDpi]::SetProcessDPIAware()
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screens = [System.Windows.Forms.Screen]::AllScreens
$idx = -1
if ($env:GESTRY_MON_IDX -match '^\d+$') { $idx = [int]$env:GESTRY_MON_IDX }
if ($idx -ge 0 -and $idx -lt $screens.Length) {
    $scr = $screens[$idx]
} else {
    $scr = [System.Windows.Forms.Screen]::PrimaryScreen
}
$b = $scr.Bounds
$fullBmp = New-Object System.Drawing.Bitmap($b.Width, $b.Height)
$gCap = [System.Drawing.Graphics]::FromImage($fullBmp)
$gCap.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
$gCap.Dispose()

$form = New-Object System.Windows.Forms.Form
$form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
$form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
$form.Bounds = $b
$form.TopMost = $true
$form.ShowInTaskbar = $false
$form.Cursor = [System.Windows.Forms.Cursors]::Cross
$prop = $form.GetType().GetProperty("DoubleBuffered", [System.Reflection.BindingFlags]"Instance,NonPublic")
if ($prop) { $prop.SetValue($form, $true, $null) }

$state = @{
    dragging = $false
    start = [System.Drawing.Point]::Empty
    cur = [System.Drawing.Point]::Empty
    rect = [System.Drawing.Rectangle]::Empty
    accepted = $false
}

$shadeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(128, 0, 0, 0))
$pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 212, 255, 0), 2)
$badgeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(230, 11, 11, 10))
$badgeTextBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 212, 255, 0))
$hintFont = New-Object System.Drawing.Font("Consolas", 10, [System.Drawing.FontStyle]::Bold)

$form.Add_Paint({
    param($s, $e)
    $gr = $e.Graphics
    $gr.DrawImage($fullBmp, 0, 0, $b.Width, $b.Height)
    $gr.FillRectangle($shadeBrush, 0, 0, $b.Width, $b.Height)
    if ($state.rect.Width -gt 0 -and $state.rect.Height -gt 0) {
        $gr.DrawImage($fullBmp, $state.rect, $state.rect, [System.Drawing.GraphicsUnit]::Pixel)
        $gr.DrawRectangle($pen, $state.rect)
        $dimText = "$($state.rect.Width) x $($state.rect.Height)"
        $ty = if ($state.rect.Y -gt 28) { $state.rect.Y - 24 } else { $state.rect.Y + 6 }
        $gr.FillRectangle($badgeBrush, $state.rect.X, $ty, 96, 20)
        $gr.DrawString($dimText, $hintFont, $badgeTextBrush, ($state.rect.X + 4), ($ty + 2))
    } else {
        $gr.FillRectangle($badgeBrush, 16, 16, 360, 26)
        $gr.DrawString("Tarik untuk pilih area  |  Esc / Klik Kanan batal", $hintFont, $badgeTextBrush, 24, 21)
    }
})

$form.Add_MouseDown({
    param($s, $e)
    if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Right) {
        $state.accepted = $false
        $form.Close()
        return
    }
    if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) {
        $state.dragging = $true
        $state.start = $e.Location
        $state.cur = $e.Location
        $state.rect = [System.Drawing.Rectangle]::Empty
        $form.Invalidate()
    }
})

$form.Add_MouseMove({
    param($s, $e)
    if (-not $state.dragging) { return }
    $state.cur = $e.Location
    $rx = [Math]::Min($state.start.X, $state.cur.X)
    $ry = [Math]::Min($state.start.Y, $state.cur.Y)
    $rw = [Math]::Abs($state.cur.X - $state.start.X)
    $rh = [Math]::Abs($state.cur.Y - $state.start.Y)
    $state.rect = New-Object System.Drawing.Rectangle($rx, $ry, $rw, $rh)
    $form.Invalidate()
})

$form.Add_MouseUp({
    param($s, $e)
    if (-not $state.dragging) { return }
    $state.dragging = $false
    if ($state.rect.Width -ge 8 -and $state.rect.Height -ge 8) {
        $state.accepted = $true
    }
    $form.Close()
})

$form.Add_KeyDown({
    param($s, $e)
    if ($e.KeyCode -eq [System.Windows.Forms.Keys]::Escape) {
        $state.accepted = $false
        $form.Close()
    }
})

$form.Add_Shown({ $form.Activate() })

$exitCode = 2
try {
    [void]$form.ShowDialog()
    if ($state.accepted -and $state.rect.Width -ge 8 -and $state.rect.Height -ge 8) {
        $crop = New-Object System.Drawing.Bitmap($state.rect.Width, $state.rect.Height)
        $gCrop = [System.Drawing.Graphics]::FromImage($crop)
        try {
            $dst = New-Object System.Drawing.Rectangle(0, 0, $state.rect.Width, $state.rect.Height)
            $gCrop.DrawImage($fullBmp, $dst, $state.rect, [System.Drawing.GraphicsUnit]::Pixel)
            $crop.Save($env:GESTRY_SHOT_OUT, [System.Drawing.Imaging.ImageFormat]::Png)
            $exitCode = 0
        } finally {
            $gCrop.Dispose()
            $crop.Dispose()
        }
    }
} finally {
    $shadeBrush.Dispose()
    $pen.Dispose()
    $badgeBrush.Dispose()
    $badgeTextBrush.Dispose()
    $hintFont.Dispose()
    $form.Dispose()
    $fullBmp.Dispose()
}
exit $exitCode
"#;
        let mut cmd = std::process::Command::new("powershell.exe");
        cmd.args([
            "-NoProfile",
            "-NonInteractive",
            "-STA",
            "-WindowStyle",
            "Hidden",
            "-Command",
            script,
        ])
        .env("GESTRY_SHOT_OUT", &out_path_str)
        .creation_flags(0x08000000);
        if let Some(idx) = monitor_index {
            cmd.env("GESTRY_MON_IDX", idx.to_string());
        }
        let out = cmd.output().map_err(|e| e.to_string())?;
        if out.status.code() == Some(0) && out_path.exists() {
            return Ok(true);
        }
        if out.status.code() == Some(2) {
            return Ok(false);
        }
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        if !err.is_empty() {
            return Err(err);
        }
        Ok(false)
    }
    #[cfg(not(windows))]
    {
        let _ = monitor_index;
        Err("Region capture hanya didukung di Windows".to_string())
    }
}

#[tauri::command]
async fn capture_region_to_shelf(
    app: AppHandle,
    monitor_index: Option<usize>,
) -> Result<Option<DroppedFileInfo>, String> {
    let was_visible = app
        .get_webview_window("island")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false);
    if was_visible {
        if let Some(island) = app.get_webview_window("island") {
            let _ = island.hide();
        }
    }

    let captures_dir = app
        .path()
        .app_local_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir())
        .join("captures");
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let out_path = captures_dir.join(format!("Gestry_Crop_{ts}.png"));
    let out_path_for_task = out_path.clone();

    let res = tauri::async_runtime::spawn_blocking(move || {
        if was_visible {
            std::thread::sleep(std::time::Duration::from_millis(160));
        }
        let ok = run_region_capture_powershell(&out_path_for_task, monitor_index)?;
        Ok::<Option<String>, String>(if ok {
            Some(out_path_for_task.to_string_lossy().to_string())
        } else {
            None
        })
    })
    .await
    .map_err(|e| e.to_string())?;

    if was_visible {
        if let Some(island) = app.get_webview_window("island") {
            let _ = island.show();
            let _ = island.set_always_on_top(true);
        }
    }

    match res? {
        Some(path) => inspect_dropped_file(path).map(Some),
        None => Ok(None),
    }
}

#[tauri::command]
async fn ocr_screen_region(
    app: AppHandle,
    monitor_index: Option<usize>,
) -> Result<Option<String>, String> {
    let was_visible = app
        .get_webview_window("island")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false);
    if was_visible {
        if let Some(island) = app.get_webview_window("island") {
            let _ = island.hide();
        }
    }

    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let tmp_path = std::env::temp_dir().join(format!("gestry_ocr_{ts}.png"));
    let tmp_path_for_task = tmp_path.clone();

    let res = tauri::async_runtime::spawn_blocking(move || {
        if was_visible {
            std::thread::sleep(std::time::Duration::from_millis(160));
        }
        let ok = run_region_capture_powershell(&tmp_path_for_task, monitor_index)?;
        if !ok {
            return Ok::<Option<String>, String>(None);
        }
        let tmp_str = tmp_path_for_task.to_string_lossy().to_string();
        let ocr_res = recognize_image_ocr_sync(&tmp_str);
        let _ = std::fs::remove_file(&tmp_path_for_task);
        ocr_res.map(Some)
    })
    .await
    .map_err(|e| e.to_string())?;

    if was_visible {
        if let Some(island) = app.get_webview_window("island") {
            let _ = island.show();
            let _ = island.set_always_on_top(true);
        }
    }

    res
}

#[tauri::command]
fn set_global_shortcuts(shortcuts: GlobalShortcutsSpec) -> Result<(), String> {
    update_global_hotkeys_sync(shortcuts);
    Ok(())
}

#[tauri::command]
fn toggle_island(app: AppHandle) -> Result<bool, String> {
    if let Some(island) = app.get_webview_window("island") {
        let visible = island.is_visible().unwrap_or(true);
        if visible {
            let _ = island.hide();
            let _ = app.emit("gestry://island-visibility", false);
            return Ok(false);
        }
        let layout = app
            .try_state::<IslandLayoutState>()
            .and_then(|s| s.0.lock().ok().map(|g| g.clone()))
            .unwrap_or_else(|| IslandLayout {
                mode: "collapsed".to_string(),
                position: "top_center".to_string(),
                monitor_index: None,
            });
        position_island(&island, &layout.mode, &layout.position, layout.monitor_index);
        let _ = island.show();
        let _ = island.set_always_on_top(true);
        let _ = app.emit("gestry://island-visibility", true);
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
fn set_island_visible(app: AppHandle, visible: bool) -> Result<bool, String> {
    if let Some(island) = app.get_webview_window("island") {
        if !visible {
            if island.is_visible().unwrap_or(false) {
                let _ = island.hide();
                let _ = app.emit("gestry://island-visibility", false);
            }
            return Ok(false);
        }
        let layout = app
            .try_state::<IslandLayoutState>()
            .and_then(|s| s.0.lock().ok().map(|g| g.clone()))
            .unwrap_or_else(|| IslandLayout {
                mode: "collapsed".to_string(),
                position: "top_center".to_string(),
                monitor_index: None,
            });
        position_island(&island, &layout.mode, &layout.position, layout.monitor_index);
        let _ = island.show();
        let _ = island.set_always_on_top(true);
        let _ = app.emit("gestry://island-visibility", true);
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
async fn list_audio_sessions() -> Vec<AudioAppSession> {
    tauri::async_runtime::spawn_blocking(list_audio_sessions_sync)
        .await
        .unwrap_or_default()
}

#[tauri::command]
async fn set_audio_session_volume(app_id: String, percent: u8) -> Result<u8, String> {
    tauri::async_runtime::spawn_blocking(move || set_audio_session_volume_sync(&app_id, percent))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn set_audio_session_mute(app_id: String, muted: bool) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || set_audio_session_mute_sync(&app_id, muted))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn toggle_pin_active_window() -> Result<PinnedWindowResult, String> {
    tauri::async_runtime::spawn_blocking(toggle_pin_active_window_sync)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn unpin_all_windows() -> Result<usize, String> {
    tauri::async_runtime::spawn_blocking(unpin_all_windows_sync)
        .await
        .map_err(|e| e.to_string())?
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            let _ = show_dashboard(app.clone());
        }))
        .plugin(tauri_plugin_opener::init())
        .manage(IslandLayoutState(Mutex::new(IslandLayout {
            mode: "collapsed".to_string(),
            position: "top_center".to_string(),
            monitor_index: None,
        })))
        .setup(|app| {
            if let Some(island) = app.get_webview_window("island") {
                position_island(&island, "collapsed", "top_center", None);
                let _ = island.set_always_on_top(true);
            }

            let hotkey_app = app.handle().clone();
            start_global_hotkey_listener(move |action| match action {
                "toggle_island" => {
                    let _ = toggle_island(hotkey_app.clone());
                }
                "capture_region" | "ocr_region" | "pin_window" => {
                    let _ = hotkey_app.emit("gestry://global-shortcut", action);
                }
                "quick_ai" => {
                    if let Some(island) = hotkey_app.get_webview_window("island") {
                        let layout = hotkey_app
                            .try_state::<IslandLayoutState>()
                            .and_then(|s| s.0.lock().ok().map(|g| g.clone()))
                            .unwrap_or_else(|| IslandLayout {
                                mode: "expanded".to_string(),
                                position: "top_center".to_string(),
                                monitor_index: None,
                            });
                        position_island(&island, "expanded", &layout.position, layout.monitor_index);
                        let _ = island.show();
                        let _ = island.set_always_on_top(true);
                        let _ = island.set_focus();
                        let _ = hotkey_app.emit("gestry://island-visibility", true);
                    }
                    let _ = hotkey_app.emit("gestry://global-shortcut", "quick_ai");
                }
                _ => {}
            });

            let show_item =
                MenuItem::with_id(app, "show_dashboard", "Buka Dashboard Gestry", true, None::<&str>)?;
            let toggle_island_item = MenuItem::with_id(
                app,
                "toggle_island",
                "Tampilkan / Sembunyikan Island",
                true,
                None::<&str>,
            )?;
            let separator = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(app, "quit_gestry", "Keluar Gestry", true, None::<&str>)?;

            let tray_menu =
                Menu::with_items(app, &[&show_item, &toggle_island_item, &separator, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::with_id("gestry-tray")
                .menu(&tray_menu)
                .tooltip("Gestry - Daily Companion")
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show_dashboard" => {
                        let _ = show_dashboard(app.clone());
                    }
                    "toggle_island" => {
                        let _ = toggle_island(app.clone());
                    }
                    "quit_gestry" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(main_win) = app.get_webview_window("main") {
                            if main_win.is_visible().unwrap_or(false) {
                                let _ = main_win.hide();
                                let _ = app.emit("gestry://dashboard-visibility", false);
                            } else {
                                let _ = show_dashboard(app.clone());
                            }
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }

            tray_builder.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = window.hide();
                    let _ = window.app_handle().emit("gestry://dashboard-visibility", false);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_windows_media_session,
            get_windows_system_pulse,
            list_installed_apps,
            launch_app_target,
            launch_workspace_routine,
            control_windows_media,
            get_windows_volume,
            set_windows_volume,
            toggle_windows_mute,
            list_audio_sessions,
            set_audio_session_volume,
            set_audio_session_mute,
            toggle_pin_active_window,
            unpin_all_windows,
            scroll_windows_os,
            open_external_target,
            inspect_dropped_file,
            open_local_file,
            reveal_local_file,
            copy_file_to_clipboard,
            configure_island_window,
            resize_island,
            show_dashboard,
            hide_dashboard,
            toggle_island,
            set_island_visible,
            set_global_shortcuts,
            get_windows_autostart,
            set_windows_autostart,
            get_keep_awake,
            set_keep_awake,
            pick_screen_color,
            list_monitors,
            get_island_visible,
            get_dashboard_visible,
            get_clipboard_update,
            write_clipboard_text,
            capture_screenshot_to_shelf,
            capture_region_to_shelf,
            ocr_screen_region,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Gestry Tauri application");
}
