export type CompanionState =
  | 'idle'
  | 'active'
  | 'away'
  | 'paused'
  | 'peek_alert'
  | 'gesture'
  | 'focus_break';

export type IslandSlide = 'status' | 'music' | 'timer' | 'shelf' | 'ai';

export type IslandPosition = 'top_center' | 'top_right' | 'bottom_center';

export type IslandWindowMode = 'slim' | 'collapsed' | 'hover' | 'expanded';

export type AccentThemeId = 'lime' | 'cyan' | 'amber' | 'rose' | 'white';

export type EyeStyleId = 'neo' | 'pill' | 'visor';

export type HoverSensitivity = 'fast' | 'normal' | 'relaxed';

export type AiToneId = 'casual' | 'concise' | 'professional';

export interface GlobalShortcutsConfig {
  toggleIsland: string;
  captureRegion: string;
  ocrRegion: string;
  quickAi: string;
  pinWindow: string;
}

export interface MonitorInfo {
  index: number;
  name: string;
  width: number;
  height: number;
  isPrimary: boolean;
}

export interface ClipboardEntry {
  id: string;
  text: string;
  pinned: boolean;
  createdAt: number;
}

export interface SystemStatusSummary {
  batteryPercent: number | null;
  isCharging: boolean;
  audioDeviceName: string;
  audioIsWireless: boolean;
  wifiConnected: boolean;
  wifiSsid: string;
  volumePercent?: number | null;
  audioMuted?: boolean;
  ramUsedPercent?: number | null;
  ramUsedGb?: number | null;
  ramTotalGb?: number | null;
  cpuPercent?: number | null;
  netDownKbps?: number | null;
  netUpKbps?: number | null;
  pinnedWindowTitle?: string;
}

export interface AudioAppSession {
  id: string;
  name: string;
  pid: number;
  volume: number;
  muted: boolean;
  active: boolean;
}

export interface IslandEvent {
  id: string;
  label: string;
  tone: 'volt' | 'good' | 'danger' | 'warn';
  timestamp: number;
}

export type GestureType =
  | 'open_palm'
  | 'swipe_right'
  | 'swipe_left'
  | 'one_finger'
  | 'two_fingers'
  | 'three_fingers'
  | 'four_fingers';

export type BuiltinDailyActionId =
  | 'none'
  | 'toggle_media'
  | 'next_track'
  | 'prev_track'
  | 'scroll_down'
  | 'scroll_up'
  | 'turn_off_camera'
  | 'toggle_air_gesture'
  | 'toggle_peek_guard'
  | 'run_primary_routine'
  | 'toggle_focus';

export type RoutineActionId = `routine:${string}`;

export type DailyActionId = BuiltinDailyActionId | RoutineActionId;

export type AiProviderId = 'gemini' | 'groq' | 'openrouter' | 'openai';

export interface AiConfig {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  tone?: AiToneId;
}

export type AiToolName =
  | 'open_url'
  | 'open_spotify'
  | 'open_youtube'
  | 'web_search'
  | 'check_weather'
  | 'media_control'
  | 'set_timer'
  | 'toggle_peek_guard'
  | 'launch_app'
  | 'run_routine'
  | 'save_shelf'
  | 'scroll_page';

export interface AiCommandStep {
  tool: AiToolName;
  label: string;
  value?: string;
  numberValue?: number;
}

export interface AiCommandResult {
  source: 'ai' | 'tool' | 'offline';
  reply: string;
  steps: AiCommandStep[];
  resolvedModel?: string;
  copyValue?: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  steps?: AiCommandStep[];
  source?: 'ai' | 'tool' | 'offline';
  copyValue?: string;
  timestamp: number;
}

export interface SpotifyTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  sourceLabel?: string;
  durationSec: number;
  thumbnailUrl?: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
  noseX: number;
  noseY: number;
  score: number;
}

export interface VisionSample {
  faces: FaceBox[];
  faceCount: number;
  handLandmarks: Point2D[] | null;
  handCenter: Point2D | null;
  timestamp: number;
}

export interface GestureEvent {
  type: GestureType;
  gestureLabel: string;
  actionId: DailyActionId;
  actionLabel: string;
  timestamp: number;
}

export interface GestureHoldPreview {
  type: GestureType | null;
  progress: number;
}

export interface ShelfItem {
  id: string;
  kind: 'text' | 'link' | 'file' | 'image';
  title: string;
  content: string;
  filePath?: string;
  previewUrl?: string;
  sizeLabel?: string;
  createdAt: number;
}

export interface WorkspaceRoutineApp {
  name: string;
  target: string;
}

export interface WorkspaceRoutine {
  id: string;
  name: string;
  apps: WorkspaceRoutineApp[];
  startFocusMinutes?: number;
  enablePeekGuard?: boolean;
  pinToQuickControls?: boolean;
}

export interface UserSettings {
  soundEnabled: boolean;
  calmEyesMode: boolean;
  autoHideIsland: boolean;
  islandPosition: IslandPosition;
  islandMonitorIndex: number | null;
  accentTheme: AccentThemeId;
  eyeStyle: EyeStyleId;
  hoverSensitivity: HoverSensitivity;
  globalShortcuts: GlobalShortcutsConfig;
  eyeBreakEnabled: boolean;
  eyeBreakIntervalMinutes: number;
  eyeBreakDurationSeconds: number;
  hydrationEnabled: boolean;
  hydrationIntervalMinutes: number;
  airGestureEnabled: boolean;
  pinchVolumeEnabled: boolean;
  peekGuardEnabled: boolean;
  autoPauseOnAway: boolean;
  autoYieldCameraOnMeeting: boolean;
  autoSilenceFullscreen: boolean;
  focusMinutes: number;
  focusWatchdogEnabled: boolean;
  distractionKeywords: string[];
  routines: WorkspaceRoutine[];
  showRawCamera: boolean;
  gestureBindings: Record<GestureType, DailyActionId>;
  aiConfig: AiConfig;
}

export interface ActionLogEntry {
  id: string;
  title: string;
  detail: string;
  timestamp: number;
}

export interface DailyLog {
  dateKey: string;
  activeSeconds: number;
  gesturesTriggered: number;
  peekAlertsTriggered: number;
  focusSessionsCompleted: number;
  aiCommandsRun: number;
  recentActions: ActionLogEntry[];
}

export type AppView = 'home' | 'routines' | 'tools' | 'history' | 'gestures' | 'ai' | 'settings';

export type CameraStatus = 'off' | 'loading' | 'ready' | 'error';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface QuickSnippet {
  id: string;
  label: string;
  content: string;
}

export interface ClockReminder {
  id: string;
  timeHHMM: string;
  label: string;
  enabled: boolean;
  firedDateKey?: string;
}

export interface ToolsWorkspaceState {
  scratchpad: string;
  checklist: ChecklistItem[];
  snippets: QuickSnippet[];
  recentColors: string[];
  reminders: ClockReminder[];
  clipboardHistory: ClipboardEntry[];
  clipboardPaused: boolean;
}
