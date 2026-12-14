use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GlobalShortcutsSpec {
    pub toggle_island: String,
    pub capture_region: String,
    pub ocr_region: String,
    pub quick_ai: String,
    #[serde(default = "default_pin_window_shortcut")]
    pub pin_window: String,
}

fn default_pin_window_shortcut() -> String {
    "Alt+Shift+T".to_string()
}

impl Default for GlobalShortcutsSpec {
    fn default() -> Self {
        Self {
            toggle_island: "Alt+G".to_string(),
            capture_region: "Alt+Shift+S".to_string(),
            ocr_region: "Alt+Shift+O".to_string(),
            quick_ai: "Alt+Shift+Q".to_string(),
            pin_window: default_pin_window_shortcut(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct WindowsMediaInfo {
    pub active: bool,
    pub source_app: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub is_playing: bool,
    pub position_sec: u64,
    pub duration_sec: u64,
    pub thumbnail_data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct WindowsSystemPulse {
    pub active_window_title: String,
    pub audio_device_name: String,
    pub audio_is_wireless: bool,
    pub wifi_connected: bool,
    pub wifi_ssid: String,
    pub battery_percent: Option<u8>,
    pub is_charging: bool,
    pub volume_percent: Option<u8>,
    pub audio_muted: bool,
    pub ram_used_percent: Option<u8>,
    pub ram_used_gb: Option<f32>,
    pub ram_total_gb: Option<f32>,
    pub cpu_percent: Option<u8>,
    pub net_down_kbps: Option<u32>,
    pub net_up_kbps: Option<u32>,
    pub is_fullscreen_active: bool,
    pub pinned_window_title: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioAppSession {
    pub id: String,
    pub name: String,
    pub pid: u32,
    pub volume: u8,
    pub muted: bool,
    pub active: bool,
}

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct PinnedWindowResult {
    pub title: String,
    pub pinned: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipboardUpdate {
    pub seq: u32,
    pub text: String,
}

#[cfg(windows)]
mod platform_impl {
    use super::{
        AudioAppSession, ClipboardUpdate, GlobalShortcutsSpec, PinnedWindowResult, WindowsMediaInfo,
        WindowsSystemPulse,
    };
    use std::collections::HashMap;
    use std::sync::{
        atomic::{AtomicBool, AtomicU32, Ordering},
        Mutex, OnceLock,
    };
    use windows::{
        core::{Interface, HSTRING, PWSTR},
        Graphics::Imaging::BitmapDecoder,
        Media::{
            Control::{
                GlobalSystemMediaTransportControlsSession,
                GlobalSystemMediaTransportControlsSessionManager,
                GlobalSystemMediaTransportControlsSessionMediaProperties,
                GlobalSystemMediaTransportControlsSessionPlaybackStatus,
            },
            Ocr::OcrEngine,
        },
        Networking::Connectivity::{NetworkConnectivityLevel, NetworkInformation},
        Storage::{FileAccessMode, StorageFile, Streams::DataReader},
        Win32::{
            Devices::FunctionDiscovery::PKEY_Device_FriendlyName,
            Foundation::{
                CloseHandle, BOOL, FILETIME, HANDLE, HGLOBAL, HWND, LPARAM, POINT, RECT, WPARAM,
            },
            Graphics::Gdi::{
                GetDC, GetMonitorInfoW, GetPixel, MonitorFromWindow, ReleaseDC, MONITORINFO,
                MONITOR_DEFAULTTONEAREST,
            },
            Media::Audio::{
                eConsole, eRender, AudioSessionStateActive, AudioSessionStateExpired,
                Endpoints::IAudioEndpointVolume, IAudioSessionControl2, IAudioSessionManager2,
                IMMDeviceEnumerator, ISimpleAudioVolume, MMDeviceEnumerator,
            },
            NetworkManagement::{
                IpHelper::{FreeMibTable, GetIfTable2, MIB_IF_TABLE2},
                Ndis::IfOperStatusUp,
            },
            System::{
                Com::{
                    CoCreateInstance, CoInitializeEx, CoTaskMemFree, CLSCTX_ALL,
                    COINIT_MULTITHREADED, STGM_READ,
                },
                DataExchange::{
                    CloseClipboard, EmptyClipboard, GetClipboardData, GetClipboardSequenceNumber,
                    IsClipboardFormatAvailable, OpenClipboard, SetClipboardData,
                },
                Memory::{GlobalAlloc, GlobalLock, GlobalUnlock, GMEM_MOVEABLE},
                Power::{
                    GetSystemPowerStatus, SetThreadExecutionState, ES_CONTINUOUS,
                    ES_DISPLAY_REQUIRED, ES_SYSTEM_REQUIRED, SYSTEM_POWER_STATUS,
                },
                SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX},
                Threading::{
                    GetCurrentProcessId, GetCurrentThreadId, GetSystemTimes, OpenProcess,
                    QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
                    PROCESS_QUERY_LIMITED_INFORMATION,
                },
            },
            UI::{
                Input::KeyboardAndMouse::{
                    GetAsyncKeyState, RegisterHotKey, SendInput, UnregisterHotKey,
                    HOT_KEY_MODIFIERS, INPUT, INPUT_0, INPUT_MOUSE, MOD_ALT, MOD_CONTROL,
                    MOD_NOREPEAT, MOD_SHIFT, MOUSEEVENTF_WHEEL, MOUSEINPUT,
                },
                WindowsAndMessaging::{
                    GetClassNameW, GetCursorPos, GetForegroundWindow, GetMessageW, GetWindowLongW,
                    GetWindowRect, GetWindowTextW, GetWindowThreadProcessId, IsWindow,
                    PostThreadMessageW, SetWindowPos, GWL_EXSTYLE, HWND_NOTOPMOST, HWND_TOPMOST,
                    MSG, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, WM_APP, WM_HOTKEY, WS_EX_TOPMOST,
                },
            },
        },
    };

    static THUMB_CACHE: OnceLock<Mutex<(String, Option<String>)>> = OnceLock::new();
    static LAST_EXTERNAL_WINDOW: OnceLock<Mutex<(isize, String)>> = OnceLock::new();
    static PINNED_WINDOWS: OnceLock<Mutex<Vec<(isize, String)>>> = OnceLock::new();
    #[derive(Default)]
    struct SlowMetadataCache {
        tick: u32,
        audio_device_name: String,
        audio_is_wireless: bool,
        wifi_connected: bool,
        wifi_ssid: String,
    }
    static SLOW_METADATA_CACHE: OnceLock<Mutex<SlowMetadataCache>> = OnceLock::new();
    static PREV_CPU_TIMES: OnceLock<Mutex<(u64, u64, u64)>> = OnceLock::new();
    static PREV_NET_BYTES: OnceLock<Mutex<(std::time::Instant, u64, u64)>> = OnceLock::new();
    static KEEP_AWAKE_ACTIVE: AtomicBool = AtomicBool::new(false);
    static KEEP_AWAKE_THREAD: OnceLock<()> = OnceLock::new();
    static HOTKEY_CONFIG: OnceLock<Mutex<GlobalShortcutsSpec>> = OnceLock::new();
    static HOTKEY_THREAD_ID: AtomicU32 = AtomicU32::new(0);
    const HOTKEY_RELOAD_MSG: u32 = WM_APP + 7;

    fn sample_network_speed_kbps() -> (Option<u32>, Option<u32>) {
        let mut table_ptr: *mut MIB_IF_TABLE2 = std::ptr::null_mut();
        let err = unsafe { GetIfTable2(&mut table_ptr) };
        if err.0 != 0 || table_ptr.is_null() {
            return (None, None);
        }

        let (in_bytes, out_bytes) = {
            let count = unsafe { (*table_ptr).NumEntries as usize };
            let rows = unsafe { std::slice::from_raw_parts((*table_ptr).Table.as_ptr(), count) };

            let mut hw_in = 0u64;
            let mut hw_out = 0u64;
            let mut any_in = 0u64;
            let mut any_out = 0u64;

            for row in rows {
                if row.OperStatus != IfOperStatusUp {
                    continue;
                }
                let is_hw = (row.InterfaceAndOperStatusFlags._bitfield & 1) != 0;
                if (row.Type == 6 || row.Type == 71) && is_hw && row.PhysicalAddressLength > 0 {
                    hw_in = hw_in.saturating_add(row.InOctets);
                    hw_out = hw_out.saturating_add(row.OutOctets);
                } else if row.Type != 24 && row.Type != 131 && row.PhysicalAddressLength > 0 {
                    any_in = any_in.saturating_add(row.InOctets);
                    any_out = any_out.saturating_add(row.OutOctets);
                }
            }

            if hw_in > 0 || hw_out > 0 {
                (hw_in, hw_out)
            } else {
                (any_in, any_out)
            }
        };

        unsafe {
            FreeMibTable(table_ptr as *const std::ffi::c_void);
        }

        let now = std::time::Instant::now();
        let lock = PREV_NET_BYTES.get_or_init(|| Mutex::new((now, in_bytes, out_bytes)));
        if let Ok(mut guard) = lock.lock() {
            let (prev_time, prev_in, prev_out) = *guard;
            *guard = (now, in_bytes, out_bytes);
            let elapsed = now.duration_since(prev_time).as_secs_f64();
            if elapsed >= 0.25 && in_bytes >= prev_in && out_bytes >= prev_out {
                let down_kbps = (((in_bytes - prev_in) as f64 / elapsed) / 1024.0)
                    .round()
                    .max(0.0) as u32;
                let up_kbps = (((out_bytes - prev_out) as f64 / elapsed) / 1024.0)
                    .round()
                    .max(0.0) as u32;
                return (Some(down_kbps), Some(up_kbps));
            }
        }
        (None, None)
    }

    fn filetime_to_u64(ft: FILETIME) -> u64 {
        ((ft.dwHighDateTime as u64) << 32) | (ft.dwLowDateTime as u64)
    }

    fn encode_base64_bytes(input: &[u8]) -> String {
        const TABLE: &[u8; 64] =
            b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        let mut out = String::with_capacity(((input.len() + 2) / 3) * 4);
        for chunk in input.chunks(3) {
            let b0 = chunk[0] as u32;
            let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
            let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
            let n = (b0 << 16) | (b1 << 8) | b2;
            out.push(TABLE[((n >> 18) & 63) as usize] as char);
            out.push(TABLE[((n >> 12) & 63) as usize] as char);
            out.push(if chunk.len() > 1 {
                TABLE[((n >> 6) & 63) as usize] as char
            } else {
                '='
            });
            out.push(if chunk.len() > 2 {
                TABLE[(n & 63) as usize] as char
            } else {
                '='
            });
        }
        out
    }

    fn detect_image_mime(bytes: &[u8]) -> &'static str {
        if bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47]) {
            "image/png"
        } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
            "image/webp"
        } else if bytes.starts_with(b"GIF8") {
            "image/gif"
        } else {
            "image/jpeg"
        }
    }

    fn read_thumbnail_data_url(
        props: &GlobalSystemMediaTransportControlsSessionMediaProperties,
    ) -> Option<String> {
        let thumb_ref = props.Thumbnail().ok()?;
        let stream = thumb_ref.OpenReadAsync().ok()?.get().ok()?;
        let size = stream.Size().ok()?;
        if size == 0 || size > 1_500_000 {
            return None;
        }
        let len = size as u32;
        let reader = DataReader::CreateDataReader(&stream).ok()?;
        let loaded = reader.LoadAsync(len).ok()?.get().ok()? as usize;
        if loaded == 0 {
            return None;
        }
        let mut buf = vec![0u8; loaded];
        reader.ReadBytes(&mut buf).ok()?;
        let mime = detect_image_mime(&buf);
        Some(format!("data:{mime};base64,{}", encode_base64_bytes(&buf)))
    }

    fn ensure_com() {
        let _ = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) };
    }

