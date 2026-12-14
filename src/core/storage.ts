import {
  DAILY_ACTIONS,
  DEFAULT_GESTURE_BINDINGS,
  isRoutineActionId,
  makeRoutineActionId,
} from './actions';
import type {
  AccentThemeId,
  AiToneId,
  ChecklistItem,
  ClipboardEntry,
  ClockReminder,
  DailyActionId,
  DailyLog,
  EyeStyleId,
  GestureType,
  GlobalShortcutsConfig,
  HoverSensitivity,
  IslandPosition,
  QuickSnippet,
  ShelfItem,
  ToolsWorkspaceState,
  UserSettings,
  WorkspaceRoutine,
} from './types';

const KEYS = {
  settings: 'gestry.settings.v4',
  logs: 'gestry.logs.v4',
  shelf: 'gestry.shelf.v1',
  tools: 'gestry.tools.v1',
  onboarding: 'gestry.onboarding.v1',
} as const;

export function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(KEYS.onboarding) === '1';
  } catch {
    return true;
  }
}

export function markOnboardingCompleted(): void {
  try {
    localStorage.setItem(KEYS.onboarding, '1');
  } catch {
    // Ignore storage errors
  }
}

export const DEFAULT_ROUTINES: WorkspaceRoutine[] = [
  {
    id: 'mode-kerja',
    name: 'Mode Kerja',
    apps: [
      { name: 'Chrome', target: 'chrome' },
      { name: 'Spotify', target: 'spotify:' },
    ],
    startFocusMinutes: 25,
    enablePeekGuard: false,
    pinToQuickControls: true,
  },
];

export const DEFAULT_DISTRACTION_KEYWORDS: string[] = [
  'youtube',
  'tiktok',
  'instagram',
  'netflix',
  'facebook',
  'twitter',
  'x.com',
  'reddit',
  'shopee',
  'tokopedia',
];

export const DEFAULT_GLOBAL_SHORTCUTS: GlobalShortcutsConfig = {
  toggleIsland: 'Alt+G',
  captureRegion: 'Alt+Shift+S',
  ocrRegion: 'Alt+Shift+O',
  quickAi: 'Alt+Shift+Q',
  pinWindow: 'Alt+Shift+T',
};

