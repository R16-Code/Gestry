import { invoke } from '@tauri-apps/api/core';
import { emit, listen, type UnlistenFn } from '@tauri-apps/api/event';
import type {
  AccentThemeId,
  AiChatMessage,
  AiProviderId,
  AudioAppSession,
  CompanionState,
  EyeStyleId,
  GestureEvent,
  GestureHoldPreview,
  GlobalShortcutsConfig,
  HoverSensitivity,
  IslandEvent,
  IslandPosition,
  IslandWindowMode,
  MonitorInfo,
  ShelfItem,
  SpotifyTrack,
  SystemStatusSummary,
  ToolsWorkspaceState,
} from '../core/types';

export interface WindowsMediaInfo {
  active: boolean;
  sourceApp: string;
  title: string;
  artist: string;
  album: string;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  thumbnailDataUrl?: string | null;
}

export interface WindowsSystemPulse {
  activeWindowTitle: string;
  audioDeviceName: string;
  audioIsWireless: boolean;
  wifiConnected: boolean;
  wifiSsid: string;
  batteryPercent: number | null;
  isCharging: boolean;
  volumePercent: number | null;
  audioMuted: boolean;
  ramUsedPercent: number | null;
  ramUsedGb: number | null;
  ramTotalGb: number | null;
  cpuPercent: number | null;
  netDownKbps: number | null;
  netUpKbps: number | null;
  isFullscreenActive?: boolean;
  pinnedWindowTitle?: string;
}

export interface PinnedWindowResult {
  title: string;
  pinned: boolean;
}

export interface ClipboardUpdate {
  seq: number;
  text: string;
}

export interface InstalledApp {
  name: string;
  target: string;
}

export interface IslandStatePayload {
  companionState: CompanionState;
  gazeX: number;
  gazeY: number;
  peekDirection: number;
  calmMode: boolean;
  autoHideIsland: boolean;
  islandPosition: IslandPosition;
  islandMonitorIndex: number | null;
  accentTheme: AccentThemeId;
  eyeStyle: EyeStyleId;
  hoverSensitivity: HoverSensitivity;
  eyeBreakEnabled: boolean;
  eyeBreakIntervalMinutes: number;
  eyeBreakDurationSeconds: number;
  eyeBreakRemainingSec: number;
  hydrationEnabled: boolean;
  hydrationIntervalMinutes: number;
  cameraActive: boolean;
  isPaused: boolean;
  handDetected: boolean;
  islandEvent: IslandEvent | null;
  airGestureEnabled: boolean;
  peekGuardEnabled: boolean;
  primaryRoutineName: string;
  focusDistracted: boolean;
  isAudioPlaying: boolean;
  currentTrack: SpotifyTrack | null;
  trackProgressSec: number;
  focusActive: boolean;
  focusSessionActive: boolean;
  focusMinutes: number;
  focusRemainingSec: number;
  volumeOverlay: number | null;
  lastGesture: GestureEvent | null;
  holdPreview: GestureHoldPreview;
  shelfItems: ShelfItem[];
  aiProvider: AiProviderId;
  hasAiKey: boolean;
  aiBusy: boolean;
  recentAiMessages: AiChatMessage[];
  systemStatus: SystemStatusSummary;
  toolsState: ToolsWorkspaceState;
  keepAwakeEnabled: boolean;
  livePickingColor: string | null;
  quickApps: InstalledApp[];
  routinesSummary: { id: string; name: string; appCount: number }[];
}

export interface DroppedFileInfo {
  name: string;
  path: string;
  sizeLabel: string;
  isImage: boolean;
  isDir: boolean;
  previewDataUrl: string | null;
}