    fn pick_session(
        manager: &GlobalSystemMediaTransportControlsSessionManager,
    ) -> Option<GlobalSystemMediaTransportControlsSession> {
        if let Ok(sessions) = manager.GetSessions() {
            if let Ok(count) = sessions.Size() {
                for idx in 0..count {
                    if let Ok(session) = sessions.GetAt(idx) {
                        if let Ok(app_id) = session.SourceAppUserModelId() {
                            if app_id.to_string_lossy().to_lowercase().contains("spotify") {
                                return Some(session);
                            }
                        }
                    }
                }
            }
        }
        manager.GetCurrentSession().ok()
    }

    pub fn get_media_session_sync() -> WindowsMediaInfo {
        ensure_com();

        let Ok(op) = GlobalSystemMediaTransportControlsSessionManager::RequestAsync() else {
            return WindowsMediaInfo::default();
        };
        let Ok(manager) = op.get() else {
            return WindowsMediaInfo::default();
        };
        let Some(session) = pick_session(&manager) else {
            return WindowsMediaInfo::default();
        };

        let source_app = session
            .SourceAppUserModelId()
            .map(|s| s.to_string_lossy())
            .unwrap_or_default();

        let (title, artist, album, thumbnail_data_url) = match session.TryGetMediaPropertiesAsync()
        {
            Ok(props_op) => match props_op.get() {
                Ok(props) => {
                    let title = props.Title().map(|s| s.to_string_lossy()).unwrap_or_default();
                    let artist = props.Artist().map(|s| s.to_string_lossy()).unwrap_or_default();
                    let album = props
                        .AlbumTitle()
                        .map(|s| s.to_string_lossy())
                        .unwrap_or_default();
                    let cache_key = format!("{source_app}|{title}|{artist}");
                    let thumb = if title.trim().is_empty() {
                        None
                    } else {
                        let cache = THUMB_CACHE.get_or_init(|| Mutex::new((String::new(), None)));
                        let cached = cache
                            .lock()
                            .ok()
                            .and_then(|g| if g.0 == cache_key { Some(g.1.clone()) } else { None });
                        match cached {
                            Some(hit) => hit,
                            None => {
                                let fresh = read_thumbnail_data_url(&props);
                                if let Ok(mut g) = cache.lock() {
                                    *g = (cache_key, fresh.clone());
                                }
                                fresh
                            }
                        }
                    };
                    (title, artist, album, thumb)
                }
                Err(_) => (String::new(), String::new(), String::new(), None),
            },
            Err(_) => (String::new(), String::new(), String::new(), None),
        };

        let is_playing = session
            .GetPlaybackInfo()
            .and_then(|info| info.PlaybackStatus())
            .map(|status| status == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing)
            .unwrap_or(false);

        let (position_sec, duration_sec) = match session.GetTimelineProperties() {
            Ok(tl) => {
                let pos = tl
                    .Position()
                    .map(|t| (t.Duration.max(0) as u64) / 10_000_000)
                    .unwrap_or(0);
                let dur = tl
                    .EndTime()
                    .map(|t| (t.Duration.max(0) as u64) / 10_000_000)
                    .unwrap_or(0);
                (pos, dur)
            }
            Err(_) => (0, 0),
        };

        WindowsMediaInfo {
            active: !title.trim().is_empty(),
            source_app,
            title,
            artist,
            album,
            is_playing,
            position_sec,
            duration_sec,
            thumbnail_data_url,
        }
    }