export const DEFAULT_SETTINGS: UserSettings = {
  soundEnabled: true,
  calmEyesMode: false,
  autoHideIsland: true,
  islandPosition: 'top_center',
  islandMonitorIndex: null,
  accentTheme: 'lime',
  eyeStyle: 'neo',
  hoverSensitivity: 'normal',
  globalShortcuts: { ...DEFAULT_GLOBAL_SHORTCUTS },
  eyeBreakEnabled: false,
  eyeBreakIntervalMinutes: 20,
  eyeBreakDurationSeconds: 20,
  hydrationEnabled: false,
  hydrationIntervalMinutes: 60,
  airGestureEnabled: true,
  pinchVolumeEnabled: true,
  peekGuardEnabled: false,
  autoPauseOnAway: true,
  autoYieldCameraOnMeeting: true,
  autoSilenceFullscreen: false,
  focusMinutes: 25,
  focusWatchdogEnabled: true,
  distractionKeywords: [...DEFAULT_DISTRACTION_KEYWORDS],
  routines: DEFAULT_ROUTINES.map((r) => ({ ...r, apps: r.apps.map((a) => ({ ...a })) })),
  showRawCamera: false,
  gestureBindings: { ...DEFAULT_GESTURE_BINDINGS },
  aiConfig: {
    provider: 'gemini',
    apiKey: '',
    model: 'gemini-flash-latest',
    tone: 'casual',
  },
};

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyDailyLog(dateKey = getTodayKey()): DailyLog {
  return {
    dateKey,
    activeSeconds: 0,
    gesturesTriggered: 0,
    peekAlertsTriggered: 0,
    focusSessionsCompleted: 0,
    aiCommandsRun: 0,
    recentActions: [],
  };
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const routines = Array.isArray(parsed.routines)
      ? parsed.routines.map((r) => ({
          ...r,
          pinToQuickControls:
            typeof r.pinToQuickControls === 'boolean' ? r.pinToQuickControls : true,
        }))
      : DEFAULT_ROUTINES.map((r) => ({ ...r, apps: r.apps.map((a) => ({ ...a })) }));

    const rawBindings = {
      ...DEFAULT_GESTURE_BINDINGS,
      ...(parsed.gestureBindings ?? {}),
    } as Record<GestureType, string>;

    const sanitizedBindings = { ...DEFAULT_GESTURE_BINDINGS };
    for (const gesture of Object.keys(sanitizedBindings) as GestureType[]) {
      const candidate = rawBindings[gesture];
      if (candidate === 'toggle_camera') {
        sanitizedBindings[gesture] = 'turn_off_camera';
      } else if (candidate === 'toggle_ringlight') {
        sanitizedBindings[gesture] = 'none';
      } else if (candidate === 'run_primary_routine') {
        sanitizedBindings[gesture] = routines[0] ? makeRoutineActionId(routines[0].id) : 'none';
      } else if (candidate && isRoutineActionId(candidate)) {
        const rid = candidate.slice('routine:'.length);
        sanitizedBindings[gesture] = routines.some((r) => r.id === rid)
          ? candidate
          : 'none';
      } else if (candidate && candidate in DAILY_ACTIONS) {
        sanitizedBindings[gesture] = candidate as DailyActionId;
      } else {
        sanitizedBindings[gesture] = 'none';
      }
    }

    const rawPos = parsed.islandPosition;
    const islandPosition: IslandPosition =
      rawPos === 'top_center' || rawPos === 'top_right' || rawPos === 'bottom_center'
        ? rawPos
        : DEFAULT_SETTINGS.islandPosition;

    const rawAccent = parsed.accentTheme;
    const accentTheme: AccentThemeId =
      rawAccent === 'lime' ||
      rawAccent === 'cyan' ||
      rawAccent === 'amber' ||
      rawAccent === 'rose' ||
      rawAccent === 'white'
        ? rawAccent
        : DEFAULT_SETTINGS.accentTheme;

    const rawEyeStyle = parsed.eyeStyle;
    const eyeStyle: EyeStyleId =
      rawEyeStyle === 'neo' || rawEyeStyle === 'pill' || rawEyeStyle === 'visor'
        ? rawEyeStyle
        : DEFAULT_SETTINGS.eyeStyle;

    const clampInt = (val: unknown, fallback: number, min: number, max: number) =>
      typeof val === 'number' && Number.isFinite(val)
        ? Math.max(min, Math.min(max, Math.round(val)))
        : fallback;

    const eyeBreakEnabled =
      typeof parsed.eyeBreakEnabled === 'boolean'
        ? parsed.eyeBreakEnabled
        : DEFAULT_SETTINGS.eyeBreakEnabled;
    const eyeBreakIntervalMinutes = clampInt(
      parsed.eyeBreakIntervalMinutes,
      DEFAULT_SETTINGS.eyeBreakIntervalMinutes,
      5,
      120
    );
    const eyeBreakDurationSeconds = clampInt(
      parsed.eyeBreakDurationSeconds,
      DEFAULT_SETTINGS.eyeBreakDurationSeconds,
      10,
      120
    );
    const hydrationEnabled =
      typeof parsed.hydrationEnabled === 'boolean'
        ? parsed.hydrationEnabled
        : DEFAULT_SETTINGS.hydrationEnabled;
    const hydrationIntervalMinutes = clampInt(
      parsed.hydrationIntervalMinutes,
      DEFAULT_SETTINGS.hydrationIntervalMinutes,
      15,
      180
    );

    const rawHover = parsed.hoverSensitivity;
    const hoverSensitivity: HoverSensitivity =
      rawHover === 'fast' || rawHover === 'normal' || rawHover === 'relaxed'
        ? rawHover
        : DEFAULT_SETTINGS.hoverSensitivity;

    const islandMonitorIndex =
      typeof parsed.islandMonitorIndex === 'number' &&
      Number.isInteger(parsed.islandMonitorIndex) &&
      parsed.islandMonitorIndex >= 0
        ? parsed.islandMonitorIndex
        : null;

    const rawTone = parsed.aiConfig?.tone;
    const sanitizedTone: AiToneId =
      rawTone === 'casual' || rawTone === 'concise' || rawTone === 'professional'
        ? rawTone
        : 'casual';

    const mergedAi = {
      ...DEFAULT_SETTINGS.aiConfig,
      ...(parsed.aiConfig ?? {}),
      tone: sanitizedTone,
    };

    const sanitizeKey = (val: unknown, fallback: string) =>
      typeof val === 'string' ? val.trim().slice(0, 32) : fallback;

    const globalShortcuts: GlobalShortcutsConfig = {
      toggleIsland: sanitizeKey(
        parsed.globalShortcuts?.toggleIsland,
        DEFAULT_GLOBAL_SHORTCUTS.toggleIsland
      ),
      captureRegion: sanitizeKey(
        parsed.globalShortcuts?.captureRegion,
        DEFAULT_GLOBAL_SHORTCUTS.captureRegion
      ),
      ocrRegion: sanitizeKey(
        parsed.globalShortcuts?.ocrRegion,
        DEFAULT_GLOBAL_SHORTCUTS.ocrRegion
      ),
      quickAi: sanitizeKey(parsed.globalShortcuts?.quickAi, DEFAULT_GLOBAL_SHORTCUTS.quickAi),
      pinWindow: sanitizeKey(
        parsed.globalShortcuts?.pinWindow,
        DEFAULT_GLOBAL_SHORTCUTS.pinWindow
      ),
    };
    if (
      mergedAi.provider === 'gemini' &&
      (mergedAi.model === 'gemini-4-karbon' ||
        mergedAi.model === 'gemini-3.8-flash' ||
        !mergedAi.model.trim())
    ) {
      mergedAi.model = 'gemini-flash-latest';
    }

    const distractionKeywords =
      Array.isArray(parsed.distractionKeywords) && parsed.distractionKeywords.length > 0
        ? parsed.distractionKeywords
        : [...DEFAULT_DISTRACTION_KEYWORDS];

    const autoYieldCameraOnMeeting =
      typeof parsed.autoYieldCameraOnMeeting === 'boolean'
        ? parsed.autoYieldCameraOnMeeting
        : DEFAULT_SETTINGS.autoYieldCameraOnMeeting;

    const autoSilenceFullscreen =
      typeof parsed.autoSilenceFullscreen === 'boolean'
        ? parsed.autoSilenceFullscreen
        : DEFAULT_SETTINGS.autoSilenceFullscreen;

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      islandPosition,
      islandMonitorIndex,
      accentTheme,
      eyeStyle,
      hoverSensitivity,
      globalShortcuts,
      eyeBreakEnabled,
      eyeBreakIntervalMinutes,
      eyeBreakDurationSeconds,
      hydrationEnabled,
      hydrationIntervalMinutes,
      autoYieldCameraOnMeeting,
      autoSilenceFullscreen,
      routines,
      distractionKeywords,
      gestureBindings: sanitizedBindings,
      aiConfig: mergedAi,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadTodayLog(): DailyLog {
  try {
    const raw = localStorage.getItem(KEYS.logs);
    if (!raw) return createEmptyDailyLog();
    const all = JSON.parse(raw) as Record<string, DailyLog>;
    const key = getTodayKey();
    return all[key] ?? createEmptyDailyLog(key);
  } catch {
    return createEmptyDailyLog();
  }
}

export function loadRecentLogs(days = 14): DailyLog[] {
  try {
    const raw = localStorage.getItem(KEYS.logs);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, DailyLog>;
    return Object.keys(all)
      .sort()
      .slice(-Math.max(1, days))
      .map((k) => all[k])
      .filter((log): log is DailyLog => Boolean(log && typeof log.dateKey === 'string'));
  } catch {
    return [];
  }
}

export function saveTodayLog(log: DailyLog): void {
  try {
    const raw = localStorage.getItem(KEYS.logs);
    const all = raw ? (JSON.parse(raw) as Record<string, DailyLog>) : {};
    all[log.dateKey] = log;
    const keys = Object.keys(all).sort().slice(-14);
    const trimmed: Record<string, DailyLog> = {};
    for (const k of keys) trimmed[k] = all[k];
    localStorage.setItem(KEYS.logs, JSON.stringify(trimmed));
  } catch {
    // Ignore
  }
}

export function clearAllLogs(): void {
  try {
    localStorage.removeItem(KEYS.logs);
  } catch {
    // Ignore
  }
}

export function loadShelf(): ShelfItem[] {
  try {
    const raw = localStorage.getItem(KEYS.shelf);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShelfItem[]) : [];
  } catch {
    return [];
  }
}