export type IslandActionMessage =
  | { type: 'toggle_camera' }
  | { type: 'toggle_pause' }
  | { type: 'toggle_air_gesture' }
  | { type: 'toggle_peek_guard' }
  | { type: 'run_primary_routine' }
  | { type: 'toggle_audio' }
  | { type: 'next_track' }
  | { type: 'prev_track' }
  | { type: 'toggle_focus' }
  | { type: 'save_focus_minutes'; minutes: number }
  | { type: 'reset_focus' }
  | { type: 'end_focus' }
  | { type: 'run_ai_prompt'; prompt: string }
  | { type: 'clear_ai_chat' }
  | { type: 'open_ai_settings' }
  | { type: 'open_routines_view' }
  | {
      type: 'drop_shelf';
      title: string;
      content: string;
      kind: ShelfItem['kind'];
      filePath?: string;
      previewUrl?: string;
      sizeLabel?: string;
    }
  | { type: 'remove_shelf'; id: string }
  | { type: 'clear_shelf' }
  | { type: 'update_tools_state'; toolsState: ToolsWorkspaceState }
  | { type: 'toggle_keep_awake' }
  | { type: 'toggle_mute' }
  | { type: 'set_volume'; percent: number }
  | { type: 'capture_screenshot' }
  | { type: 'capture_region' }
  | { type: 'run_ocr' }
  | { type: 'toggle_eye_break' }
  | { type: 'toggle_hydration' }
  | { type: 'trigger_eye_break_now' }
  | { type: 'skip_eye_break' }
  | { type: 'write_clipboard'; text: string }
  | { type: 'pick_screen_color' }
  | { type: 'launch_app'; target: string; name?: string }
  | { type: 'run_routine'; id: string }
  | { type: 'ask_ai_clipboard'; text: string }
  | { type: 'island_interaction'; active: boolean }
  | { type: 'start_focus_minutes'; minutes: number }
  | { type: 'toggle_pin_window' }
  | { type: 'unpin_all_windows' }
  | { type: 'notify_island'; label: string; tone?: IslandEvent['tone'] };

const EVENT_ISLAND_STATE = 'gestry://island-state';
const EVENT_ISLAND_ACTION = 'gestry://island-action';
const EVENT_ISLAND_READY = 'gestry://island-ready';

export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return '__TAURI_INTERNALS__' in window;
}

export function isIslandWindow(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('window') === 'island';
}

export async function getWindowsMediaSession(): Promise<WindowsMediaInfo | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<WindowsMediaInfo>('get_windows_media_session');
  } catch {
    return null;
  }
}

export async function controlWindowsMedia(
  action: 'toggle' | 'play' | 'pause' | 'next' | 'prev'
): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    return await invoke<boolean>('control_windows_media', { action });
  } catch {
    return false;
  }
}

export async function getWindowsVolume(): Promise<number | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<number>('get_windows_volume');
  } catch {
    return null;
  }
}

export async function setWindowsVolume(percent: number): Promise<number | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<number>('set_windows_volume', {
      percent: Math.max(0, Math.min(100, Math.round(percent))),
    });
  } catch {
    return null;
  }
}

export async function scrollWindowsOS(delta: number): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invoke<void>('scroll_windows_os', { delta: Math.round(delta) });
    return true;
  } catch {
    return false;
  }
}

export async function openExternalTarget(url: string): Promise<boolean> {
  if (isTauriRuntime()) {
    try {
      await invoke<void>('open_external_target', { url });
      return true;
    } catch {
      if (!/^https?:\/\//i.test(url)) {
        return false;
      }
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export async function resizeIslandWindow(expanded: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke<void>('resize_island', { expanded });
  } catch {
    // Ignore resize error outside Tauri
  }
}

export async function configureIslandWindow(
  mode: IslandWindowMode,
  position: IslandPosition,
  monitorIndex?: number | null
): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke<void>('configure_island_window', {
      mode,
      position,
      monitorIndex: monitorIndex ?? null,
    });
  } catch {
    // Ignore resize error outside Tauri
  }
}

export async function listMonitors(): Promise<MonitorInfo[]> {
  if (!isTauriRuntime()) return [];
  try {
    return await invoke<MonitorInfo[]>('list_monitors');
  } catch {
    return [];
  }
}