    pub fn control_media_sync(action: &str) -> Result<bool, String> {
        ensure_com();
        let manager = GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;

        let Some(session) = pick_session(&manager) else {
            return Ok(false);
        };

        let ok = match action {
            "toggle" => session
                .TryTogglePlayPauseAsync()
                .map_err(|e| e.to_string())?
                .get()
                .map_err(|e| e.to_string())?,
            "play" => session
                .TryPlayAsync()
                .map_err(|e| e.to_string())?
                .get()
                .map_err(|e| e.to_string())?,
            "pause" => session
                .TryPauseAsync()
                .map_err(|e| e.to_string())?
                .get()
                .map_err(|e| e.to_string())?,
            "next" => session
                .TrySkipNextAsync()
                .map_err(|e| e.to_string())?
                .get()
                .map_err(|e| e.to_string())?,
            "prev" => session
                .TrySkipPreviousAsync()
                .map_err(|e| e.to_string())?
                .get()
                .map_err(|e| e.to_string())?,
            other => return Err(format!("Unsupported media action: {other}")),
        };

        Ok(ok)
    }

    fn with_endpoint_volume<T, F>(f: F) -> Result<T, String>
    where
        F: FnOnce(&IAudioEndpointVolume) -> Result<T, String>,
    {
        ensure_com();
        unsafe {
            let enumerator: IMMDeviceEnumerator =
                CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
                    .map_err(|e| e.to_string())?;
            let device = enumerator
                .GetDefaultAudioEndpoint(eRender, eConsole)
                .map_err(|e| e.to_string())?;
            let endpoint: IAudioEndpointVolume = device
                .Activate(CLSCTX_ALL, None)
                .map_err(|e| e.to_string())?;
            f(&endpoint)
        }
    }

    pub fn get_system_volume_sync() -> Result<u8, String> {
        with_endpoint_volume(|endpoint| {
            let scalar = unsafe { endpoint.GetMasterVolumeLevelScalar() }
                .map_err(|e| e.to_string())?;
            Ok((scalar.clamp(0.0, 1.0) * 100.0).round() as u8)
        })
    }

    pub fn set_system_volume_sync(percent: u8) -> Result<u8, String> {
        let clamped = percent.min(100);
        with_endpoint_volume(|endpoint| {
            let scalar = (clamped as f32) / 100.0;
            unsafe { endpoint.SetMasterVolumeLevelScalar(scalar, std::ptr::null()) }
                .map_err(|e| e.to_string())?;
            Ok(clamped)
        })
    }

    pub fn toggle_system_mute_sync() -> Result<bool, String> {
        with_endpoint_volume(|endpoint| {
            let currently_muted = unsafe { endpoint.GetMute() }
                .map_err(|e| e.to_string())?
                .as_bool();
            let next = !currently_muted;
            unsafe { endpoint.SetMute(BOOL::from(next), std::ptr::null()) }
                .map_err(|e| e.to_string())?;
            Ok(next)
        })
    }

    pub fn scroll_os_sync(delta: i32) -> Result<(), String> {
        let input = INPUT {
            r#type: INPUT_MOUSE,
            Anonymous: INPUT_0 {
                mi: MOUSEINPUT {
                    dx: 0,
                    dy: 0,
                    mouseData: delta as u32,
                    dwFlags: MOUSEEVENTF_WHEEL,
                    time: 0,
                    dwExtraInfo: 0,
                },
            },
        };
        let sent = unsafe { SendInput(&[input], std::mem::size_of::<INPUT>() as i32) };
        if sent == 0 {
            return Err("SendInput wheel scroll returned 0".to_string());
        }
        Ok(())
    }

    fn detect_wireless_audio(name: &str) -> bool {
        let lower = name.to_ascii_lowercase();
        const KEYWORDS: &[&str] = &[
            "bluetooth",
            "buds",
            "pods",
            "tws",
            "headset",
            "headphone",
            "earbud",
            "hands-free",
            "stereo",
            "wireless",
            "jbl",
            "sony",
            "anker",
            "soundcore",
            "baseus",
            "xiaomi",
            "redmi",
            "realme",
            "samsung",
            "huawei",
            "bose",
            "sennheiser",
            "marshall",
            "moondrop",
            "edifier",
            "qcy",
            "haylou",
            "lenovo",
            "thinkplus",
            "airpods",
            "galaxy buds",
        ];
        KEYWORDS.iter().any(|kw| lower.contains(kw))
    }