export function saveShelf(items: ShelfItem[]): void {
  try {
    localStorage.setItem(KEYS.shelf, JSON.stringify(items.slice(0, 12)));
  } catch {
    // Ignore
  }
}

export const DEFAULT_TOOLS_STATE: ToolsWorkspaceState = {
  scratchpad: '',
  checklist: [],
  snippets: [],
  recentColors: [],
  reminders: [],
  clipboardHistory: [],
  clipboardPaused: false,
};

export function loadToolsState(): ToolsWorkspaceState {
  try {
    const raw = localStorage.getItem(KEYS.tools);
    if (!raw) return { ...DEFAULT_TOOLS_STATE };
    const parsed = JSON.parse(raw) as Partial<ToolsWorkspaceState>;

    const checklist: ChecklistItem[] = Array.isArray(parsed.checklist)
      ? parsed.checklist
          .filter((c): c is ChecklistItem => Boolean(c && typeof c.id === 'string' && typeof c.text === 'string'))
          .map((c) => ({ id: c.id, text: c.text, done: Boolean(c.done) }))
          .slice(0, 20)
      : [];

    const snippets: QuickSnippet[] = Array.isArray(parsed.snippets)
      ? parsed.snippets
          .filter(
            (s): s is QuickSnippet =>
              Boolean(s && typeof s.id === 'string' && typeof s.label === 'string' && typeof s.content === 'string')
          )
          .slice(0, 20)
      : [];

    const recentColors: string[] = Array.isArray(parsed.recentColors)
      ? parsed.recentColors.filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)).slice(0, 8)
      : [];

    const reminders: ClockReminder[] = Array.isArray(parsed.reminders)
      ? parsed.reminders
          .filter(
            (r): r is ClockReminder =>
              Boolean(r && typeof r.id === 'string' && typeof r.timeHHMM === 'string' && typeof r.label === 'string')
          )
          .map((r) => ({
            id: r.id,
            timeHHMM: r.timeHHMM,
            label: r.label,
            enabled: typeof r.enabled === 'boolean' ? r.enabled : true,
            firedDateKey: typeof r.firedDateKey === 'string' ? r.firedDateKey : undefined,
          }))
          .slice(0, 12)
      : [];

    const clipboardHistory: ClipboardEntry[] = Array.isArray(parsed.clipboardHistory)
      ? parsed.clipboardHistory
          .filter(
            (c): c is ClipboardEntry =>
              Boolean(c && typeof c.id === 'string' && typeof c.text === 'string' && c.text.trim())
          )
          .map((c) => ({
            id: c.id,
            text: c.text.slice(0, 2000),
            pinned: Boolean(c.pinned),
            createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
          }))
          .slice(0, 20)
      : [];

    return {
      scratchpad: typeof parsed.scratchpad === 'string' ? parsed.scratchpad : '',
      checklist,
      snippets,
      recentColors,
      reminders,
      clipboardHistory,
      clipboardPaused: Boolean(parsed.clipboardPaused),
    };
  } catch {
    return { ...DEFAULT_TOOLS_STATE };
  }
}