export async function toggleIslandWindow(): Promise<boolean | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<boolean>('toggle_island');
  } catch {
    return null;
  }
}

export async function setIslandVisibleWindow(visible: boolean): Promise<boolean | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<boolean>('set_island_visible', { visible });
  } catch {
    return null;
  }
}

export async function getIslandVisible(): Promise<boolean> {
  if (!isTauriRuntime()) return true;
  try {
    return await invoke<boolean>('get_island_visible');
  } catch {
    return true;
  }
}

export async function listenIslandVisibility(
  handler: (visible: boolean) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<boolean>('gestry://island-visibility', (evt) => handler(Boolean(evt.payload)));
}

export async function getDashboardVisible(): Promise<boolean> {
  if (!isTauriRuntime()) return true;
  try {
    return await invoke<boolean>('get_dashboard_visible');
  } catch {
    return true;
  }
}

export async function listenDashboardVisibility(
  handler: (visible: boolean) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<boolean>('gestry://dashboard-visibility', (evt) => handler(Boolean(evt.payload)));
}

export async function showDashboardWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke<void>('show_dashboard');
  } catch {
    // Ignore
  }
}

export async function hideDashboardWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke<void>('hide_dashboard');
  } catch {
    // Ignore
  }
}

export async function emitIslandState(payload: IslandStatePayload): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await emit(EVENT_ISLAND_STATE, payload);
  } catch {
    // Ignore
  }
}

export async function listenIslandState(
  handler: (payload: IslandStatePayload) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<IslandStatePayload>(EVENT_ISLAND_STATE, (evt) => handler(evt.payload));
}

export async function emitIslandAction(action: IslandActionMessage): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await emit(EVENT_ISLAND_ACTION, action);
  } catch {
    // Ignore
  }
}

export async function listenIslandAction(
  handler: (action: IslandActionMessage) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<IslandActionMessage>(EVENT_ISLAND_ACTION, (evt) => handler(evt.payload));
}

export async function emitIslandReady(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await emit(EVENT_ISLAND_READY, true);
  } catch {
    // Ignore
  }
}

export async function listenIslandReady(handler: () => void): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen(EVENT_ISLAND_READY, () => handler());
}

export async function getWindowsSystemPulse(): Promise<WindowsSystemPulse | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<WindowsSystemPulse>('get_windows_system_pulse');
  } catch {
    return null;
  }
}

export async function listInstalledApps(): Promise<InstalledApp[]> {
  if (!isTauriRuntime()) return [];
  try {
    return await invoke<InstalledApp[]>('list_installed_apps');
  } catch {
    return [];
  }
}

export async function launchAppTarget(target: string): Promise<string | null> {
  if (!isTauriRuntime()) {
    if (/^https?:\/\//i.test(target.trim())) {
      window.open(target.trim(), '_blank', 'noopener,noreferrer');
      return target.trim();
    }
    return null;
  }
  try {
    return await invoke<string>('launch_app_target', { target });
  } catch {
    return null;
  }
}

export async function launchWorkspaceRoutine(targets: string[]): Promise<string[]> {
  if (!isTauriRuntime()) {
    const opened: string[] = [];
    for (const t of targets) {
      if (/^https?:\/\//i.test(t.trim())) {
        window.open(t.trim(), '_blank', 'noopener,noreferrer');
        opened.push(t.trim());
      }
    }
    return opened;
  }
  try {
    return await invoke<string[]>('launch_workspace_routine', { targets });
  } catch {
    return [];
  }
}

export async function inspectDroppedFile(path: string): Promise<DroppedFileInfo | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<DroppedFileInfo>('inspect_dropped_file', { path });
  } catch {
    return null;
  }
}

export async function openLocalFile(path: string): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invoke<void>('open_local_file', { path });
    return true;
  } catch {
    return false;
  }
}