    fn detect_fullscreen_app(hwnd: HWND) -> bool {
        if hwnd.0.is_null() {
            return false;
        }
        let mut pid = 0u32;
        unsafe {
            GetWindowThreadProcessId(hwnd, Some(&mut pid));
        }
        if pid != 0 && pid == unsafe { GetCurrentProcessId() } {
            return false;
        }

        let mut class_buf = [0u16; 128];
        let class_len = unsafe { GetClassNameW(hwnd, &mut class_buf) };
        if class_len > 0 {
            let class_name = String::from_utf16_lossy(&class_buf[..class_len as usize]);
            if matches!(
                class_name.as_str(),
                "Progman"
                    | "WorkerW"
                    | "Shell_TrayWnd"
                    | "Shell_SecondaryTrayWnd"
                    | "Windows.UI.Core.CoreWindow"
                    | "NotifyIconOverflowWindow"
                    | "TaskListThumbnailWnd"
                    | "MultitaskingViewFrame"
                    | "XamlExplorerHostIslandWindow"
            ) {
                return false;
            }
        }

        let mut win_rect = RECT::default();
        if unsafe { GetWindowRect(hwnd, &mut win_rect) }.is_err() {
            return false;
        }
        let monitor = unsafe { MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST) };
        if monitor.0.is_null() {
            return false;
        }
        let mut mi = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if !unsafe { GetMonitorInfoW(monitor, &mut mi) }.as_bool() {
            return false;
        }
        let mon_rect = mi.rcMonitor;
        let width = win_rect.right - win_rect.left;
        let height = win_rect.bottom - win_rect.top;
        width >= 640
            && height >= 480
            && win_rect.left <= mon_rect.left + 2
            && win_rect.top <= mon_rect.top + 2
            && win_rect.right >= mon_rect.right - 2
            && win_rect.bottom >= mon_rect.bottom - 2
    }

    pub fn get_system_pulse_sync() -> WindowsSystemPulse {
        ensure_com();
        let mut pulse = WindowsSystemPulse::default();

        // 1. Foreground Window Title (Smart Focus Watchdog, Fullscreen & Last External Window)
        let hwnd = unsafe { GetForegroundWindow() };
        if !hwnd.0.is_null() {
            let mut buf = [0u16; 256];
            let len = unsafe { GetWindowTextW(hwnd, &mut buf) };
            if len > 0 {
                pulse.active_window_title = String::from_utf16_lossy(&buf[..len as usize]);
            }
            pulse.is_fullscreen_active = detect_fullscreen_app(hwnd);
            if let Some(ext_title) = is_external_pinnable_window(hwnd) {
                let lock = LAST_EXTERNAL_WINDOW.get_or_init(|| Mutex::new((0, String::new())));
                if let Ok(mut guard) = lock.lock() {
                    *guard = (hwnd.0 as isize, ext_title);
                }
            }
        }

        let pinned_lock = PINNED_WINDOWS.get_or_init(|| Mutex::new(Vec::new()));
        if let Ok(mut guard) = pinned_lock.lock() {
            guard.retain(|(raw_hwnd, _)| {
                let target = HWND(*raw_hwnd as *mut _);
                unsafe { IsWindow(target) }.as_bool()
                    && (unsafe { GetWindowLongW(target, GWL_EXSTYLE) } as u32 & WS_EX_TOPMOST.0)
                        != 0
            });
            if let Some((_, title)) = guard.last() {
                pulse.pinned_window_title = title.clone();
            }
        }

        let cache_lock = SLOW_METADATA_CACHE.get_or_init(|| Mutex::new(SlowMetadataCache::default()));
        let (should_refresh_slow, cached_audio_name, cached_wireless, cached_wifi_conn, cached_ssid) =
            if let Ok(mut guard) = cache_lock.lock() {
                let refresh = guard.tick == 0 || guard.tick % 3 == 0;
                guard.tick = guard.tick.wrapping_add(1);
                (
                    refresh,
                    guard.audio_device_name.clone(),
                    guard.audio_is_wireless,
                    guard.wifi_connected,
                    guard.wifi_ssid.clone(),
                )
            } else {
                (true, String::new(), false, false, String::new())
            };

        // 2. Default Render Audio Device Friendly Name (cached every 3 ticks) + Master Volume
        unsafe {
            if let Ok(enumerator) = CoCreateInstance::<_, IMMDeviceEnumerator>(
                &MMDeviceEnumerator,
                None,
                CLSCTX_ALL,
            ) {
                if let Ok(device) = enumerator.GetDefaultAudioEndpoint(eRender, eConsole) {
                    if should_refresh_slow {
                        if let Ok(store) = device.OpenPropertyStore(STGM_READ) {
                            if let Ok(prop) = store.GetValue(&PKEY_Device_FriendlyName) {
                                let name = prop.to_string().trim().to_string();
                                if !name.is_empty() {
                                    pulse.audio_is_wireless = detect_wireless_audio(&name);
                                    pulse.audio_device_name = name;
                                }
                            }
                        }
                    } else {
                        pulse.audio_device_name = cached_audio_name;
                        pulse.audio_is_wireless = cached_wireless;
                    }
                    if let Ok(endpoint) = device.Activate::<IAudioEndpointVolume>(CLSCTX_ALL, None)
                    {
                        if let Ok(scalar) = endpoint.GetMasterVolumeLevelScalar() {
                            pulse.volume_percent =
                                Some((scalar.clamp(0.0, 1.0) * 100.0).round() as u8);
                        }
                        if let Ok(muted) = endpoint.GetMute() {
                            pulse.audio_muted = muted.as_bool();
                        }
                    }
                }
            }
        }

        // 3. Real Windows Network / Wi-Fi Status & SSID (cached every 3 ticks)
        if should_refresh_slow {
            if let Ok(profile) = NetworkInformation::GetInternetConnectionProfile() {
                if let Ok(level) = profile.GetNetworkConnectivityLevel() {
                    pulse.wifi_connected = matches!(
                        level,
                        NetworkConnectivityLevel::InternetAccess
                            | NetworkConnectivityLevel::LocalAccess
                    );
                }
                if profile.IsWlanConnectionProfile().unwrap_or(false) {
                    if let Ok(details) = profile.WlanConnectionProfileDetails() {
                        if let Ok(ssid) = details.GetConnectedSsid() {
                            pulse.wifi_ssid = ssid.to_string_lossy();
                        }
                    }
                }
            }
            if let Ok(mut guard) = cache_lock.lock() {
                guard.audio_device_name = pulse.audio_device_name.clone();
                guard.audio_is_wireless = pulse.audio_is_wireless;
                guard.wifi_connected = pulse.wifi_connected;
                guard.wifi_ssid = pulse.wifi_ssid.clone();
            }
        } else {
            pulse.wifi_connected = cached_wifi_conn;
            pulse.wifi_ssid = cached_ssid;
        }

        // 4. Laptop Battery & Charger Status
        let mut power = SYSTEM_POWER_STATUS::default();
        if unsafe { GetSystemPowerStatus(&mut power) }.is_ok() {
            if power.BatteryFlag != 128 && power.BatteryFlag != 255 && power.BatteryLifePercent <= 100
            {
                pulse.battery_percent = Some(power.BatteryLifePercent);
            }
            pulse.is_charging =
                power.ACLineStatus == 1 || (power.BatteryFlag != 255 && (power.BatteryFlag & 8) != 0);
        }

        // 5. System RAM Usage (GlobalMemoryStatusEx)
        let mut mem = MEMORYSTATUSEX {
            dwLength: std::mem::size_of::<MEMORYSTATUSEX>() as u32,
            ..Default::default()
        };
        if unsafe { GlobalMemoryStatusEx(&mut mem) }.is_ok() && mem.ullTotalPhys > 0 {
            let total_gb = (mem.ullTotalPhys as f64) / (1024.0 * 1024.0 * 1024.0);
            let used_bytes = mem.ullTotalPhys.saturating_sub(mem.ullAvailPhys);
            let used_gb = (used_bytes as f64) / (1024.0 * 1024.0 * 1024.0);
            let pct = ((used_bytes as f64 / mem.ullTotalPhys as f64) * 100.0)
                .round()
                .clamp(0.0, 100.0) as u8;
            pulse.ram_used_percent = Some(pct);
            pulse.ram_used_gb = Some(((used_gb * 10.0).round() / 10.0) as f32);
            pulse.ram_total_gb = Some(((total_gb * 10.0).round() / 10.0) as f32);
        }

        // 6. System CPU Usage (GetSystemTimes delta; kernel_time includes idle_time on Windows)
        let mut idle_ft = FILETIME::default();
        let mut kernel_ft = FILETIME::default();
        let mut user_ft = FILETIME::default();
        if unsafe {
            GetSystemTimes(
                Some(&mut idle_ft),
                Some(&mut kernel_ft),
                Some(&mut user_ft),
            )
        }
        .is_ok()
        {
            let idle = filetime_to_u64(idle_ft);
            let kernel = filetime_to_u64(kernel_ft);
            let user = filetime_to_u64(user_ft);
            let prev_lock = PREV_CPU_TIMES.get_or_init(|| Mutex::new((idle, kernel, user)));
            if let Ok(mut guard) = prev_lock.lock() {
                let (prev_idle, prev_kernel, prev_user) = *guard;
                *guard = (idle, kernel, user);
                let d_idle = idle.saturating_sub(prev_idle);
                let d_kernel = kernel.saturating_sub(prev_kernel);
                let d_user = user.saturating_sub(prev_user);
                let d_total = d_kernel.saturating_add(d_user);
                if d_total > 0 {
                    let busy = d_total.saturating_sub(d_idle);
                    let cpu_pct = ((busy as f64 / d_total as f64) * 100.0)
                        .round()
                        .clamp(0.0, 100.0) as u8;
                    pulse.cpu_percent = Some(cpu_pct);
                }
            }
        }

        // 7. Live Network Throughput (KB/s via GetIfTable2)
        let (down_kbps, up_kbps) = sample_network_speed_kbps();
        pulse.net_down_kbps = down_kbps;
        pulse.net_up_kbps = up_kbps;

        pulse
    }

    fn parse_shortcut_combo(raw: &str) -> Option<(HOT_KEY_MODIFIERS, u32)> {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return None;
        }
        let mut mods = HOT_KEY_MODIFIERS(0);
        let mut has_mod = false;
        let mut vk: Option<u32> = None;

        for part in trimmed.split('+').map(|s| s.trim()).filter(|s| !s.is_empty()) {
            let lower = part.to_ascii_lowercase();
            match lower.as_str() {
                "alt" => {
                    mods |= MOD_ALT;
                    has_mod = true;
                }
                "ctrl" | "control" => {
                    mods |= MOD_CONTROL;
                    has_mod = true;
                }
                "shift" => {
                    mods |= MOD_SHIFT;
                    has_mod = true;
                }
                "space" => vk = Some(0x20),
                "tab" => vk = Some(0x09),
                "enter" | "return" => vk = Some(0x0D),
                "backquote" | "`" => vk = Some(0xC0),
                "slash" | "/" => vk = Some(0xBF),
                _ => {
                    if let Some(rest) = lower.strip_prefix('f') {
                        if let Ok(num) = rest.parse::<u32>() {
                            if (1..=12).contains(&num) {
                                vk = Some(0x70 + num - 1);
                                continue;
                            }
                        }
                    }
                    let chars: Vec<char> = part.chars().collect();
                    if chars.len() == 1 {
                        let ch = chars[0].to_ascii_uppercase();
                        if ch.is_ascii_alphanumeric() {
                            vk = Some(ch as u32);
                        }
                    }
                }
            }
        }

        if !has_mod {
            return None;
        }
        vk.map(|code| (mods | MOD_NOREPEAT, code))
    }

    fn apply_hotkeys(spec: &GlobalShortcutsSpec) {
        let specs: [(i32, &str); 5] = [
            (1, &spec.toggle_island),
            (2, &spec.capture_region),
            (3, &spec.ocr_region),
            (4, &spec.quick_ai),
            (5, &spec.pin_window),
        ];
        for (id, combo) in specs {
            unsafe {
                let _ = UnregisterHotKey(HWND::default(), id);
            }
            if let Some((mods, vk)) = parse_shortcut_combo(combo) {
                unsafe {
                    let _ = RegisterHotKey(HWND::default(), id, mods, vk);
                }
            }
        }
    }

    pub fn update_global_hotkeys_sync(spec: GlobalShortcutsSpec) {
        let cell = HOTKEY_CONFIG.get_or_init(|| Mutex::new(GlobalShortcutsSpec::default()));
        if let Ok(mut guard) = cell.lock() {
            *guard = spec;
        }
        let tid = HOTKEY_THREAD_ID.load(Ordering::Relaxed);
        if tid != 0 {
            unsafe {
                let _ = PostThreadMessageW(tid, HOTKEY_RELOAD_MSG, WPARAM(0), LPARAM(0));
            }
        }
    }

    pub fn start_global_hotkey_listener<F: Fn(&'static str) + Send + 'static>(on_action: F) {
        std::thread::spawn(move || {
            let tid = unsafe { GetCurrentThreadId() };
            HOTKEY_THREAD_ID.store(tid, Ordering::Relaxed);

            let initial = HOTKEY_CONFIG
                .get_or_init(|| Mutex::new(GlobalShortcutsSpec::default()))
                .lock()
                .map(|g| g.clone())
                .unwrap_or_default();
            apply_hotkeys(&initial);

            let mut msg = MSG::default();
            while unsafe { GetMessageW(&mut msg, HWND::default(), 0, 0) }.as_bool() {
                if msg.message == HOTKEY_RELOAD_MSG {
                    if let Some(cell) = HOTKEY_CONFIG.get() {
                        if let Ok(guard) = cell.lock() {
                            apply_hotkeys(&guard);
                        }
                    }
                    continue;
                }
                if msg.message == WM_HOTKEY {
                    match msg.wParam.0 {
                        1 => on_action("toggle_island"),
                        2 => on_action("capture_region"),
                        3 => on_action("ocr_region"),
                        4 => on_action("quick_ai"),
                        5 => on_action("pin_window"),
                        _ => {}
                    }
                }
            }
        });
    }

    fn ensure_keep_awake_thread() {
        KEEP_AWAKE_THREAD.get_or_init(|| {
            std::thread::spawn(|| {
                let mut was_active = false;
                let mut ticks_while_active = 0u32;
                loop {
                    let active = KEEP_AWAKE_ACTIVE.load(Ordering::Relaxed);
                    if active {
                        if !was_active || ticks_while_active >= 60 {
                            unsafe {
                                SetThreadExecutionState(
                                    ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED,
                                );
                            }
                            ticks_while_active = 0;
                        } else {
                            ticks_while_active += 1;
                        }
                        was_active = true;
                    } else if was_active {
                        unsafe {
                            SetThreadExecutionState(ES_CONTINUOUS);
                        }
                        was_active = false;
                        ticks_while_active = 0;
                    }
                    std::thread::sleep(std::time::Duration::from_millis(500));
                }
            });
        });
    }

    pub fn set_keep_awake_sync(enabled: bool) -> bool {
        ensure_keep_awake_thread();
        KEEP_AWAKE_ACTIVE.store(enabled, Ordering::Relaxed);
        enabled
    }

    pub fn get_keep_awake_sync() -> bool {
        KEEP_AWAKE_ACTIVE.load(Ordering::Relaxed)
    }

    pub fn pick_screen_color_sync<F: Fn(&str)>(on_hover: F) -> Result<Option<String>, String> {
        let mut waited = 0u32;
        while (unsafe { GetAsyncKeyState(0x01) } as u16 & 0x8000) != 0 && waited < 600 {
            std::thread::sleep(std::time::Duration::from_millis(20));
            waited += 20;
        }
        std::thread::sleep(std::time::Duration::from_millis(80));

        let mut last_hex = String::new();
        for _ in 0..1500 {
            if (unsafe { GetAsyncKeyState(0x1B) } as u16 & 0x8000) != 0
                || (unsafe { GetAsyncKeyState(0x02) } as u16 & 0x8000) != 0
            {
                return Ok(None);
            }

            let mut pt = POINT::default();
            if unsafe { GetCursorPos(&mut pt) }.is_ok() {
                let hdc = unsafe { GetDC(HWND::default()) };
                let cref = unsafe { GetPixel(hdc, pt.x, pt.y) };
                unsafe { ReleaseDC(HWND::default(), hdc) };
                if cref.0 != 0xFFFFFFFF {
                    let r = cref.0 & 0xFF;
                    let g = (cref.0 >> 8) & 0xFF;
                    let b = (cref.0 >> 16) & 0xFF;
                    let hex = format!("#{r:02X}{g:02X}{b:02X}");
                    if hex != last_hex {
                        on_hover(&hex);
                        last_hex = hex;
                    }
                }
            }

            if (unsafe { GetAsyncKeyState(0x01) } as u16 & 0x8000) != 0 {
                return Ok(if last_hex.is_empty() {
                    None
                } else {
                    Some(last_hex)
                });
            }

            std::thread::sleep(std::time::Duration::from_millis(20));
        }

        Ok(None)
    }

    struct ClipboardGuard;
    impl Drop for ClipboardGuard {
        fn drop(&mut self) {
            unsafe {
                let _ = CloseClipboard();
            }
        }
    }

    pub fn read_clipboard_if_changed_sync(last_seq: u32) -> Option<ClipboardUpdate> {
        const CF_UNICODETEXT: u32 = 13;
        let seq = unsafe { GetClipboardSequenceNumber() };
        if seq == 0 || seq == last_seq {
            return None;
        }
        if unsafe { OpenClipboard(HWND::default()) }.is_err() {
            return None;
        }
        let _guard = ClipboardGuard;
        if unsafe { IsClipboardFormatAvailable(CF_UNICODETEXT) }.is_err() {
            return None;
        }
        let Ok(handle) = (unsafe { GetClipboardData(CF_UNICODETEXT) }) else {
            return None;
        };
        let ptr = unsafe { GlobalLock(HGLOBAL(handle.0)) } as *const u16;
        if ptr.is_null() {
            return None;
        }
        let mut units = Vec::new();
        for idx in 0..4096usize {
            let ch = unsafe { *ptr.add(idx) };
            if ch == 0 {
                break;
            }
            units.push(ch);
        }
        let _ = unsafe { GlobalUnlock(HGLOBAL(handle.0)) };
        let text = String::from_utf16_lossy(&units);
        if text.trim().is_empty() {
            return None;
        }
        Some(ClipboardUpdate {
            seq,
            text: text.chars().take(2000).collect(),
        })
    }

    pub fn write_clipboard_text_sync(text: &str) -> Result<u32, String> {
        const CF_UNICODETEXT: u32 = 13;
        let mut wide: Vec<u16> = text.encode_utf16().collect();
        wide.push(0);
        let bytes_len = wide.len() * std::mem::size_of::<u16>();

        unsafe { OpenClipboard(HWND::default()) }.map_err(|e| e.to_string())?;
        let _guard = ClipboardGuard;
        unsafe { EmptyClipboard() }.map_err(|e| e.to_string())?;

        let hmem = unsafe { GlobalAlloc(GMEM_MOVEABLE, bytes_len) }.map_err(|e| e.to_string())?;
        let ptr = unsafe { GlobalLock(hmem) } as *mut u16;
        if ptr.is_null() {
            return Err("Gagal mengunci memori clipboard".to_string());
        }
        unsafe {
            std::ptr::copy_nonoverlapping(wide.as_ptr(), ptr, wide.len());
            let _ = GlobalUnlock(hmem);
        }
        if unsafe { SetClipboardData(CF_UNICODETEXT, HANDLE(hmem.0)) }.is_err() {
            return Err("Gagal menulis teks ke clipboard".to_string());
        }
        Ok(unsafe { GetClipboardSequenceNumber() })
    }

    pub fn recognize_image_ocr_sync(image_path: &str) -> Result<String, String> {
        ensure_com();
        let hpath = HSTRING::from(image_path);
        let file = StorageFile::GetFileFromPathAsync(&hpath)
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;
        let stream = file
            .OpenAsync(FileAccessMode::Read)
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;
        let decoder = BitmapDecoder::CreateAsync(&stream)
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;
        let bitmap = decoder
            .GetSoftwareBitmapAsync()
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;

        let engine = OcrEngine::TryCreateFromUserProfileLanguages()
            .or_else(|_| {
                let langs = OcrEngine::AvailableRecognizerLanguages()?;
                let first = langs.GetAt(0)?;
                OcrEngine::TryCreateFromLanguage(&first)
            })
            .map_err(|e| format!("Windows OCR engine tidak tersedia: {e}"))?;

        let result = engine
            .RecognizeAsync(&bitmap)
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;

        if let Ok(lines) = result.Lines() {
            let count = lines.Size().unwrap_or(0);
            if count > 0 {
                let mut collected = Vec::with_capacity(count as usize);
                for idx in 0..count {
                    if let Ok(line) = lines.GetAt(idx) {
                        if let Ok(txt) = line.Text() {
                            let s = txt.to_string_lossy().trim().to_string();
                            if !s.is_empty() {
                                collected.push(s);
                            }
                        }
                    }
                }
                if !collected.is_empty() {
                    return Ok(collected.join("\n"));
                }
            }
        }

        let fallback = result
            .Text()
            .map(|s| s.to_string_lossy().trim().to_string())
            .unwrap_or_default();
        Ok(fallback)
    }

    fn is_external_pinnable_window(hwnd: HWND) -> Option<String> {
        if hwnd.0.is_null() || !unsafe { IsWindow(hwnd) }.as_bool() {
            return None;
        }
        let mut pid = 0u32;
        unsafe {
            GetWindowThreadProcessId(hwnd, Some(&mut pid));
        }
        if pid != 0 && pid == unsafe { GetCurrentProcessId() } {
            return None;
        }
        let mut class_buf = [0u16; 128];
        let class_len = unsafe { GetClassNameW(hwnd, &mut class_buf) };
        if class_len > 0 {
            let class_name = String::from_utf16_lossy(&class_buf[..class_len as usize]);
            if matches!(
                class_name.as_str(),
                "Progman"
                    | "WorkerW"
                    | "Shell_TrayWnd"
                    | "Shell_SecondaryTrayWnd"
                    | "Windows.UI.Core.CoreWindow"
                    | "NotifyIconOverflowWindow"
                    | "TaskListThumbnailWnd"
                    | "MultitaskingViewFrame"
                    | "XamlExplorerHostIslandWindow"
            ) {
                return None;
            }
        }
        let mut buf = [0u16; 256];
        let len = unsafe { GetWindowTextW(hwnd, &mut buf) };
        if len <= 0 {
            return None;
        }
        let title = String::from_utf16_lossy(&buf[..len as usize]).trim().to_string();
        if title.is_empty() {
            None
        } else {
            Some(title)
        }
    }

    pub fn toggle_pin_active_window_sync() -> Result<PinnedWindowResult, String> {
        let fg = unsafe { GetForegroundWindow() };
        let chosen = if let Some(title) = is_external_pinnable_window(fg) {
            Some((fg, title))
        } else if let Some(lock) = LAST_EXTERNAL_WINDOW.get() {
            if let Ok(guard) = lock.lock() {
                let candidate = HWND(guard.0 as *mut _);
                is_external_pinnable_window(candidate).map(|t| (candidate, t))
            } else {
                None
            }
        } else {
            None
        };

        let (target_hwnd, title) =
            chosen.ok_or_else(|| "Tidak ada jendela aktif untuk di-pin".to_string())?;
        let ex_style = unsafe { GetWindowLongW(target_hwnd, GWL_EXSTYLE) } as u32;
        let currently_topmost = (ex_style & WS_EX_TOPMOST.0) != 0;
        let next_pinned = !currently_topmost;

        unsafe {
            SetWindowPos(
                target_hwnd,
                if next_pinned {
                    HWND_TOPMOST
                } else {
                    HWND_NOTOPMOST
                },
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE,
            )
        }
        .map_err(|e| e.to_string())?;

        let lock = PINNED_WINDOWS.get_or_init(|| Mutex::new(Vec::new()));
        if let Ok(mut guard) = lock.lock() {
            let raw = target_hwnd.0 as isize;
            guard.retain(|(h, _)| *h != raw);
            if next_pinned {
                guard.push((raw, title.clone()));
            }
        }

        Ok(PinnedWindowResult {
            title,
            pinned: next_pinned,
        })
    }

    pub fn unpin_all_windows_sync() -> Result<usize, String> {
        let lock = PINNED_WINDOWS.get_or_init(|| Mutex::new(Vec::new()));
        let entries: Vec<(isize, String)> = if let Ok(mut guard) = lock.lock() {
            std::mem::take(&mut *guard)
        } else {
            Vec::new()
        };
        let mut count = 0usize;
        for (raw, _) in entries {
            let target = HWND(raw as *mut _);
            if unsafe { IsWindow(target) }.as_bool() {
                if unsafe {
                    SetWindowPos(
                        target,
                        HWND_NOTOPMOST,
                        0,
                        0,
                        0,
                        0,
                        SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE,
                    )
                }
                .is_ok()
                {
                    count += 1;
                }
            }
        }
        Ok(count)
    }

    fn resolve_process_app_key_and_name(pid: u32, display_name: &str) -> Option<(String, String)> {
        if pid == 0 || pid == unsafe { GetCurrentProcessId() } {
            return None;
        }
        let handle = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) }.ok()?;
        let mut buf = [0u16; 512];
        let mut len = buf.len() as u32;
        let ok = unsafe {
            QueryFullProcessImageNameW(handle, PROCESS_NAME_WIN32, PWSTR(buf.as_mut_ptr()), &mut len)
        }
        .is_ok();
        unsafe {
            let _ = CloseHandle(handle);
        }
        if !ok || len == 0 {
            return None;
        }
        let full_path = String::from_utf16_lossy(&buf[..len as usize]);
        let stem = std::path::Path::new(&full_path)
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .trim();
        if stem.is_empty() {
            return None;
        }
        let lower_key = stem.to_ascii_lowercase();
        let friendly = match lower_key.as_str() {
            "chrome" => "Google Chrome".to_string(),
            "msedge" => "Microsoft Edge".to_string(),
            "firefox" => "Firefox".to_string(),
            "brave" => "Brave".to_string(),
            "opera" => "Opera".to_string(),
            "spotify" => "Spotify".to_string(),
            "discord" => "Discord".to_string(),
            "vlc" => "VLC Media Player".to_string(),
            "code" => "VS Code".to_string(),
            "whatsapp" => "WhatsApp".to_string(),
            "telegram" => "Telegram".to_string(),
            "obs64" | "obs32" => "OBS Studio".to_string(),
            "zoom" => "Zoom".to_string(),
            "ms-teams" | "teams" => "Microsoft Teams".to_string(),
            "zen" => "Zen Browser".to_string(),
            "wmplayer" | "microsoft.media.player" => "Media Player".to_string(),
            _ => {
                let clean_disp = display_name.trim();
                if !clean_disp.is_empty() && !clean_disp.starts_with("@%") {
                    clean_disp.to_string()
                } else {
                    let mut chars = stem.chars();
                    match chars.next() {
                        Some(first) => format!("{}{}", first.to_uppercase(), chars.as_str()),
                        None => stem.to_string(),
                    }
                }
            }
        };
        Some((lower_key, friendly))
    }

    fn read_pwstr_and_free(pw: PWSTR) -> String {
        if pw.0.is_null() {
            return String::new();
        }
        let s = unsafe { pw.to_string() }.unwrap_or_default();
        unsafe {
            CoTaskMemFree(Some(pw.0 as *const _));
        }
        s
    }

    pub fn list_audio_sessions_sync() -> Vec<AudioAppSession> {
        ensure_com();
        let mut by_app: HashMap<String, AudioAppSession> = HashMap::new();

        unsafe {
            let Ok(enumerator) = CoCreateInstance::<_, IMMDeviceEnumerator>(
                &MMDeviceEnumerator,
                None,
                CLSCTX_ALL,
            ) else {
                return Vec::new();
            };
            let Ok(device) = enumerator.GetDefaultAudioEndpoint(eRender, eConsole) else {
                return Vec::new();
            };
            let Ok(mgr) = device.Activate::<IAudioSessionManager2>(CLSCTX_ALL, None) else {
                return Vec::new();
            };
            let Ok(session_enum) = mgr.GetSessionEnumerator() else {
                return Vec::new();
            };
            let count = session_enum.GetCount().unwrap_or(0);

            for idx in 0..count {
                let Ok(ctrl) = session_enum.GetSession(idx) else {
                    continue;
                };
                let state = ctrl.GetState();
                if state.as_ref().ok() == Some(&AudioSessionStateExpired) {
                    continue;
                }
                let is_active = state.ok() == Some(AudioSessionStateActive);
                let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else {
                    continue;
                };
                let Ok(pid) = ctrl2.GetProcessId() else {
                    continue;
                };
                let disp = ctrl
                    .GetDisplayName()
                    .map(read_pwstr_and_free)
                    .unwrap_or_default();
                let Some((app_key, friendly_name)) = resolve_process_app_key_and_name(pid, &disp)
                else {
                    continue;
                };
                let Ok(vol_iface) = ctrl.cast::<ISimpleAudioVolume>() else {
                    continue;
                };
                let scalar = vol_iface.GetMasterVolume().unwrap_or(1.0);
                let muted = vol_iface.GetMute().map(|b| b.as_bool()).unwrap_or(false);
                let vol_pct = (scalar.clamp(0.0, 1.0) * 100.0).round() as u8;

                by_app
                    .entry(app_key.clone())
                    .and_modify(|existing| {
                        if is_active && !existing.active {
                            existing.volume = vol_pct;
                            existing.muted = muted;
                        }
                        existing.active |= is_active;
                    })
                    .or_insert(AudioAppSession {
                        id: app_key,
                        name: friendly_name,
                        pid,
                        volume: vol_pct,
                        muted,
                        active: is_active,
                    });
            }
        }

        let mut list: Vec<AudioAppSession> = by_app.into_values().collect();
        list.sort_by(|a, b| b.active.cmp(&a.active).then_with(|| a.name.cmp(&b.name)));
        list
    }

    pub fn set_audio_session_volume_sync(app_id: &str, percent: u8) -> Result<u8, String> {
        ensure_com();
        let target_key = app_id.trim().to_ascii_lowercase();
        let clamped = percent.min(100);
        let scalar = (clamped as f32) / 100.0;
        let mut updated = false;

        unsafe {
            let enumerator = CoCreateInstance::<_, IMMDeviceEnumerator>(
                &MMDeviceEnumerator,
                None,
                CLSCTX_ALL,
            )
            .map_err(|e| e.to_string())?;
            let device = enumerator
                .GetDefaultAudioEndpoint(eRender, eConsole)
                .map_err(|e| e.to_string())?;
            let mgr = device
                .Activate::<IAudioSessionManager2>(CLSCTX_ALL, None)
                .map_err(|e| e.to_string())?;
            let session_enum = mgr.GetSessionEnumerator().map_err(|e| e.to_string())?;
            let count = session_enum.GetCount().unwrap_or(0);

            for idx in 0..count {
                let Ok(ctrl) = session_enum.GetSession(idx) else {
                    continue;
                };
                if ctrl.GetState().ok() == Some(AudioSessionStateExpired) {
                    continue;
                }
                let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else {
                    continue;
                };
                let Ok(pid) = ctrl2.GetProcessId() else {
                    continue;
                };
                let disp = ctrl
                    .GetDisplayName()
                    .map(read_pwstr_and_free)
                    .unwrap_or_default();
                let Some((app_key, _)) = resolve_process_app_key_and_name(pid, &disp) else {
                    continue;
                };
                if app_key == target_key {
                    if let Ok(vol_iface) = ctrl.cast::<ISimpleAudioVolume>() {
                        if vol_iface.SetMasterVolume(scalar, std::ptr::null()).is_ok() {
                            updated = true;
                        }
                    }
                }
            }
        }

        if updated {
            Ok(clamped)
        } else {
            Err("Sesi audio aplikasi tidak ditemukan".to_string())
        }
    }

    pub fn set_audio_session_mute_sync(app_id: &str, muted: bool) -> Result<bool, String> {
        ensure_com();
        let target_key = app_id.trim().to_ascii_lowercase();
        let mut updated = false;

        unsafe {
            let enumerator = CoCreateInstance::<_, IMMDeviceEnumerator>(
                &MMDeviceEnumerator,
                None,
                CLSCTX_ALL,
            )
            .map_err(|e| e.to_string())?;
            let device = enumerator
                .GetDefaultAudioEndpoint(eRender, eConsole)
                .map_err(|e| e.to_string())?;
            let mgr = device
                .Activate::<IAudioSessionManager2>(CLSCTX_ALL, None)
                .map_err(|e| e.to_string())?;
            let session_enum = mgr.GetSessionEnumerator().map_err(|e| e.to_string())?;
            let count = session_enum.GetCount().unwrap_or(0);

            for idx in 0..count {
                let Ok(ctrl) = session_enum.GetSession(idx) else {
                    continue;
                };
                if ctrl.GetState().ok() == Some(AudioSessionStateExpired) {
                    continue;
                }
                let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else {
                    continue;
                };
                let Ok(pid) = ctrl2.GetProcessId() else {
                    continue;
                };
                let disp = ctrl
                    .GetDisplayName()
                    .map(read_pwstr_and_free)
                    .unwrap_or_default();
                let Some((app_key, _)) = resolve_process_app_key_and_name(pid, &disp) else {
                    continue;
                };
                if app_key == target_key {
                    if let Ok(vol_iface) = ctrl.cast::<ISimpleAudioVolume>() {
                        if vol_iface.SetMute(muted, std::ptr::null()).is_ok() {
                            updated = true;
                        }
                    }
                }
            }
        }

        if updated {
            Ok(muted)
        } else {
            Err("Sesi audio aplikasi tidak ditemukan".to_string())
        }
    }
}