export function saveToolsState(state: ToolsWorkspaceState): void {
  try {
    const capped: ToolsWorkspaceState = {
      scratchpad: state.scratchpad.slice(0, 6000),
      checklist: state.checklist.slice(0, 20),
      snippets: state.snippets.slice(0, 20),
      recentColors: state.recentColors.slice(0, 8),
      reminders: state.reminders.slice(0, 12),
      clipboardHistory: (state.clipboardHistory ?? [])
        .map((c) => ({ ...c, text: c.text.slice(0, 2000) }))
        .slice(0, 20),
      clipboardPaused: Boolean(state.clipboardPaused),
    };
    localStorage.setItem(KEYS.tools, JSON.stringify(capped));
  } catch {
    // Ignore storage errors
  }
}

export interface GestryBackupPayload {
  version: number;
  exportedAt: string;
  settings: UserSettings;
  toolsState: ToolsWorkspaceState;
}

export function createBackupJson(settings: UserSettings, toolsState: ToolsWorkspaceState): string {
  const payload: GestryBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    toolsState,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(
  raw: string
): { settings: UserSettings; toolsState: ToolsWorkspaceState } | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GestryBackupPayload>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings || !parsed.toolsState) {
      return null;
    }
    const prevSettings = localStorage.getItem(KEYS.settings);
    const prevTools = localStorage.getItem(KEYS.tools);
    localStorage.setItem(KEYS.settings, JSON.stringify(parsed.settings));
    localStorage.setItem(KEYS.tools, JSON.stringify(parsed.toolsState));
    const sanitizedSettings = loadSettings();
    const sanitizedTools = loadToolsState();
    if (prevSettings === null) localStorage.removeItem(KEYS.settings);
    else localStorage.setItem(KEYS.settings, prevSettings);
    if (prevTools === null) localStorage.removeItem(KEYS.tools);
    else localStorage.setItem(KEYS.tools, prevTools);
    return { settings: sanitizedSettings, toolsState: sanitizedTools };
  } catch {
    return null;
  }
}