export async function revealLocalFile(path: string): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invoke<void>('reveal_local_file', { path });
    return true;
  } catch {
    return false;
  }
}

export async function copyFileToClipboard(path: string): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invoke<string>('copy_file_to_clipboard', { path });
    return true;
  } catch {
    return false;
  }
}

export async function getWindowsAutostart(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    return await invoke<boolean>('get_windows_autostart');
  } catch {
    return false;
  }
}

export async function setWindowsAutostart(enabled: boolean): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    return await invoke<boolean>('set_windows_autostart', { enabled });
  } catch {
    return false;
  }
}

export async function getKeepAwake(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    return await invoke<boolean>('get_keep_awake');
  } catch {
    return false;
  }
}

export async function toggleWindowsMute(): Promise<boolean | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<boolean>('toggle_windows_mute');
  } catch {
    return null;
  }
}

export async function listAudioSessions(): Promise<AudioAppSession[]> {
  if (!isTauriRuntime()) return [];
  try {
    return await invoke<AudioAppSession[]>('list_audio_sessions');
  } catch {
    return [];
  }
}

export async function setAudioSessionVolume(
  appId: string,
  percent: number
): Promise<number | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<number>('set_audio_session_volume', {
      appId,
      percent: Math.max(0, Math.min(100, Math.round(percent))),
    });
  } catch {
    return null;
  }
}

export async function setAudioSessionMute(appId: string, muted: boolean): Promise<boolean | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<boolean>('set_audio_session_mute', { appId, muted });
  } catch {
    return null;
  }
}

export async function togglePinActiveWindow(): Promise<PinnedWindowResult | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<PinnedWindowResult>('toggle_pin_active_window');
  } catch {
    return null;
  }
}

export async function unpinAllWindows(): Promise<number> {
  if (!isTauriRuntime()) return 0;
  try {
    return await invoke<number>('unpin_all_windows');
  } catch {
    return 0;
  }
}

export async function setKeepAwake(enabled: boolean): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    return await invoke<boolean>('set_keep_awake', { enabled });
  } catch {
    return false;
  }
}

export async function pickScreenColor(): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<string | null>('pick_screen_color');
  } catch {
    return null;
  }
}

export async function listenColorHover(
  handler: (hex: string | null) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<string | null>('gestry://color-hover', (evt) => handler(evt.payload ?? null));
}

export async function getClipboardUpdate(lastSeq: number): Promise<ClipboardUpdate | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<ClipboardUpdate | null>('get_clipboard_update', { lastSeq });
  } catch {
    return null;
  }
}

export async function writeClipboardText(text: string): Promise<number | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<number>('write_clipboard_text', { text });
  } catch {
    return null;
  }
}

export async function captureScreenshotToShelf(
  monitorIndex?: number | null
): Promise<DroppedFileInfo | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<DroppedFileInfo>('capture_screenshot_to_shelf', {
      monitorIndex: monitorIndex ?? null,
    });
  } catch {
    return null;
  }
}

export async function captureRegionToShelf(
  monitorIndex?: number | null
): Promise<DroppedFileInfo | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<DroppedFileInfo | null>('capture_region_to_shelf', {
      monitorIndex: monitorIndex ?? null,
    });
  } catch {
    return null;
  }
}

export type GlobalShortcutAction = 'capture_region' | 'ocr_region' | 'quick_ai' | 'pin_window';

export async function setGlobalShortcuts(shortcuts: GlobalShortcutsConfig): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invoke<void>('set_global_shortcuts', { shortcuts });
    return true;
  } catch {
    return false;
  }
}

export async function listenGlobalShortcut(
  handler: (action: GlobalShortcutAction) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<GlobalShortcutAction>('gestry://global-shortcut', (evt) => {
    if (evt.payload) handler(evt.payload);
  });
}

export async function ocrScreenRegion(monitorIndex?: number | null): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<string | null>('ocr_screen_region', {
      monitorIndex: monitorIndex ?? null,
    });
  } catch {
    return null;
  }
}