#[cfg(not(windows))]
mod platform_impl {
    use super::{
        AudioAppSession, ClipboardUpdate, PinnedWindowResult, WindowsMediaInfo, WindowsSystemPulse,
    };

    pub fn get_media_session_sync() -> WindowsMediaInfo {
        WindowsMediaInfo::default()
    }

    pub fn control_media_sync(_action: &str) -> Result<bool, String> {
        Ok(false)
    }

    pub fn get_system_volume_sync() -> Result<u8, String> {
        Err("Windows Core Audio only available on Windows".to_string())
    }

    pub fn set_system_volume_sync(percent: u8) -> Result<u8, String> {
        Ok(percent.min(100))
    }

    pub fn toggle_system_mute_sync() -> Result<bool, String> {
        Ok(false)
    }

    pub fn scroll_os_sync(_delta: i32) -> Result<(), String> {
        Ok(())
    }

    pub fn get_system_pulse_sync() -> WindowsSystemPulse {
        WindowsSystemPulse::default()
    }

    pub fn start_global_hotkey_listener<F: Fn(&'static str) + Send + 'static>(_on_action: F) {}

    pub fn update_global_hotkeys_sync(_spec: super::GlobalShortcutsSpec) {}

    pub fn set_keep_awake_sync(_enabled: bool) -> bool {
        false
    }

    pub fn get_keep_awake_sync() -> bool {
        false
    }

    pub fn pick_screen_color_sync<F: Fn(&str)>(_on_hover: F) -> Result<Option<String>, String> {
        Ok(None)
    }

    pub fn read_clipboard_if_changed_sync(_last_seq: u32) -> Option<ClipboardUpdate> {
        None
    }

    pub fn write_clipboard_text_sync(_text: &str) -> Result<u32, String> {
        Err("Clipboard Win32 hanya tersedia di Windows".to_string())
    }

    pub fn recognize_image_ocr_sync(_image_path: &str) -> Result<String, String> {
        Err("Windows OCR hanya tersedia di Windows".to_string())
    }

    pub fn toggle_pin_active_window_sync() -> Result<PinnedWindowResult, String> {
        Err("Pin jendela hanya tersedia di Windows".to_string())
    }

    pub fn unpin_all_windows_sync() -> Result<usize, String> {
        Ok(0)
    }

    pub fn list_audio_sessions_sync() -> Vec<AudioAppSession> {
        Vec::new()
    }

    pub fn set_audio_session_volume_sync(_app_id: &str, percent: u8) -> Result<u8, String> {
        Ok(percent.min(100))
    }

    pub fn set_audio_session_mute_sync(_app_id: &str, muted: bool) -> Result<bool, String> {
        Ok(muted)
    }
}

pub use platform_impl::{
    control_media_sync, get_keep_awake_sync, get_media_session_sync, get_system_pulse_sync,
    get_system_volume_sync, list_audio_sessions_sync, pick_screen_color_sync,
    read_clipboard_if_changed_sync, recognize_image_ocr_sync, scroll_os_sync,
    set_audio_session_mute_sync, set_audio_session_volume_sync, set_keep_awake_sync,
    set_system_volume_sync, start_global_hotkey_listener, toggle_pin_active_window_sync,
    toggle_system_mute_sync, unpin_all_windows_sync, update_global_hotkeys_sync,
    write_clipboard_text_sync,
};
