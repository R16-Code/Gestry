import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AiAssistantView } from './components/AiAssistantView';
import { DailyHome } from './components/DailyHome';
import { DynamicIsland } from './components/DynamicIsland';
import { GesturesView } from './components/GesturesView';
import { HistoryView } from './components/HistoryView';
import {
  CameraIcon,
  CameraOffIcon,
  ClockIcon,
  GestryLogoMark,
  GridIcon,
  HandWaveIcon,
  LayersIcon,
  SlidersIcon,
  SparkIcon,
  VolumeIcon,
  VolumeMuteIcon,
  WrenchIcon,
} from './components/Icons';
import { PeekGuardCurtain } from './components/PeekGuardCurtain';
import { OnboardingModal } from './components/OnboardingModal';
import { RoutinesView } from './components/RoutinesView';
import { SettingsView } from './components/SettingsView';
import { ToolsView } from './components/ToolsView';
import {
  DEFAULT_GESTURE_BINDINGS,
  getRoutineIdFromAction,
  isRoutineActionId,
  resolveActionMeta,
} from './core/actions';
import { runAiCommand } from './core/aiAssistant';
import { GESTURE_LABELS, GestureRecognizer } from './core/gestureRecognizer';
import {
  playFocusDone,
  playGestureChime,
  playPeekAlertChime,
} from './core/soundSynth';
import { createThumbnailDataUrl } from './core/thumbnail';
import { checkForGitHubUpdate, loadCachedUpdateCheck, type UpdateCheckResult } from './core/updater';
import {
  clearAllLogs,
  createBackupJson,
  createEmptyDailyLog,
  getTodayKey,
  hasCompletedOnboarding,
  loadRecentLogs,
  loadSettings,
  loadShelf,
  loadTodayLog,
  loadToolsState,
  markOnboardingCompleted,
  parseBackupJson,
  saveSettings,
  saveShelf,
  saveTodayLog,
  saveToolsState,
} from './core/storage';
import type {
  AiChatMessage,
  AiCommandResult,
  AiCommandStep,
  AiConfig,
  AppView,
  CameraStatus,
  CompanionState,
  DailyActionId,
  DailyLog,
  GestureEvent,
  GestureHoldPreview,
  GestureType,
  IslandEvent,
  MonitorInfo,
  ShelfItem,
  SpotifyTrack,
  SystemStatusSummary,
  ToolsWorkspaceState,
  UserSettings,
  VisionSample,
} from './core/types';
import { VisionEngine } from './core/visionEngine';
import {
  captureRegionToShelf,
  captureScreenshotToShelf,
  controlWindowsMedia,
  copyFileToClipboard,
  emitIslandState,
  ocrScreenRegion,
  getClipboardUpdate,
  getDashboardVisible,
  getIslandVisible,
  getKeepAwake,
  getWindowsMediaSession,
  getWindowsSystemPulse,
  getWindowsVolume,
  hideDashboardWindow,
  isTauriRuntime,
  launchAppTarget,
  launchWorkspaceRoutine,
  listInstalledApps,
  listMonitors,
  listenColorHover,
  listenDashboardVisibility,
  listenGlobalShortcut,
  listenIslandAction,
  listenIslandReady,
  listenIslandVisibility,
  openExternalTarget,
  pickScreenColor,
  scrollWindowsOS,
  setGlobalShortcuts,
  setIslandVisibleWindow,
  setKeepAwake,
  setWindowsVolume,
  showDashboardWindow,
  toggleIslandWindow,
  togglePinActiveWindow,
  toggleWindowsMute,
  unpinAllWindows,
  writeClipboardText,
  type InstalledApp,
  type IslandStatePayload,
  type WindowsMediaInfo,
} from './platform/tauriBridge';
import { platformAdapter } from './platform/webAdapter';

function detectMediaSource(sourceApp: string, title: string, artist: string): string {
  const combined = `${sourceApp} ${title} ${artist}`.toLowerCase();
  if (combined.includes('spotify')) return 'SPOTIFY';
  if (combined.includes('youtube')) return 'YOUTUBE';
  if (combined.includes('netflix')) return 'NETFLIX';
  if (combined.includes('twitch')) return 'TWITCH';
  if (combined.includes('disney')) return 'DISNEY+';
  if (combined.includes('prime video') || combined.includes('primevideo')) return 'PRIME VIDEO';
  if (combined.includes('soundcloud')) return 'SOUNDCLOUD';
  if (combined.includes('apple music') || combined.includes('itunes')) return 'APPLE MUSIC';
  if (combined.includes('vlc')) return 'VLC';
  if (
    combined.includes('mpv') ||
    combined.includes('potplayer') ||
    combined.includes('mpc-hc') ||
    combined.includes('zunevideo') ||
    combined.includes('media player')
  ) {
    return 'VIDEO PLAYER';
  }
  const appLower = sourceApp.toLowerCase();
  if (appLower.includes('chrome')) return 'CHROME';
  if (appLower.includes('msedge') || appLower.includes('edge')) return 'EDGE';
  if (appLower.includes('firefox')) return 'FIREFOX';
  if (appLower.includes('brave')) return 'BRAVE';
  if (appLower.includes('opera')) return 'OPERA';
  const cleaned = sourceApp
    .replace(/\.exe$/i, '')
    .split(/[!\\/]/)
    .pop()
    ?.trim();
  if (cleaned) return cleaned.slice(0, 14).toUpperCase();
  return 'MEDIA';
}

function isMeetingWindowTitle(rawTitle: string): boolean {
  const clean = rawTitle.trim().toLowerCase();
  if (!clean || clean.includes('gestry')) return false;
  if (
    clean.includes('zoom meeting') ||
    clean.includes('zoom workplace') ||
    clean.includes('zoom webinar') ||
    clean.includes('google meet') ||
    clean.startsWith('meet - ') ||
    clean.includes(' · google meet') ||
    clean.includes('microsoft teams') ||
    clean.includes('obs studio') ||
    /\bobs\s+\d+\./i.test(clean) ||
    clean.includes('webex') ||
    clean.includes('jitsi meet') ||
    clean.includes('streamlabs') ||
    clean.includes('nvidia broadcast') ||
    clean.includes('camo studio') ||
    clean.includes('loom')
  ) {
    return true;
  }
  return false;
}

export default function App() {
  const inTauri = isTauriRuntime();
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [todayLog, setTodayLog] = useState<DailyLog>(() => loadTodayLog());
  const [shelfItems, setShelfItems] = useState<ShelfItem[]>(() => loadShelf());
  const [toolsState, setToolsState] = useState<ToolsWorkspaceState>(() => loadToolsState());
  const [keepAwakeEnabled, setKeepAwakeEnabled] = useState(false);
  const [livePickingColor, setLivePickingColor] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [showOnboarding, setShowOnboarding] = useState(() => !hasCompletedOnboarding());

  // Camera & vision state
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('off');
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [latestSample, setLatestSample] = useState<VisionSample | null>(null);
  const [handDetected, setHandDetected] = useState(false);
  const [isAway, setIsAway] = useState(false);

  // Interactive expression & gaze
  const [previewMood, setPreviewMood] = useState<CompanionState | null>(null);
  const [pointerGaze, setPointerGaze] = useState({ x: 0, y: 0 });
  const [liveGaze, setLiveGaze] = useState({ x: 0, y: 0 });
  const [peekDirection, setPeekDirection] = useState(1);

  // Peek Guard & Signature OS Features
  const [peekCurtainOpen, setPeekCurtainOpen] = useState(false);
  const [peekIsSimulation, setPeekIsSimulation] = useState(false);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [islandVisible, setIslandVisible] = useState(true);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(() => loadCachedUpdateCheck());
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [focusDistracted, setFocusDistracted] = useState(false);

  // Focus Timer
  const [focusActive, setFocusActive] = useState(false);
  const [focusSessionActive, setFocusSessionActive] = useState(false);
  const [focusRemainingSec, setFocusRemainingSec] = useState(() => loadSettings().focusMinutes * 60);
  const [eyeBreakRemainingSec, setEyeBreakRemainingSec] = useState(0);

  // Windows SMTC Media & Volume
  const [winMedia, setWinMedia] = useState<WindowsMediaInfo | null>(null);
  const [volumePercent, setVolumePercent] = useState(70);
  const [volumeOverlay, setVolumeOverlay] = useState<number | null>(null);
  const [lastGesture, setLastGesture] = useState<GestureEvent | null>(null);
  const [holdPreview, setHoldPreview] = useState<GestureHoldPreview>({ type: null, progress: 0 });

  // AI Assistant state
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [lastAiResult, setLastAiResult] = useState<AiCommandResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pendingAiContext, setPendingAiContext] = useState<{
    id: number;
    source: 'Clipboard' | 'OCR Layar';
    text: string;
  } | null>(null);
  const [islandEvent, setIslandEvent] = useState<IslandEvent | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatusSummary>({
    batteryPercent: null,
    isCharging: false,
    audioDeviceName: '',
    audioIsWireless: false,
    wifiConnected: false,
    wifiSsid: '',
    volumePercent: null,
    audioMuted: false,
    ramUsedPercent: null,
    ramUsedGb: null,
    ramTotalGb: null,
    cpuPercent: null,
    netDownKbps: null,
    netUpKbps: null,
  });

  // Refs for persistent camera loop
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mainPaneRef = useRef<HTMLElement | null>(null);
  const visionRef = useRef<VisionEngine | null>(null);
  const gestureRecognizerRef = useRef(new GestureRecognizer());
  const settingsRef = useRef(settings);
  const isPausedRef = useRef(isPaused);
  const peekDismissedUntilRef = useRef(0);
  const multiFaceSinceRef = useRef<number | null>(null);
  const zeroFaceSinceRef = useRef<number | null>(null);
  const autoPausedByAwayRef = useRef(false);
  const gestureBannerTimerRef = useRef<number | null>(null);
  const volumeBannerTimerRef = useRef<number | null>(null);
  const islandEventTimerRef = useRef<number | null>(null);
  const volumePercentRef = useRef(volumePercent);
  const isAudioPlayingRef = useRef(false);
  const winMediaRef = useRef<WindowsMediaInfo | null>(winMedia);
  const aiMessagesRef = useRef<AiChatMessage[]>(aiMessages);
  const cameraControlRef = useRef<{
    status: CameraStatus;
    start: () => void;
    stop: (reason?: 'user' | 'auto_yield') => void;
  }>({ status: 'off', start: () => {}, stop: () => {} });
  const lastSmtcKeyRef = useRef('');
  const lastSmtcPlayingRef = useRef<boolean | null>(null);
  const lastOsVolumeSyncRef = useRef(0);
  const focusActiveRef = useRef(focusActive);
  const prevAudioDeviceRef = useRef<string | null>(null);
  const prevWifiKeyRef = useRef<string | null>(null);
  const prevOsVolumeRef = useRef<number | null>(null);
  const lastSelfVolumeSetAtRef = useRef(0);
  const prevChargingRef = useRef<boolean | null>(null);
  const lowBatteryAlertedRef = useRef(false);
  const wasDistractedRef = useRef(false);
  const lastWatchdogChimeRef = useRef(0);

  const smtcActive = Boolean(inTauri && winMedia?.active && winMedia.title.trim());
  const smtcSourceApp = winMedia?.sourceApp ?? '';
  const smtcTitle = winMedia?.title ?? '';
  const smtcArtist = winMedia?.artist ?? '';
  const smtcAlbum = winMedia?.album ?? '';
  const smtcDurationSec = winMedia?.durationSec ?? 0;
  const smtcThumb = winMedia?.thumbnailDataUrl ?? undefined;
  const liveSourceLabel = smtcActive
    ? detectMediaSource(smtcSourceApp, smtcTitle, smtcArtist)
    : 'MEDIA';
  const currentTrack: SpotifyTrack | null = useMemo(() => {
    if (!smtcActive) return null;
    return {
      id: `smtc:${smtcSourceApp || 'windows'}`,
      title: smtcTitle,
      artist: smtcArtist.trim() || liveSourceLabel,
      album: smtcAlbum.trim(),
      sourceLabel: liveSourceLabel,
      durationSec: Math.max(1, smtcDurationSec || 180),
      thumbnailUrl: smtcThumb,
    };
  }, [
    smtcActive,
    smtcSourceApp,
    smtcTitle,
    smtcArtist,
    smtcAlbum,
    smtcDurationSec,
    smtcThumb,
    liveSourceLabel,
  ]);
  const recentAiMessages = useMemo(() => aiMessages.slice(-4), [aiMessages]);
  const recentLogs = useMemo(() => loadRecentLogs(14), [todayLog]);
  const routinesSummary = useMemo(
    () => settings.routines.map((r) => ({ id: r.id, name: r.name, appCount: r.apps.length })),
    [settings.routines]
  );
  const effectiveAudioPlaying = Boolean(smtcActive && winMedia?.isPlaying);
  const effectiveTrackProgressSec =
    smtcActive && winMedia ? winMedia.positionSec : 0;

  settingsRef.current = settings;
  isPausedRef.current = isPaused;
  volumePercentRef.current = volumePercent;
  isAudioPlayingRef.current = effectiveAudioPlaying;
  winMediaRef.current = winMedia;
  aiMessagesRef.current = aiMessages;
  focusActiveRef.current = focusActive;

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    document.documentElement.dataset.accent = settings.accentTheme || 'lime';
  }, [settings.accentTheme]);

  useEffect(() => {
    saveTodayLog(todayLog);
  }, [todayLog]);

  useEffect(() => {
    saveShelf(shelfItems);
  }, [shelfItems]);

  useEffect(() => {
    saveToolsState(toolsState);
  }, [toolsState]);

  const toolsStateRef = useRef(toolsState);
  toolsStateRef.current = toolsState;
  const colorPickerBusyRef = useRef(false);
  const keepAwakeEnabledRef = useRef(keepAwakeEnabled);
  keepAwakeEnabledRef.current = keepAwakeEnabled;
  const lastClipSeqRef = useRef(0);
  const screenshotBusyRef = useRef(false);
  const ocrBusyRef = useRef(false);
  const eyeBreakElapsedRef = useRef(0);
  const hydrationElapsedRef = useRef(0);
  const isAwayRef = useRef(false);
  const dashboardVisibleRef = useRef(!inTauri);
  const islandVisibleRef = useRef(islandVisible);
  islandVisibleRef.current = islandVisible;
  const islandInteractiveRef = useRef(false);
  const onBatteryRef = useRef(false);
  const fullscreenSilencedRef = useRef(false);
  const islandWasVisibleBeforeFullscreenRef = useRef(false);
  const autoYieldedCameraRef = useRef(false);
  const nonMeetingSinceRef = useRef<number | null>(null);
  const pendingActiveSecRef = useRef(0);
  const lastEmittedPayloadRef = useRef<IslandStatePayload | null>(null);

  useEffect(() => {
    if (!inTauri || settings.autoSilenceFullscreen || !fullscreenSilencedRef.current) return;
    fullscreenSilencedRef.current = false;
    if (islandWasVisibleBeforeFullscreenRef.current) {
      islandWasVisibleBeforeFullscreenRef.current = false;
      setIslandVisibleWindow(true).then((vis) => {
        if (typeof vis === 'boolean') setIslandVisible(vis);
      });
    }
  }, [inTauri, settings.autoSilenceFullscreen]);

  useEffect(() => {
    if (!inTauri) return;
    getIslandVisible().then(setIslandVisible);
    getDashboardVisible().then((vis) => {
      dashboardVisibleRef.current = vis;
    });
    let unlistenVis: (() => void) | undefined;
    let unlistenDashVis: (() => void) | undefined;
    listenIslandVisibility(setIslandVisible).then((fn) => {
      unlistenVis = fn;
    });
    listenDashboardVisibility((vis) => {
      dashboardVisibleRef.current = vis;
      if (vis && pendingActiveSecRef.current > 0) {
        const flush = pendingActiveSecRef.current;
        pendingActiveSecRef.current = 0;
        setTodayLog((prev) => ({ ...prev, activeSeconds: prev.activeSeconds + flush }));
      }
    }).then((fn) => {
      unlistenDashVis = fn;
    });
    return () => {
      unlistenVis?.();
      unlistenDashVis?.();
    };
  }, [inTauri]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      visionRef.current?.dispose();
      if (gestureBannerTimerRef.current) window.clearTimeout(gestureBannerTimerRef.current);
      if (volumeBannerTimerRef.current) window.clearTimeout(volumeBannerTimerRef.current);
      if (islandEventTimerRef.current) window.clearTimeout(islandEventTimerRef.current);
    };
  }, []);

  const pushIslandEvent = useCallback(
    (label: string, tone: IslandEvent['tone'] = 'volt', durationMs = 2800) => {
      setIslandEvent({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        tone,
        timestamp: Date.now(),
      });
      if (islandEventTimerRef.current) window.clearTimeout(islandEventTimerRef.current);
      islandEventTimerRef.current = window.setTimeout(() => setIslandEvent(null), durationMs);
    },
    []
  );

  // Check clock reminders every 5 seconds and fire Dynamic Island alert when HH:MM matches
  useEffect(() => {
    const checkReminders = () => {
      const state = toolsStateRef.current;
      if (state.reminders.length === 0) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = getTodayKey();
      const due = state.reminders.filter(
        (r) => r.enabled && r.timeHHMM === hhmm && r.firedDateKey !== todayKey
      );
      if (due.length === 0) return;

      const dueIds = new Set(due.map((r) => r.id));
      setToolsState((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          dueIds.has(r.id) ? { ...r, firedDateKey: todayKey } : r
        ),
      }));

      const firstDue = due[0];
      pushIslandEvent(`PENGINGAT · ${firstDue.label.toUpperCase()}`, 'volt', 6500);
      if (settingsRef.current.soundEnabled && !fullscreenSilencedRef.current) playFocusDone();
      setTodayLog((prev) => ({
        ...prev,
        recentActions: [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `Pengingat ${firstDue.timeHHMM}`,
            detail: firstDue.label,
            timestamp: Date.now(),
          },
          ...prev.recentActions,
        ].slice(0, 20),
      }));
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 5000);
    return () => window.clearInterval(id);
  }, [pushIslandEvent]);

  // Keep Awake initial sync + Native Win32 color picker live hover stream
  useEffect(() => {
    if (!inTauri) return;
    getKeepAwake().then(setKeepAwakeEnabled);
    let unlistenColor: (() => void) | undefined;
    listenColorHover((hex) => setLivePickingColor(hex)).then((fn) => {
      unlistenColor = fn;
    });
    return () => {
      unlistenColor?.();
    };
  }, [inTauri]);

  const handleToggleKeepAwake = useCallback(async () => {
    const next = !keepAwakeEnabledRef.current;
    const actual = inTauri ? await setKeepAwake(next) : next;
    setKeepAwakeEnabled(actual);
    pushIslandEvent(
      actual ? 'KEEP AWAKE AKTIF · LAYAR NYALA' : 'KEEP AWAKE MATI',
      actual ? 'good' : 'warn',
      2800
    );
  }, [inTauri, pushIslandEvent]);

  const handleToggleMute = useCallback(async () => {
    if (!inTauri) {
      setSystemStatus((prev) => {
        const nextMuted = !prev.audioMuted;
        pushIslandEvent(nextMuted ? 'AUDIO DIBISUKAN' : 'AUDIO AKTIF', nextMuted ? 'warn' : 'good', 2000);
        return { ...prev, audioMuted: nextMuted };
      });
      return;
    }
    const nextMuted = await toggleWindowsMute();
    if (nextMuted !== null) {
      setSystemStatus((prev) => ({ ...prev, audioMuted: nextMuted }));
      pushIslandEvent(nextMuted ? 'AUDIO DIBISUKAN' : 'AUDIO AKTIF', nextMuted ? 'warn' : 'good', 2000);
    }
  }, [inTauri, pushIslandEvent]);

  const refreshMonitors = useCallback(() => {
    if (!inTauri) return;
    listMonitors().then(setMonitors);
  }, [inTauri]);

  const handleCheckUpdate = useCallback(
    async (force = true) => {
      setCheckingUpdate(true);
      const res = await checkForGitHubUpdate(force);
      setUpdateInfo(res);
      setCheckingUpdate(false);
      if (res.status === 'update_available' && res.latestVersion) {
        pushIslandEvent(`UPDATE TERSEDIA · v${res.latestVersion}`, 'volt', 4500);
      } else if (force && res.status === 'up_to_date') {
        pushIslandEvent('GESTRY SUDAH VERSI TERBARU', 'good', 2600);
      }
    },
    [pushIslandEvent]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      checkForGitHubUpdate(false).then((res) => {
        setUpdateInfo(res);
        if (res.status === 'update_available' && res.latestVersion) {
          pushIslandEvent(`UPDATE TERSEDIA · v${res.latestVersion}`, 'volt', 4500);
        }
      });
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [pushIslandEvent]);

  const handleWriteClipboardText = useCallback(
    async (text: string) => {
      if (inTauri) {
        const seq = await writeClipboardText(text);
        if (typeof seq === 'number' && seq > 0) {
          lastClipSeqRef.current = seq;
          return;
        }
      }
      navigator.clipboard?.writeText(text).catch(() => {});
    },
    [inTauri]
  );

  const handleReadClipboardForAi = useCallback(async (): Promise<string | null> => {
    if (inTauri) {
      const update = await getClipboardUpdate(0);
      if (update?.text?.trim()) return update.text.trim();
    }
    try {
      const txt = await navigator.clipboard?.readText();
      return txt?.trim() || null;
    } catch {
      return null;
    }
  }, [inTauri]);

  const handleCaptureOcrForAi = useCallback(async (): Promise<string | null> => {
    if (!inTauri || ocrBusyRef.current) return null;
    ocrBusyRef.current = true;
    pushIslandEvent('PILIH AREA OCR UNTUK AI...', 'volt', 2200);
    try {
      const text = await ocrScreenRegion(settingsRef.current.islandMonitorIndex);
      if (!text || !text.trim()) {
        pushIslandEvent(text === null ? 'OCR DIBATALKAN' : 'TIDAK ADA TEKS TERBACA', 'warn', 2000);
        return null;
      }
      if (settingsRef.current.soundEnabled) playGestureChime();
      pushIslandEvent('TEKS OCR DILAMPIRKAN KE AI', 'good', 2400);
      return text.trim();
    } finally {
      ocrBusyRef.current = false;
    }
  }, [inTauri, pushIslandEvent]);

  const handleCaptureScreenshot = useCallback(async () => {
    if (!inTauri) {
      pushIslandEvent('CAPTURE HANYA DI APLIKASI DESKTOP', 'warn', 2400);
      return;
    }
    if (screenshotBusyRef.current) return;
    screenshotBusyRef.current = true;
    try {
      const info = await captureScreenshotToShelf(settingsRef.current.islandMonitorIndex);
      if (!info) {
        pushIslandEvent('GAGAL MENANGKAP LAYAR', 'danger', 2600);
        return;
      }
      const copiedToClipboard = await copyFileToClipboard(info.path);
      const previewUrl =
        info.isImage && info.previewDataUrl
          ? await createThumbnailDataUrl(info.previewDataUrl)
          : undefined;
      setShelfItems((prev) =>
        [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'image' as const,
            title: info.name,
            content: info.path,
            filePath: info.path,
            previewUrl,
            sizeLabel: info.sizeLabel,
            createdAt: Date.now(),
          },
          ...prev,
        ].slice(0, 12)
      );
      if (settingsRef.current.soundEnabled) playGestureChime();
      setTodayLog((prev) => ({
        ...prev,
        recentActions: [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: 'Quick Capture',
            detail: copiedToClipboard
              ? `Disimpan ke Shelf & disalin (${info.name})`
              : `Screenshot disimpan ke Shelf (${info.name})`,
            timestamp: Date.now(),
          },
          ...prev.recentActions,
        ].slice(0, 20),
      }));
      pushIslandEvent(
        copiedToClipboard ? 'SCREENSHOT DISALIN & MASUK SHELF' : 'SCREENSHOT MASUK SHELF',
        'good',
        3200
      );
    } finally {
      screenshotBusyRef.current = false;
    }
  }, [inTauri, pushIslandEvent]);

  const handleCaptureRegion = useCallback(async () => {
    if (!inTauri) {
      pushIslandEvent('CAPTURE AREA HANYA DI DESKTOP', 'warn', 2400);
      return;
    }
    if (screenshotBusyRef.current) return;
    screenshotBusyRef.current = true;
    pushIslandEvent('PILIH AREA LAYAR...', 'volt', 2200);
    try {
      const captured = await captureRegionToShelf(settingsRef.current.islandMonitorIndex);
      if (!captured) {
        pushIslandEvent('CAPTURE AREA DIBATALKAN', 'warn', 2000);
        return;
      }
      const copiedToClipboard = await copyFileToClipboard(captured.path);
      const previewUrl =
        captured.isImage && captured.previewDataUrl
          ? await createThumbnailDataUrl(captured.previewDataUrl)
          : undefined;
      const nextItem: ShelfItem = {
        id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'image' as const,
        title: captured.name,
        content: captured.path,
        filePath: captured.path,
        previewUrl,
        sizeLabel: captured.sizeLabel,
        createdAt: Date.now(),
      };
      setShelfItems((prev) => [nextItem, ...prev].slice(0, 12));
      if (settingsRef.current.soundEnabled) playGestureChime();
      pushIslandEvent(
        copiedToClipboard ? 'AREA TERSIMPAN + SIAP CTRL+V' : 'AREA TERSIMPAN KE SHELF',
        'good',
        2800
      );
    } catch (err) {
      pushIslandEvent(err instanceof Error ? err.message : 'CAPTURE AREA GAGAL', 'warn', 2600);
    } finally {
      screenshotBusyRef.current = false;
    }
  }, [inTauri, pushIslandEvent]);

  const handleRunOcr = useCallback(async () => {
    if (!inTauri) {
      pushIslandEvent('OCR HANYA DI DESKTOP', 'warn', 2400);
      return;
    }
    if (ocrBusyRef.current) return;
    ocrBusyRef.current = true;
    pushIslandEvent('PILIH AREA TEKS (OCR)...', 'volt', 2200);
    try {
      const text = await ocrScreenRegion(settingsRef.current.islandMonitorIndex);
      if (text === null) {
        pushIslandEvent('OCR DIBATALKAN', 'warn', 2000);
        return;
      }
      const cleaned = text.trim();
      if (!cleaned) {
        pushIslandEvent('TIDAK ADA TEKS TERDETEKSI', 'warn', 2400);
        return;
      }
      await handleWriteClipboardText(cleaned);
      setToolsState((prev) => {
        const deduped = prev.clipboardHistory.filter((item) => item.text !== cleaned);
        const entry = {
          id: `ocr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          text: cleaned,
          pinned: false,
          createdAt: Date.now(),
        };
        return {
          ...prev,
          clipboardHistory: [entry, ...deduped].slice(0, 24),
        };
      });
      if (settingsRef.current.soundEnabled) playGestureChime();
      pushIslandEvent('TEKS OCR DISALIN KE CLIPBOARD', 'good', 2800);
    } catch (err) {
      pushIslandEvent(err instanceof Error ? err.message : 'OCR GAGAL', 'warn', 2600);
    } finally {
      ocrBusyRef.current = false;
    }
  }, [handleWriteClipboardText, inTauri, pushIslandEvent]);

  const handleTriggerEyeBreakNow = useCallback(() => {
    eyeBreakElapsedRef.current = 0;
    const duration = Math.max(10, Math.min(120, settings.eyeBreakDurationSeconds || 20));
    setEyeBreakRemainingSec(duration);
    if (settingsRef.current.soundEnabled) playFocusDone();
    pushIslandEvent(`ISTIRAHAT MATA ${duration}d · LIHAT JAUH`, 'volt', 3600);
  }, [pushIslandEvent, settings.eyeBreakDurationSeconds]);

  const handleSkipEyeBreak = useCallback(() => {
    eyeBreakElapsedRef.current = 0;
    setEyeBreakRemainingSec(0);
    pushIslandEvent('ISTIRAHAT MATA DILEWATI', 'warn', 2000);
  }, [pushIslandEvent]);

  const handleTriggerHydrationNow = useCallback(() => {
    hydrationElapsedRef.current = 0;
    if (settingsRef.current.soundEnabled) playGestureChime();
    pushIslandEvent('WAKTUNYA MINUM AIR PUTIH', 'good', 4500);
  }, [pushIslandEvent]);

  const handleExportBackup = useCallback((): string => {
    const json = createBackupJson(settings, toolsState);
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gestry-backup-${getTodayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: caller still receives JSON string
    }
    pushIslandEvent('BACKUP PENGATURAN DIEKSPOR', 'good', 2600);
    return json;
  }, [pushIslandEvent, settings, toolsState]);

  const handleImportBackup = useCallback(
    (rawJson: string): boolean => {
      const parsed = parseBackupJson(rawJson);
      if (!parsed) {
        pushIslandEvent('FILE BACKUP TIDAK VALID', 'warn', 2600);
        return false;
      }
      setSettings(parsed.settings);
      saveSettings(parsed.settings);
      setToolsState(parsed.toolsState);
      saveToolsState(parsed.toolsState);
      eyeBreakElapsedRef.current = 0;
      hydrationElapsedRef.current = 0;
      pushIslandEvent('BACKUP BERHASIL DIPULIHKAN', 'good', 3000);
      return true;
    },
    [pushIslandEvent]
  );

  const handlePickScreenColor = useCallback(async (): Promise<string | null> => {
    if (colorPickerBusyRef.current) return null;
    colorPickerBusyRef.current = true;
    try {
      let picked: string | null = null;
      if (inTauri) {
        pushIslandEvent('ARAHKAN & KLIK KIRI WARNA...', 'volt', 30000);
        picked = await pickScreenColor();
      } else {
        const EyeDropperCtor = (
          window as unknown as {
            EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
          }
        ).EyeDropper;
        if (EyeDropperCtor) {
          const res = await new EyeDropperCtor().open();
          picked = res?.sRGBHex ?? null;
        }
      }
      setLivePickingColor(null);
      if (picked) {
        const hex = picked.toUpperCase();
        navigator.clipboard?.writeText(hex).catch(() => {});
        setToolsState((prev) => ({
          ...prev,
          recentColors: [hex, ...prev.recentColors.filter((c) => c.toUpperCase() !== hex)].slice(0, 8),
        }));
        pushIslandEvent(`WARNA DISALIN · ${hex}`, 'good', 3000);
        if (settingsRef.current.soundEnabled) playGestureChime();
        return hex;
      }
      pushIslandEvent('AMBIL WARNA DIBATALKAN', 'warn', 1800);
      return null;
    } catch {
      setLivePickingColor(null);
      pushIslandEvent('AMBIL WARNA DIBATALKAN', 'warn', 1800);
      return null;
    } finally {
      colorPickerBusyRef.current = false;
    }
  }, [inTauri, pushIslandEvent]);

  // Listen to browser online/offline connectivity events (web fallback)
  useEffect(() => {
    if (inTauri) return;
    const onOffline = () => pushIslandEvent('WI-FI TERPUTUS', 'danger', 3600);
    const onOnline = () => pushIslandEvent('WI-FI TERSAMBUNG', 'good', 3000);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [inTauri, pushIslandEvent]);

  const appendLog = useCallback((title: string, detail: string) => {
    setTodayLog((prev) => ({
      ...prev,
      recentActions: [
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title, detail, timestamp: Date.now() },
        ...prev.recentActions,
      ].slice(0, 20),
    }));
  }, []);

  // Scan Start Menu apps + monitor real Windows TWS Bluetooth, Wi-Fi, Fullscreen & Auto-Yield (Adaptive Polling)
  useEffect(() => {
    if (!inTauri) return;
    let alive = true;
    let timerId: number | null = null;

    listInstalledApps().then((apps) => {
      if (alive) setInstalledApps(apps);
    });
    listMonitors().then((list) => {
      if (alive) setMonitors(list);
    });

    const getNextPulseDelay = () => {
      if (
        islandInteractiveRef.current ||
        dashboardVisibleRef.current ||
        focusActiveRef.current ||
        isAudioPlayingRef.current ||
        cameraControlRef.current.status === 'ready'
      ) {
        return 1500;
      }
      if (fullscreenSilencedRef.current || settingsRef.current.autoSilenceFullscreen) {
        return 2500;
      }
      if (!islandVisibleRef.current) {
        return 5000;
      }
      return onBatteryRef.current ? 4500 : 3500;
    };

    const pollPulse = async () => {
      const pulse = await getWindowsSystemPulse();
      if (!alive || !pulse) return;

      const clipUpd = await getClipboardUpdate(lastClipSeqRef.current);
      if (!alive) return;
      if (clipUpd && clipUpd.seq !== lastClipSeqRef.current) {
        const isFirstSeed = lastClipSeqRef.current === 0;
        lastClipSeqRef.current = clipUpd.seq;
        const trimmed = clipUpd.text.trim();
        if (
          trimmed &&
          (!isFirstSeed || toolsStateRef.current.clipboardHistory.length === 0) &&
          !toolsStateRef.current.clipboardPaused
        ) {
          setToolsState((prev) => {
            const existing = prev.clipboardHistory.find((e) => e.text === clipUpd.text);
            const entry = existing
              ? { ...existing, createdAt: Date.now() }
              : {
                  id: `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                  text: clipUpd.text,
                  pinned: false,
                  createdAt: Date.now(),
                };
            const rest = prev.clipboardHistory.filter((e) => e.text !== clipUpd.text);
            const merged = [entry, ...rest];
            const pinned = merged.filter((e) => e.pinned);
            const unpinned = merged.filter((e) => !e.pinned);
            return {
              ...prev,
              clipboardHistory: [...pinned, ...unpinned].slice(0, 20),
            };
          });
        }
      }

      const nextStatus: SystemStatusSummary = {
        batteryPercent: pulse.batteryPercent ?? null,
        isCharging: Boolean(pulse.isCharging),
        audioDeviceName: pulse.audioDeviceName.trim(),
        audioIsWireless: Boolean(pulse.audioIsWireless),
        wifiConnected: Boolean(pulse.wifiConnected),
        wifiSsid: pulse.wifiSsid.trim(),
        volumePercent: pulse.volumePercent ?? volumePercentRef.current,
        audioMuted: Boolean(pulse.audioMuted),
        ramUsedPercent: pulse.ramUsedPercent ?? null,
        ramUsedGb: pulse.ramUsedGb ?? null,
        ramTotalGb: pulse.ramTotalGb ?? null,
        cpuPercent: pulse.cpuPercent ?? null,
        netDownKbps: pulse.netDownKbps ?? null,
        netUpKbps: pulse.netUpKbps ?? null,
        pinnedWindowTitle: pulse.pinnedWindowTitle?.trim() || '',
      };
      onBatteryRef.current = pulse.batteryPercent !== null && !pulse.isCharging;

      setSystemStatus((prev) =>
        prev.batteryPercent === nextStatus.batteryPercent &&
        prev.isCharging === nextStatus.isCharging &&
        prev.audioDeviceName === nextStatus.audioDeviceName &&
        prev.audioIsWireless === nextStatus.audioIsWireless &&
        prev.wifiConnected === nextStatus.wifiConnected &&
        prev.wifiSsid === nextStatus.wifiSsid &&
        prev.volumePercent === nextStatus.volumePercent &&
        prev.audioMuted === nextStatus.audioMuted &&
        prev.ramUsedPercent === nextStatus.ramUsedPercent &&
        prev.ramUsedGb === nextStatus.ramUsedGb &&
        prev.ramTotalGb === nextStatus.ramTotalGb &&
        prev.cpuPercent === nextStatus.cpuPercent &&
        prev.netDownKbps === nextStatus.netDownKbps &&
        prev.netUpKbps === nextStatus.netUpKbps &&
        prev.pinnedWindowTitle === nextStatus.pinnedWindowTitle
          ? prev
          : nextStatus
      );

      const curSettings = settingsRef.current;

      // 0. Optional Fullscreen Auto-Silence
      const shouldSilenceFullscreen = Boolean(
        curSettings.autoSilenceFullscreen && pulse.isFullscreenActive
      );
      if (shouldSilenceFullscreen && !fullscreenSilencedRef.current) {
        fullscreenSilencedRef.current = true;
        islandWasVisibleBeforeFullscreenRef.current = islandVisibleRef.current;
        if (islandVisibleRef.current) {
          setIslandVisibleWindow(false).then((vis) => {
            if (alive && typeof vis === 'boolean') setIslandVisible(vis);
          });
        }
      } else if (!shouldSilenceFullscreen && fullscreenSilencedRef.current) {
        fullscreenSilencedRef.current = false;
        if (islandWasVisibleBeforeFullscreenRef.current) {
          islandWasVisibleBeforeFullscreenRef.current = false;
          setIslandVisibleWindow(true).then((vis) => {
            if (alive && typeof vis === 'boolean') setIslandVisible(vis);
          });
        }
      }

      // 1. Real TWS / Bluetooth / Speaker audio output alerts
      const rawAudio = pulse.audioDeviceName.trim();
      if (rawAudio) {
        if (prevAudioDeviceRef.current === null) {
          prevAudioDeviceRef.current = rawAudio;
        } else if (prevAudioDeviceRef.current !== rawAudio) {
          prevAudioDeviceRef.current = rawAudio;
          const shortName = rawAudio.replace(/\s+Hands-Free.*$/i, '').slice(0, 24).toUpperCase();
          if (pulse.audioIsWireless) {
            pushIslandEvent(`TWS TERSAMBUNG · ${shortName}`, 'good', 4200);
            if (curSettings.soundEnabled && !fullscreenSilencedRef.current) playGestureChime();
          } else {
            pushIslandEvent(`AUDIO · ${shortName}`, 'warn', 3200);
          }
        }
      }

      // 2. Real Windows Wi-Fi SSID & network alerts
      const wifiKey = pulse.wifiConnected ? pulse.wifiSsid.trim() || 'ONLINE' : 'OFFLINE';
      if (prevWifiKeyRef.current === null) {
        prevWifiKeyRef.current = wifiKey;
      } else if (prevWifiKeyRef.current !== wifiKey) {
        prevWifiKeyRef.current = wifiKey;
        if (pulse.wifiConnected) {
          const label = pulse.wifiSsid.trim()
            ? `WI-FI · ${pulse.wifiSsid.trim().toUpperCase()}`
            : 'WI-FI TERSAMBUNG';
          pushIslandEvent(label, 'good', 3800);
        } else {
          pushIslandEvent('WI-FI TERPUTUS', 'danger', 4500);
        }
      }

      // 3. Keyboard / OS Volume change popup on Dynamic Island
      if (typeof pulse.volumePercent === 'number') {
        const osVol = pulse.volumePercent;
        if (prevOsVolumeRef.current === null) {
          prevOsVolumeRef.current = osVol;
          setVolumePercent(osVol);
        } else if (prevOsVolumeRef.current !== osVol) {
          prevOsVolumeRef.current = osVol;
          if (Date.now() - lastSelfVolumeSetAtRef.current > 950) {
            setVolumePercent(osVol);
            setVolumeOverlay(osVol);
            if (volumeBannerTimerRef.current) window.clearTimeout(volumeBannerTimerRef.current);
            volumeBannerTimerRef.current = window.setTimeout(() => setVolumeOverlay(null), 1800);
          }
        }
      }

      // 4. Laptop Charger & Low Battery alerts
      if (pulse.batteryPercent !== null) {
        const pct = pulse.batteryPercent;
        if (prevChargingRef.current === null) {
          prevChargingRef.current = pulse.isCharging;
        } else if (prevChargingRef.current !== pulse.isCharging) {
          prevChargingRef.current = pulse.isCharging;
          if (pulse.isCharging) {
            lowBatteryAlertedRef.current = false;
            pushIslandEvent(`CHARGER TERSAMBUNG · ${pct}%`, 'good', 3600);
            if (curSettings.soundEnabled && !fullscreenSilencedRef.current) playGestureChime();
          } else {
            pushIslandEvent(`MODE BATERAI · ${pct}%`, 'warn', 3200);
          }
        }
        if (pct <= 20 && !pulse.isCharging) {
          if (!lowBatteryAlertedRef.current) {
            lowBatteryAlertedRef.current = true;
            pushIslandEvent(`BATERAI RENDAH · ${pct}%`, 'danger', 4500);
            if (curSettings.soundEnabled && !fullscreenSilencedRef.current) playPeekAlertChime();
          }
        } else if (pct > 25 || pulse.isCharging) {
          lowBatteryAlertedRef.current = false;
        }
      }

      // 5. Smart Focus Watchdog
      if (focusActiveRef.current && curSettings.focusWatchdogEnabled) {
        const titleLower = pulse.activeWindowTitle.trim().toLowerCase();
        const isDistracting =
          Boolean(titleLower) &&
          !titleLower.includes('gestry') &&
          curSettings.distractionKeywords.some(
            (kw) => kw.trim() && titleLower.includes(kw.trim().toLowerCase())
          );

        if (isDistracting) {
          setFocusDistracted(true);
          const now = Date.now();
          if (!wasDistractedRef.current || now - lastWatchdogChimeRef.current > 12000) {
            if (curSettings.soundEnabled && !fullscreenSilencedRef.current) playPeekAlertChime();
            lastWatchdogChimeRef.current = now;
          }
          wasDistractedRef.current = true;
        } else if (wasDistractedRef.current) {
          wasDistractedRef.current = false;
          setFocusDistracted(false);
          pushIslandEvent('BAGUS! LANJUT FOKUS', 'good', 2600);
        }
      } else if (wasDistractedRef.current) {
        wasDistractedRef.current = false;
        setFocusDistracted(false);
      }

      // 6. Auto-Yield Camera on Meeting / Capture Apps
      const activeTitle = pulse.activeWindowTitle.trim();
      const inMeeting = isMeetingWindowTitle(activeTitle);
      if (curSettings.autoYieldCameraOnMeeting) {
        if (inMeeting && cameraControlRef.current.status === 'ready') {
          autoYieldedCameraRef.current = true;
          nonMeetingSinceRef.current = null;
          cameraControlRef.current.stop('auto_yield');
          pushIslandEvent('KAMERA DIJEDA (RAPAT)', 'warn', 3800);
          appendLog('Auto-Yield Kamera', 'Kamera dilepas sementara untuk rapat/rekaman');
        } else if (autoYieldedCameraRef.current) {
          if (inMeeting) {
            nonMeetingSinceRef.current = null;
          } else if (activeTitle) {
            if (nonMeetingSinceRef.current === null) {
              nonMeetingSinceRef.current = Date.now();
            } else if (Date.now() - nonMeetingSinceRef.current >= 4500) {
              autoYieldedCameraRef.current = false;
              nonMeetingSinceRef.current = null;
              cameraControlRef.current.start();
              pushIslandEvent('KAMERA AKTIF KEMBALI', 'good', 2800);
            }
          }
        }
      } else if (autoYieldedCameraRef.current) {
        autoYieldedCameraRef.current = false;
        nonMeetingSinceRef.current = null;
      }
    };

    const runLoop = async () => {
      await pollPulse();
      if (!alive) return;
      timerId = window.setTimeout(runLoop, getNextPulseDelay());
    };

    runLoop();
    return () => {
      alive = false;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [appendLog, inTauri, pushIslandEvent]);

  useEffect(() => {
    const hasToggleBinding = Object.values(settings.gestureBindings).includes('toggle_air_gesture');
    if (
      cameraStatus === 'ready' &&
      (settings.airGestureEnabled || hasToggleBinding) &&
      visionRef.current
    ) {
      visionRef.current.initHand().catch(() => {});
    }
  }, [cameraStatus, settings.airGestureEnabled, settings.gestureBindings]);

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (typeof patch.focusMinutes === 'number' && !focusActive && !focusSessionActive) {
          setFocusRemainingSec(patch.focusMinutes * 60);
        }
        return next;
      });
    },
    [focusActive, focusSessionActive]
  );

  // Sync initial Windows volume + adaptive poll for Spotify / Windows SMTC media session
  useEffect(() => {
    if (!inTauri) return;
    let alive = true;
    let timerId: number | null = null;

    getWindowsVolume().then((vol) => {
      if (alive && typeof vol === 'number') {
        setVolumePercent(vol);
      }
    });

    const getNextMediaDelay = () => {
      if (
        winMediaRef.current?.isPlaying ||
        islandInteractiveRef.current ||
        dashboardVisibleRef.current
      ) {
        return 1500;
      }
      if (winMediaRef.current?.active) {
        return 3500;
      }
      return 4500;
    };

    const syncMedia = async () => {
      const info = await getWindowsMediaSession();
      if (!alive || !info) return;
      setWinMedia((prev) =>
        prev &&
        prev.active === info.active &&
        prev.sourceApp === info.sourceApp &&
        prev.title === info.title &&
        prev.artist === info.artist &&
        prev.album === info.album &&
        prev.isPlaying === info.isPlaying &&
        prev.positionSec === info.positionSec &&
        prev.durationSec === info.durationSec &&
        prev.thumbnailDataUrl === info.thumbnailDataUrl
          ? prev
          : info
      );

      if (info.active && info.title.trim()) {
        const key = `${info.title}::${info.artist}`;
        if (lastSmtcKeyRef.current !== key) {
          lastSmtcKeyRef.current = key;
          lastSmtcPlayingRef.current = info.isPlaying;
          if (info.isPlaying) {
            pushIslandEvent(`MEMUTAR: ${info.title.toUpperCase()}`, 'good', 2600);
          }
        } else if (lastSmtcPlayingRef.current !== info.isPlaying) {
          lastSmtcPlayingRef.current = info.isPlaying;
          const src = detectMediaSource(info.sourceApp, info.title, info.artist);
          pushIslandEvent(
            info.isPlaying ? `MEMUTAR: ${info.title.toUpperCase()}` : `${src} DIJEDA`,
            info.isPlaying ? 'good' : 'warn',
            2000
          );
        }
      } else {
        lastSmtcKeyRef.current = '';
        lastSmtcPlayingRef.current = null;
      }
    };

    const runMediaLoop = async () => {
      await syncMedia();
      if (!alive) return;
      timerId = window.setTimeout(runMediaLoop, getNextMediaDelay());
    };

    runMediaLoop();
    return () => {
      alive = false;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [inTauri, pushIslandEvent]);

  const toggleAudio = useCallback(() => {
    const live = winMediaRef.current;
    if (inTauri && live?.active) {
      const nextPlaying = !live.isPlaying;
      controlWindowsMedia('toggle').then(() => {
        window.setTimeout(() => {
          getWindowsMediaSession().then((info) => {
            if (info) setWinMedia(info);
          });
        }, 250);
      });
      const src = detectMediaSource(live.sourceApp, live.title, live.artist);
      setWinMedia((prev) => (prev ? { ...prev, isPlaying: nextPlaying } : prev));
      pushIslandEvent(
        nextPlaying ? `MEMUTAR: ${live.title.toUpperCase()}` : `${src} DIJEDA`,
        nextPlaying ? 'good' : 'warn',
        2200
      );
      return;
    }

    pushIslandEvent('TIDAK ADA MEDIA AKTIF', 'warn', 2000);
  }, [inTauri, pushIslandEvent]);

  const cycleTrack = useCallback(
    (dir: 1 | -1) => {
      const live = winMediaRef.current;
      if (inTauri && live?.active) {
        controlWindowsMedia(dir === 1 ? 'next' : 'prev').then(() => {
          window.setTimeout(() => {
            getWindowsMediaSession().then((info) => {
              if (info) setWinMedia(info);
            });
          }, 320);
        });
        pushIslandEvent(dir === 1 ? 'MEDIA BERIKUTNYA' : 'MEDIA SEBELUMNYA', 'good', 1800);
        return;
      }

      pushIslandEvent('TIDAK ADA MEDIA AKTIF', 'warn', 1800);
    },
    [inTauri, pushIslandEvent]
  );

  const applyVolume = useCallback(
    (nextVol: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
      lastSelfVolumeSetAtRef.current = Date.now();
      prevOsVolumeRef.current = clamped;
      setVolumePercent(clamped);
      setVolumeOverlay(clamped);
      setSystemStatus((prev) => ({ ...prev, volumePercent: clamped }));

      if (inTauri) {
        const now = Date.now();
        if (now - lastOsVolumeSyncRef.current >= 45) {
          lastOsVolumeSyncRef.current = now;
          setWindowsVolume(clamped);
        }
      }

      if (volumeBannerTimerRef.current) window.clearTimeout(volumeBannerTimerRef.current);
      volumeBannerTimerRef.current = window.setTimeout(() => setVolumeOverlay(null), 1300);
    },
    [inTauri]
  );

  const scrollReader = useCallback(
    (deltaY: number) => {
      if (mainPaneRef.current) {
        mainPaneRef.current.scrollBy({ top: deltaY, behavior: 'smooth' });
      } else {
        window.scrollBy({ top: deltaY, behavior: 'smooth' });
      }
      if (inTauri) {
        // Negative mouseData scrolls downward on Windows
        scrollWindowsOS(deltaY > 0 ? -360 : 360);
      }
    },
    [inTauri]
  );

  const handleDropShelfData = useCallback(
    (
      title: string,
      content: string,
      kind: ShelfItem['kind'],
      meta?: { filePath?: string; previewUrl?: string; sizeLabel?: string }
    ) => {
      setShelfItems((prev) =>
        [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind,
            title,
            content,
            filePath: meta?.filePath,
            previewUrl: meta?.previewUrl,
            sizeLabel: meta?.sizeLabel,
            createdAt: Date.now(),
          },
          ...prev,
        ].slice(0, 12)
      );
      pushIslandEvent('DISIMPAN KE SHELF', 'volt', 2200);
    },
    [pushIslandEvent]
  );

  const handleRunRoutine = useCallback(
    (routineId?: string) => {
      const list = settingsRef.current.routines;
      const targetRoutine = (routineId ? list.find((r) => r.id === routineId) : undefined) ?? list[0];
      if (!targetRoutine) {
        pushIslandEvent('BELUM ADA MODE AKTIVITAS', 'warn', 2200);
        return;
      }

      const targets = targetRoutine.apps.map((a) => a.target).filter(Boolean);
      if (targets.length > 0) {
        launchWorkspaceRoutine(targets).then((opened) => {
          if (opened.length < targets.length) {
            pushIslandEvent(
              `${targetRoutine.name.toUpperCase()} · ${opened.length}/${targets.length} APP DIBUKA`,
              opened.length === 0 ? 'danger' : 'warn',
              3400
            );
          }
        });
      }
      if (targetRoutine.startFocusMinutes && targetRoutine.startFocusMinutes > 0) {
        const mins = Math.max(1, Math.min(180, Math.round(targetRoutine.startFocusMinutes)));
        updateSettings({ focusMinutes: mins });
        setFocusRemainingSec(mins * 60);
        setFocusSessionActive(true);
        setFocusActive(true);
      }
      if (targetRoutine.enablePeekGuard) {
        updateSettings({ peekGuardEnabled: true });
      }
      if (settingsRef.current.soundEnabled) {
        playGestureChime();
      }
      appendLog(
        targetRoutine.name,
        targetRoutine.apps.map((a) => a.name).join(', ') || 'Mode dijalankan'
      );
      pushIslandEvent(`MENJALANKAN: ${targetRoutine.name.toUpperCase()}`, 'volt', 3000);
    },
    [appendLog, pushIslandEvent, updateSettings]
  );

  const handleLaunchAppDirect = useCallback(
    async (target: string, displayName?: string) => {
      const clean = target.trim();
      if (!clean) return;
      const label = (displayName || clean).toUpperCase();
      if (!inTauri) {
        pushIslandEvent(`BUKA APP HANYA DI DESKTOP: ${label}`, 'warn', 2400);
        return;
      }
      const opened = await launchAppTarget(clean);
      if (opened) {
        if (settingsRef.current.soundEnabled && !fullscreenSilencedRef.current) {
          playGestureChime();
        }
        appendLog('Buka Aplikasi Cepat', displayName || clean);
        pushIslandEvent(`MEMBUKA · ${label}`, 'good', 2400);
      } else {
        pushIslandEvent(`APP TIDAK DITEMUKAN: ${label}`, 'warn', 2600);
      }
    },
    [appendLog, inTauri, pushIslandEvent]
  );

  const handleAskAiWithClipboard = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setPendingAiContext({
        id: Date.now(),
        source: 'Clipboard',
        text: clean.slice(0, 2000),
      });
      setActiveView('ai');
      if (inTauri) {
        showDashboardWindow();
      }
    },
    [inTauri]
  );

  const handleStartFocusMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(180, Math.round(minutes)));
      updateSettings({ focusMinutes: clamped });
      setFocusRemainingSec(clamped * 60);
      setFocusSessionActive(true);
      setFocusActive(true);
      if (settingsRef.current.soundEnabled && !fullscreenSilencedRef.current) {
        playGestureChime();
      }
      appendLog('Timer Fokus', `Mulai fokus ${clamped} menit`);
      pushIslandEvent(`FOKUS DIMULAI · ${clamped}M`, 'volt', 2600);
    },
    [appendLog, pushIslandEvent, updateSettings]
  );

  const handleTogglePinWindow = useCallback(async () => {
    if (!inTauri) {
      pushIslandEvent('PIN JENDELA HANYA DI DESKTOP', 'warn', 2400);
      return;
    }
    const res = await togglePinActiveWindow();
    if (!res) {
      pushIslandEvent('TIDAK ADA JENDELA AKTIF UNTUK DI-PIN', 'warn', 2600);
      return;
    }
    const shortTitle = res.title.slice(0, 26).toUpperCase();
    setSystemStatus((prev) => ({
      ...prev,
      pinnedWindowTitle: res.pinned ? res.title : '',
    }));
    if (settingsRef.current.soundEnabled && !fullscreenSilencedRef.current) {
      playGestureChime();
    }
    appendLog(res.pinned ? 'Pin Jendela' : 'Lepas Pin Jendela', res.title);
    pushIslandEvent(
      res.pinned ? `DI-PIN: ${shortTitle}` : `PIN DILEPAS: ${shortTitle}`,
      res.pinned ? 'good' : 'warn',
      2800
    );
  }, [appendLog, inTauri, pushIslandEvent]);

  const handleUnpinAllWindows = useCallback(async () => {
    if (!inTauri) return;
    await unpinAllWindows();
    setSystemStatus((prev) => ({ ...prev, pinnedWindowTitle: '' }));
    pushIslandEvent('SEMUA PIN JENDELA DILEPAS', 'warn', 2400);
  }, [inTauri, pushIslandEvent]);

  const handleToggleFocus = useCallback(() => {
    setFocusActive((prev) => {
      const next = !prev;
      if (next) {
        setFocusSessionActive(true);
      } else {
        setFocusDistracted(false);
        wasDistractedRef.current = false;
      }
      return next;
    });
  }, []);

  const handleSaveFocusMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(180, Math.round(minutes)));
      updateSettings({ focusMinutes: clamped });
      setFocusActive(false);
      setFocusSessionActive(false);
      setFocusRemainingSec(clamped * 60);
      pushIslandEvent(`TIMER DISIMPAN (${clamped}M)`, 'volt', 2000);
    },
    [pushIslandEvent, updateSettings]
  );

  const handleResetFocus = useCallback(() => {
    const targetSec = settingsRef.current.focusMinutes * 60;
    setFocusActive(false);
    setFocusSessionActive(false);
    setFocusRemainingSec(targetSec);
    pushIslandEvent('TIMER DIRESET', 'volt', 1800);
  }, [pushIslandEvent]);

  const handleEndFocus = useCallback(() => {
    const targetSec = settingsRef.current.focusMinutes * 60;
    setFocusActive(false);
    setFocusSessionActive(false);
    setFocusRemainingSec(targetSec);
    appendLog('Timer Fokus Diakhiri', `Direset ke ${settingsRef.current.focusMinutes} menit`);
    pushIslandEvent('TIMER DIAKHIRI', 'warn', 2000);
  }, [appendLog, pushIslandEvent]);

  const runAction = useCallback(
    (actionId: DailyActionId, gestureLabel: string, type: GestureType) => {
      if (actionId === 'none') return;
      if (settingsRef.current.soundEnabled) playGestureChime();

      const actionLabel = resolveActionMeta(actionId, settingsRef.current.routines).label;
      const evt: GestureEvent = {
        type,
        gestureLabel,
        actionId,
        actionLabel,
        timestamp: Date.now(),
      };

      setLastGesture(evt);
      setTodayLog((prev) => ({
        ...prev,
        gesturesTriggered: prev.gesturesTriggered + 1,
      }));
      appendLog(gestureLabel, actionLabel);

      if (gestureBannerTimerRef.current) window.clearTimeout(gestureBannerTimerRef.current);
      gestureBannerTimerRef.current = window.setTimeout(() => setLastGesture(null), 2000);

      if (isRoutineActionId(actionId)) {
        const rid = getRoutineIdFromAction(actionId);
        if (rid) handleRunRoutine(rid);
        return;
      }

      switch (actionId) {
        case 'toggle_media':
          toggleAudio();
          break;
        case 'next_track':
          cycleTrack(1);
          break;
        case 'prev_track':
          cycleTrack(-1);
          break;
        case 'scroll_down':
          scrollReader(140);
          break;
        case 'scroll_up':
          scrollReader(-140);
          break;
        case 'turn_off_camera':
          if (cameraControlRef.current.status === 'ready') {
            cameraControlRef.current.stop();
            pushIslandEvent('KAMERA DIMATIKAN', 'warn', 2200);
          }
          break;
        case 'toggle_air_gesture': {
          const next = !settingsRef.current.airGestureEnabled;
          updateSettings({ airGestureEnabled: next });
          pushIslandEvent(next ? 'GESTUR DIAKTIFKAN' : 'GESTUR DIMATIKAN', next ? 'good' : 'warn', 2200);
          break;
        }
        case 'toggle_peek_guard':
          updateSettings({ peekGuardEnabled: !settingsRef.current.peekGuardEnabled });
          break;
        case 'run_primary_routine':
          handleRunRoutine();
          break;
        case 'toggle_focus':
          handleToggleFocus();
          break;
      }
    },
    [appendLog, cycleTrack, handleRunRoutine, handleToggleFocus, pushIslandEvent, scrollReader, toggleAudio, updateSettings]
  );

  const executeAiSteps = useCallback(
    (steps: AiCommandStep[]) => {
      let openedSpotifyApp = false;

      for (const step of steps) {
        switch (step.tool) {
          case 'open_spotify': {
            let q = step.value?.trim() ?? '';
            if (/^(?:app|aplikasi|desktop|web|play|putar|buka)$/i.test(q)) {
              q = '';
            }
            const webUrl = q
              ? `https://open.spotify.com/search/${encodeURIComponent(q)}`
              : 'https://open.spotify.com/';

            if (inTauri) {
              const nativeUri = q ? `spotify:search:${encodeURIComponent(q)}` : 'spotify:';
              openedSpotifyApp = true;
              openExternalTarget(nativeUri).then((ok) => {
                if (!ok) {
                  openExternalTarget(webUrl);
                }
              });
            } else {
              openExternalTarget(webUrl);
            }
            break;
          }
          case 'open_youtube': {
            const q = step.value?.trim();
            const url = q
              ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
              : 'https://www.youtube.com/';
            openExternalTarget(url);
            break;
          }
          case 'web_search': {
            const q = step.value?.trim();
            const url = q
              ? `https://www.google.com/search?q=${encodeURIComponent(q)}`
              : 'https://www.google.com/';
            openExternalTarget(url);
            break;
          }
          case 'open_url': {
            if (step.value && /^https?:\/\//i.test(step.value)) {
              openExternalTarget(step.value);
            }
            break;
          }
          case 'media_control': {
            const v = step.value;
            if (v === 'play' && inTauri && openedSpotifyApp) {
              window.setTimeout(async () => {
                const info = await getWindowsMediaSession();
                if (info?.active) {
                  if (!info.isPlaying) {
                    await controlWindowsMedia('play');
                  }
                  return;
                }
                window.setTimeout(() => {
                  controlWindowsMedia('play');
                }, 1800);
              }, 1800);
            } else if (v === 'play' && !isAudioPlayingRef.current) {
              toggleAudio();
            } else if (v === 'pause' && isAudioPlayingRef.current) {
              toggleAudio();
            } else if (v === 'toggle') {
              toggleAudio();
            } else if (v === 'next') {
              cycleTrack(1);
            } else if (v === 'prev') {
              cycleTrack(-1);
            } else if (v === 'volume_up') {
              applyVolume(volumePercentRef.current + 12);
            } else if (v === 'volume_down') {
              applyVolume(volumePercentRef.current - 12);
            }
            break;
          }
          case 'set_timer': {
            if (step.value === 'stop') {
              setFocusActive(false);
              setFocusSessionActive(false);
            } else {
              const mins =
                step.numberValue && step.numberValue > 0
                  ? Math.max(1, Math.min(180, Math.round(step.numberValue)))
                  : settingsRef.current.focusMinutes;
              setFocusRemainingSec(Math.round(mins * 60));
              setFocusSessionActive(true);
              setFocusActive(true);
            }
            break;
          }
          case 'toggle_peek_guard': {
            const next =
              step.value === 'on'
                ? true
                : step.value === 'off'
                  ? false
                  : !settingsRef.current.peekGuardEnabled;
            updateSettings({ peekGuardEnabled: next });
            break;
          }
          case 'launch_app': {
            const targetApp = step.value?.trim();
            if (targetApp) {
              launchAppTarget(targetApp).then((opened) => {
                if (!opened) {
                  pushIslandEvent(`APP TIDAK DITEMUKAN: ${targetApp.toUpperCase()}`, 'warn', 2600);
                }
              });
            }
            break;
          }
          case 'run_routine': {
            const wanted = step.value?.trim().toLowerCase() ?? '';
            const list = settingsRef.current.routines;
            const matched = list.find(
              (r) => r.name.toLowerCase() === wanted || r.name.toLowerCase().includes(wanted)
            );
            handleRunRoutine(matched?.id);
            break;
          }
          case 'save_shelf': {
            if (step.value) {
              const isUrl = /^https?:\/\//i.test(step.value);
              handleDropShelfData(step.value.slice(0, 34), step.value, isUrl ? 'link' : 'text');
            }
            break;
          }
          case 'scroll_page': {
            scrollReader(step.value === 'up' ? -160 : 160);
            break;
          }
        }
      }
    },
    [
      applyVolume,
      cycleTrack,
      handleDropShelfData,
      handleRunRoutine,
      inTauri,
      pushIslandEvent,
      scrollReader,
      toggleAudio,
      updateSettings,
    ]
  );

  const handleClearAiChat = useCallback(() => {
    setAiMessages([]);
    setLastAiResult(null);
    setAiError(null);
  }, []);

  const handleRunAiPrompt = useCallback(
    async (prompt: string) => {
      const cleanPrompt = prompt.trim();
      if (!cleanPrompt) return;
      const now = Date.now();
      const userMsg: AiChatMessage = {
        id: `u-${now}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: cleanPrompt,
        timestamp: now,
      };
      const priorHistory = aiMessagesRef.current.slice(-6);
      setAiMessages((prev) => [...prev, userMsg].slice(-30));
      setAiBusy(true);
      setAiError(null);
      try {
        const routineNames = settingsRef.current.routines.map((r) => r.name);
        const result = await runAiCommand(
          cleanPrompt,
          settingsRef.current.aiConfig,
          routineNames,
          priorHistory
        );
        if (result.resolvedModel && result.resolvedModel !== settingsRef.current.aiConfig.model) {
          updateSettings({
            aiConfig: {
              ...settingsRef.current.aiConfig,
              model: result.resolvedModel,
            },
          });
        }
        setLastAiResult(result);
        executeAiSteps(result.steps);
        const botMsg: AiChatMessage = {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: result.reply,
          steps: result.steps,
          source: result.source,
          copyValue: result.copyValue,
          timestamp: Date.now(),
        };
        setAiMessages((prev) => [...prev, botMsg].slice(-30));
        setTodayLog((prev) => ({
          ...prev,
          aiCommandsRun: prev.aiCommandsRun + 1,
        }));
        appendLog('Perintah AI', cleanPrompt.slice(0, 48));
        if (settingsRef.current.soundEnabled && result.steps.length > 0) {
          playGestureChime();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menjalankan perintah AI.';
        setAiError(msg);
        setAiMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'assistant' as const,
            text: `Error: ${msg}`,
            source: 'offline' as const,
            timestamp: Date.now(),
          },
        ].slice(-30));
      } finally {
        setAiBusy(false);
      }
    },
    [appendLog, executeAiSteps, updateSettings]
  );

  const handleSimulateGesture = useCallback(
    (type: GestureType) => {
      const actionId = settingsRef.current.gestureBindings[type];
      runAction(actionId, GESTURE_LABELS[type], type);
    },
    [runAction]
  );

  const stopCamera = useCallback((reason: 'user' | 'auto_yield' = 'user') => {
    if (reason === 'user') {
      autoYieldedCameraRef.current = false;
      nonMeetingSinceRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMediaStream(null);
    if (videoRef.current) videoRef.current.srcObject = null;
    visionRef.current?.dispose();
    visionRef.current = null;
    setCameraStatus('off');
    setLatestSample(null);
    setHandDetected(false);
    setIsPaused(false);
    setIsAway(false);
    setHoldPreview({ type: null, progress: 0 });
    gestureRecognizerRef.current.reset();
    multiFaceSinceRef.current = null;
    zeroFaceSinceRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    if (cameraStatus === 'loading' || cameraStatus === 'ready') return;
    autoYieldedCameraRef.current = false;
    nonMeetingSinceRef.current = null;
    setCameraError(null);
    setPreviewMood(null);
    setCameraStatus('loading');
    setLoadingMessage('Meminta izin akses webcam...');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser ini tidak mendukung akses webcam lokal.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
          frameRate: { ideal: 15, max: 20 },
          facingMode: 'user',
        },
        audio: false,
      });

      const videoTrack = stream.getVideoTracks()[0];
      videoTrack?.addEventListener('ended', () => {
        if (streamRef.current !== stream) return;
        if (settingsRef.current.autoYieldCameraOnMeeting) {
          autoYieldedCameraRef.current = true;
          nonMeetingSinceRef.current = null;
          cameraControlRef.current.stop('auto_yield');
          pushIslandEvent('KAMERA DILEPAS UNTUK APP LAIN', 'warn', 3600);
        } else {
          cameraControlRef.current.stop('user');
        }
      });

      streamRef.current = stream;
      setMediaStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (!visionRef.current) {
        visionRef.current = new VisionEngine();
      }
      await visionRef.current.initFace((msg) => setLoadingMessage(msg));

      const hasToggleGestureBinding = Object.values(settingsRef.current.gestureBindings).includes(
        'toggle_air_gesture'
      );
      if (settingsRef.current.airGestureEnabled || hasToggleGestureBinding) {
        visionRef.current.initHand((msg) => setLoadingMessage(msg)).catch(() => {});
      }

      setCameraStatus('ready');
      setIsPaused(false);
      setIsAway(false);
    } catch (err) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraStatus('error');
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Klik ikon gembok di address bar browser untuk mengizinkan kamera.'
          : err instanceof Error
            ? err.message
            : 'Gagal menyalakan kamera lokal.';
      setCameraError(msg);
    }
  }, [cameraStatus]);

  cameraControlRef.current = {
    status: cameraStatus,
    start: startCamera,
    stop: stopCamera,
  };

  // Persistent camera loop (adaptive FPS + quantized gaze + hidden-dashboard pause)
  useEffect(() => {
    if (cameraStatus !== 'ready') return;

    let stopped = false;
    let timerId: number;
    let lastHandSeenAt = 0;
    let lastFaceCheckAt = 0;
    let lastHold: GestureHoldPreview = { type: null, progress: 0 };

    const tick = () => {
      if (stopped) return;
      const cur = settingsRef.current;
      const hasToggleGestureBinding = Object.values(cur.gestureBindings).includes('toggle_air_gesture');
      const needHands = cur.airGestureEnabled || hasToggleGestureBinding;
      const nowPerf = performance.now();
      const recentlySawHand = nowPerf - lastHandSeenAt < 2000;
      const detectFace = !needHands || nowPerf - lastFaceCheckAt >= (recentlySawHand ? 360 : 440);
      if (detectFace) {
        lastFaceCheckAt = nowPerf;
      }

      if (!isPausedRef.current && videoRef.current && visionRef.current) {
        const sample = visionRef.current.detect(videoRef.current, needHands, detectFace);
        if (sample) {
          if (sample.handLandmarks) {
            lastHandSeenAt = nowPerf;
          }
          const hasHand = Boolean(sample.handLandmarks);
          setHandDetected((prev) => (prev === hasHand ? prev : hasHand));
          if (dashboardVisibleRef.current) {
            setLatestSample(sample);
          }

          const now = Date.now();
          const primaryFace = sample.faces[0] ?? null;

          const gazeTarget = sample.handCenter
            ? { x: sample.handCenter.x, y: sample.handCenter.y }
            : primaryFace
              ? { x: primaryFace.noseX, y: primaryFace.noseY }
              : null;

          if (gazeTarget) {
            const nx = Math.max(-1, Math.min(1, (0.5 - gazeTarget.x) * 2.2));
            const ny = Math.max(-1, Math.min(1, (gazeTarget.y - 0.45) * 2.0));
            setLiveGaze((prev) =>
              Math.abs(nx - prev.x) > 0.06 || Math.abs(ny - prev.y) > 0.06
                ? { x: nx, y: ny }
                : prev
            );
          }

          if (sample.faceCount === 0) {
            if (zeroFaceSinceRef.current === null) zeroFaceSinceRef.current = now;
            if (now - zeroFaceSinceRef.current >= 3200) {
              setIsAway((prev) => (prev ? prev : true));
              if (cur.autoPauseOnAway && isAudioPlayingRef.current) {
                if (inTauri && winMediaRef.current?.active) {
                  controlWindowsMedia('pause');
                  autoPausedByAwayRef.current = true;
                }
              }
            }
          } else {
            zeroFaceSinceRef.current = null;
            setIsAway((prev) => (prev ? false : prev));
            if (autoPausedByAwayRef.current && cur.autoPauseOnAway) {
              autoPausedByAwayRef.current = false;
              if (inTauri && winMediaRef.current?.active) {
                controlWindowsMedia('play');
              }
            }
          }

          if (cur.peekGuardEnabled && sample.faceCount >= 2 && now > peekDismissedUntilRef.current) {
            if (multiFaceSinceRef.current === null) multiFaceSinceRef.current = now;
            const secondFace = sample.faces[1];
            if (primaryFace && secondFace) {
              setPeekDirection(secondFace.noseX < primaryFace.noseX ? 1 : -1);
            }
            if (now - multiFaceSinceRef.current >= 420) {
              setPeekCurtainOpen((alreadyOpen) => {
                if (!alreadyOpen) {
                  if (cur.soundEnabled) playPeekAlertChime();
                  setPeekIsSimulation(false);
                  setTodayLog((prev) => ({
                    ...prev,
                    peekAlertsTriggered: prev.peekAlertsTriggered + 1,
                  }));
                  appendLog('Peek Guard Aktif', `Terdeteksi ${sample.faceCount} wajah di depan layar`);
                  platformAdapter.notify(
                    'Gestry Peek Guard',
                    'Terdeteksi wajah kedua di belakangmu!'
                  );
                }
                return true;
              });
            }
          } else {
            multiFaceSinceRef.current = null;
          }

          if (needHands) {
            const res = gestureRecognizerRef.current.update(
              sample.handLandmarks,
              now,
              cur.gestureBindings,
              {
                primaryFace,
                airGestureEnabled: cur.airGestureEnabled,
                pinchVolumeEnabled: cur.airGestureEnabled && cur.pinchVolumeEnabled,
                routines: cur.routines,
              }
            );
            if (
              lastHold.type !== res.holdPreview.type ||
              Math.abs(lastHold.progress - res.holdPreview.progress) >= 0.05
            ) {
              lastHold = res.holdPreview;
              setHoldPreview(res.holdPreview);
            }

            if (cur.airGestureEnabled && cur.pinchVolumeEnabled && res.pinchDragDeltaY !== null) {
              applyVolume(volumePercentRef.current + res.pinchDragDeltaY * 145);
            }

            if (
              res.triggered &&
              (cur.airGestureEnabled || res.triggered.actionId === 'toggle_air_gesture')
            ) {
              runAction(res.triggered.actionId, res.triggered.gestureLabel, res.triggered.type);
            }
          } else if (lastHold.type !== null || lastHold.progress !== 0) {
            lastHold = { type: null, progress: 0 };
            setHoldPreview(lastHold);
          }
        }
      }

      const nextIntervalMs = !needHands
        ? 420
        : performance.now() - lastHandSeenAt < 2000
          ? 85
          : 220;
      timerId = window.setTimeout(tick, nextIntervalMs);
    };

    tick();
    return () => {
      stopped = true;
      window.clearTimeout(timerId);
    };
  }, [appendLog, applyVolume, cameraStatus, inTauri, runAction]);

  // 1-second heartbeat active only when camera is on or focus timer is running
  useEffect(() => {
    if (cameraStatus !== 'ready' && !focusActive) return;

    const id = window.setInterval(() => {
      if (cameraStatus === 'ready' && !isPausedRef.current) {
        pendingActiveSecRef.current += 1;
        if (
          pendingActiveSecRef.current >= 5 &&
          (dashboardVisibleRef.current || pendingActiveSecRef.current >= 30)
        ) {
          const flush = pendingActiveSecRef.current;
          pendingActiveSecRef.current = 0;
          setTodayLog((prev) => ({ ...prev, activeSeconds: prev.activeSeconds + flush }));
        }
      }

      if (focusActive) {
        setFocusRemainingSec((prev) => {
          if (prev <= 1) {
            setFocusActive(false);
            setFocusSessionActive(false);
            if (settingsRef.current.soundEnabled) playFocusDone();
            setTodayLog((log) => ({
              ...log,
              focusSessionsCompleted: log.focusSessionsCompleted + 1,
            }));
            appendLog('Timer Fokus Selesai', `${settingsRef.current.focusMinutes} menit tercapai`);
            pushIslandEvent('TIMER FOKUS SELESAI!', 'good', 3600);
            return settingsRef.current.focusMinutes * 60;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => {
      window.clearInterval(id);
      if (pendingActiveSecRef.current > 0) {
        const flush = pendingActiveSecRef.current;
        pendingActiveSecRef.current = 0;
        setTodayLog((prev) => ({ ...prev, activeSeconds: prev.activeSeconds + flush }));
      }
    };
  }, [appendLog, cameraStatus, focusActive, pushIslandEvent]);

  useEffect(() => {
    isAwayRef.current = isAway;
  }, [isAway]);

  const eyeBreakActive = eyeBreakRemainingSec > 0;
  useEffect(() => {
    if (!eyeBreakActive) return;
    const timer = window.setInterval(() => {
      setEyeBreakRemainingSec((prev) => {
        if (prev <= 1) {
          if (settingsRef.current.soundEnabled) playFocusDone();
          pushIslandEvent('MATA SEGAR! LANJUT FOKUS', 'good', 3200);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [eyeBreakActive, pushIslandEvent]);

  useEffect(() => {
    if (!settings.eyeBreakEnabled && !settings.hydrationEnabled) return;
    const timer = window.setInterval(() => {
      if (isAwayRef.current || fullscreenSilencedRef.current) return;

      if (settings.eyeBreakEnabled && !eyeBreakActive) {
        eyeBreakElapsedRef.current += 5;
        const targetSec = Math.max(5, settings.eyeBreakIntervalMinutes) * 60;
        if (eyeBreakElapsedRef.current >= targetSec) {
          eyeBreakElapsedRef.current = 0;
          const restSec = Math.max(10, Math.min(120, settings.eyeBreakDurationSeconds || 20));
          setEyeBreakRemainingSec(restSec);
          if (settingsRef.current.soundEnabled) playFocusDone();
          pushIslandEvent(`ISTIRAHAT MATA ${restSec}d · LIHAT JAUH`, 'volt', 4000);
        }
      }

      if (settings.hydrationEnabled) {
        hydrationElapsedRef.current += 5;
        const targetHydroSec = Math.max(15, settings.hydrationIntervalMinutes) * 60;
        if (hydrationElapsedRef.current >= targetHydroSec) {
          hydrationElapsedRef.current = 0;
          if (settingsRef.current.soundEnabled) playGestureChime();
          pushIslandEvent('WAKTUNYA MINUM AIR PUTIH', 'good', 4800);
        }
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [
    eyeBreakActive,
    pushIslandEvent,
    settings.eyeBreakDurationSeconds,
    settings.eyeBreakEnabled,
    settings.eyeBreakIntervalMinutes,
    settings.hydrationEnabled,
    settings.hydrationIntervalMinutes,
  ]);

  const companionState: CompanionState = (() => {
    if (peekCurtainOpen) return 'peek_alert';
    if (eyeBreakRemainingSec > 0) return 'focus_break';
    if (previewMood) return previewMood;
    if (cameraStatus !== 'ready') return 'idle';
    if (isPaused) return 'paused';
    if (isAway) return 'away';
    return 'active';
  })();

  useEffect(() => {
    const labels: Record<CompanionState, string> = {
      idle: 'Siap',
      active: settings.peekGuardEnabled ? 'Peek Guard' : 'Aktif',
      away: 'Pergi',
      paused: 'Dijeda',
      peek_alert: 'Ada Pengintip!',
      gesture: 'Gestur',
      focus_break: 'Istirahat',
    };
    platformAdapter.updateStatusBadge(companionState, labels[companionState]);
  }, [companionState, settings.peekGuardEnabled]);

  const handleSimulatePeek = () => {
    setPeekIsSimulation(true);
    setPeekDirection(1);
    setPeekCurtainOpen(true);
    if (settings.soundEnabled) playPeekAlertChime();
    appendLog('Simulasi Peek Guard', 'Uji tirai privasi anti-intip');
  };

  const handleDismissPeek = () => {
    setPeekCurtainOpen(false);
    setPeekIsSimulation(false);
    peekDismissedUntilRef.current = Date.now() + 4500;
  };

  const handleUpdateAiConfig = (aiConfig: AiConfig) => {
    updateSettings({ aiConfig });
  };

  const activeGazeX = cameraStatus === 'ready' ? liveGaze.x : pointerGaze.x;
  const activeGazeY = cameraStatus === 'ready' ? liveGaze.y : pointerGaze.y;

  const islandPayload: IslandStatePayload = {
    companionState,
    gazeX: activeGazeX,
    gazeY: activeGazeY,
    peekDirection,
    calmMode: settings.calmEyesMode,
    autoHideIsland: settings.autoHideIsland,
    islandPosition: settings.islandPosition,
    islandMonitorIndex: settings.islandMonitorIndex,
    accentTheme: settings.accentTheme,
    eyeStyle: settings.eyeStyle,
    hoverSensitivity: settings.hoverSensitivity,
    cameraActive: cameraStatus === 'ready',
    eyeBreakEnabled: settings.eyeBreakEnabled,
    eyeBreakIntervalMinutes: settings.eyeBreakIntervalMinutes,
    eyeBreakDurationSeconds: settings.eyeBreakDurationSeconds,
    eyeBreakRemainingSec,
    hydrationEnabled: settings.hydrationEnabled,
    hydrationIntervalMinutes: settings.hydrationIntervalMinutes,
    isPaused,
    handDetected,
    islandEvent,
    airGestureEnabled: settings.airGestureEnabled,
    peekGuardEnabled: settings.peekGuardEnabled,
    primaryRoutineName: settings.routines[0]?.name ?? '',
    focusDistracted,
    isAudioPlaying: effectiveAudioPlaying,
    currentTrack,
    trackProgressSec: effectiveTrackProgressSec,
    focusActive,
    focusSessionActive,
    focusMinutes: settings.focusMinutes,
    focusRemainingSec,
    volumeOverlay,
    lastGesture,
    holdPreview,
    shelfItems,
    aiProvider: settings.aiConfig.provider,
    hasAiKey: Boolean(settings.aiConfig.apiKey.trim()),
    aiBusy,
    recentAiMessages,
    systemStatus,
    toolsState,
    keepAwakeEnabled,
    livePickingColor,
    quickApps: installedApps,
    routinesSummary,
  };

  const islandPayloadRef = useRef(islandPayload);
  islandPayloadRef.current = islandPayload;

  const islandActionHandlersRef = useRef<{
    onToggleCamera: () => void;
    onTogglePause: () => void;
    onToggleAirGesture: () => void;
    onTogglePeekGuard: () => void;
    onRunPrimaryRoutine: () => void;
    onToggleAudio: () => void;
    onNextTrack: () => void;
    onPrevTrack: () => void;
    onToggleFocus: () => void;
    onSaveFocusMinutes: (minutes: number) => void;
    onResetFocus: () => void;
    onEndFocus: () => void;
    onRunAiPrompt: (prompt: string) => Promise<void>;
    onClearAiChat: () => void;
    onOpenAiSettings: () => void;
    onOpenRoutines: () => void;
    onDropShelfData: (
      title: string,
      content: string,
      kind: ShelfItem['kind'],
      meta?: { filePath?: string; previewUrl?: string; sizeLabel?: string }
    ) => void;
    onRemoveShelfItem: (id: string) => void;
    onClearShelf: () => void;
    onUpdateToolsState: (next: ToolsWorkspaceState) => void;
    onToggleKeepAwake: () => void;
    onToggleMute: () => void;
    onSetVolume: (percent: number) => void;
    onCaptureScreenshot: () => void;
    onCaptureRegion: () => void;
    onRunOcr: () => void;
    onToggleEyeBreak: () => void;
    onToggleHydration: () => void;
    onTriggerEyeBreakNow: () => void;
    onSkipEyeBreak: () => void;
    onWriteClipboard: (text: string) => void;
    onPickScreenColor: () => Promise<string | null>;
    onLaunchApp: (target: string, name?: string) => void;
    onRunRoutineById: (id: string) => void;
    onAskAiClipboard: (text: string) => void;
    onStartFocusMinutes: (minutes: number) => void;
    onTogglePinWindow: () => void;
    onUnpinAllWindows: () => void;
    onIslandInteraction: (active: boolean) => void;
    onNotifyIsland: (label: string, tone?: IslandEvent['tone']) => void;
  } | null>(null);

  islandActionHandlersRef.current = {
    onToggleCamera: () => (cameraStatus === 'ready' ? stopCamera() : startCamera()),
    onTogglePause: () => setIsPaused((p) => !p),
    onToggleAirGesture: () =>
      updateSettings({ airGestureEnabled: !settings.airGestureEnabled }),
    onTogglePeekGuard: () =>
      updateSettings({ peekGuardEnabled: !settings.peekGuardEnabled }),
    onRunPrimaryRoutine: () => handleRunRoutine(),
    onToggleAudio: toggleAudio,
    onNextTrack: () => cycleTrack(1),
    onPrevTrack: () => cycleTrack(-1),
    onToggleFocus: handleToggleFocus,
    onSaveFocusMinutes: handleSaveFocusMinutes,
    onResetFocus: handleResetFocus,
    onEndFocus: handleEndFocus,
    onRunAiPrompt: handleRunAiPrompt,
    onClearAiChat: handleClearAiChat,
    onOpenAiSettings: () => setActiveView('ai'),
    onOpenRoutines: () => setActiveView('routines'),
    onDropShelfData: handleDropShelfData,
    onRemoveShelfItem: (id) =>
      setShelfItems((prev) => prev.filter((i) => i.id !== id)),
    onClearShelf: () => setShelfItems([]),
    onUpdateToolsState: (next) => setToolsState(next),
    onToggleKeepAwake: handleToggleKeepAwake,
    onToggleMute: handleToggleMute,
    onSetVolume: applyVolume,
    onCaptureScreenshot: handleCaptureScreenshot,
    onCaptureRegion: handleCaptureRegion,
    onRunOcr: handleRunOcr,
    onToggleEyeBreak: () =>
      updateSettings({ eyeBreakEnabled: !settings.eyeBreakEnabled }),
    onToggleHydration: () =>
      updateSettings({ hydrationEnabled: !settings.hydrationEnabled }),
    onTriggerEyeBreakNow: handleTriggerEyeBreakNow,
    onSkipEyeBreak: handleSkipEyeBreak,
    onWriteClipboard: handleWriteClipboardText,
    onPickScreenColor: handlePickScreenColor,
    onLaunchApp: handleLaunchAppDirect,
    onRunRoutineById: (id) => handleRunRoutine(id),
    onAskAiClipboard: handleAskAiWithClipboard,
    onStartFocusMinutes: handleStartFocusMinutes,
    onTogglePinWindow: () => {
      void handleTogglePinWindow();
    },
    onUnpinAllWindows: () => {
      void handleUnpinAllWindows();
    },
    onIslandInteraction: (active) => {
      islandInteractiveRef.current = active;
    },
    onNotifyIsland: (label, tone) => pushIslandEvent(label, tone ?? 'volt', 3200),
  };

  // Sync live state to always-on-top Tauri Dynamic Island window only when fields change
  useEffect(() => {
    if (!inTauri) return;
    const prev = lastEmittedPayloadRef.current;
    const next = islandPayloadRef.current;
    if (prev) {
      let changed = false;
      for (const k of Object.keys(next) as (keyof IslandStatePayload)[]) {
        if (prev[k] !== next[k]) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
    }
    lastEmittedPayloadRef.current = next;
    emitIslandState(next);
  });

  // Sync global hotkeys to Rust backend
  useEffect(() => {
    if (!inTauri) return;
    setGlobalShortcuts(settings.globalShortcuts);
  }, [inTauri, settings.globalShortcuts]);

  // Listen to global shortcuts handled in main window (Capture Area, OCR, Pin Window)
  const shortcutHandlersRef = useRef<{
    onCaptureRegion: () => void;
    onRunOcr: () => void;
    onTogglePinWindow: () => void;
  } | null>(null);
  shortcutHandlersRef.current = {
    onCaptureRegion: handleCaptureRegion,
    onRunOcr: handleRunOcr,
    onTogglePinWindow: () => {
      void handleTogglePinWindow();
    },
  };

  useEffect(() => {
    if (!inTauri) return;
    let unlisten: (() => void) | undefined;
    listenGlobalShortcut((action) => {
      if (action === 'capture_region') shortcutHandlersRef.current?.onCaptureRegion();
      else if (action === 'ocr_region') shortcutHandlersRef.current?.onRunOcr();
      else if (action === 'pin_window') shortcutHandlersRef.current?.onTogglePinWindow();
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      unlisten?.();
    };
  }, [inTauri]);

  useEffect(() => {
    if (!inTauri) return;
    let unlistenReady: (() => void) | undefined;
    let unlistenAction: (() => void) | undefined;

    listenIslandReady(() => {
      lastEmittedPayloadRef.current = islandPayloadRef.current;
      emitIslandState(islandPayloadRef.current);
    }).then((fn) => {
      unlistenReady = fn;
    });

    listenIslandAction((action) => {
      const h = islandActionHandlersRef.current;
      if (!h) return;
      switch (action.type) {
        case 'toggle_camera':
          h.onToggleCamera();
          break;
        case 'toggle_pause':
          h.onTogglePause();
          break;
        case 'toggle_air_gesture':
          h.onToggleAirGesture();
          break;
        case 'toggle_peek_guard':
          h.onTogglePeekGuard();
          break;
        case 'run_primary_routine':
          h.onRunPrimaryRoutine();
          break;
        case 'toggle_audio':
          h.onToggleAudio();
          break;
        case 'next_track':
          h.onNextTrack();
          break;
        case 'prev_track':
          h.onPrevTrack();
          break;
        case 'toggle_focus':
          h.onToggleFocus();
          break;
        case 'save_focus_minutes':
          h.onSaveFocusMinutes(action.minutes);
          break;
        case 'reset_focus':
          h.onResetFocus();
          break;
        case 'end_focus':
          h.onEndFocus();
          break;
        case 'run_ai_prompt':
          h.onRunAiPrompt(action.prompt);
          break;
        case 'clear_ai_chat':
          h.onClearAiChat();
          break;
        case 'open_ai_settings':
          h.onOpenAiSettings();
          break;
        case 'open_routines_view':
          h.onOpenRoutines();
          break;
        case 'drop_shelf':
          h.onDropShelfData(action.title, action.content, action.kind, {
            filePath: action.filePath,
            previewUrl: action.previewUrl,
            sizeLabel: action.sizeLabel,
          });
          break;
        case 'remove_shelf':
          h.onRemoveShelfItem(action.id);
          break;
        case 'clear_shelf':
          h.onClearShelf();
          break;
        case 'update_tools_state':
          h.onUpdateToolsState(action.toolsState);
          break;
        case 'toggle_keep_awake':
          h.onToggleKeepAwake();
          break;
        case 'toggle_mute':
          h.onToggleMute();
          break;
        case 'set_volume':
          h.onSetVolume(action.percent);
          break;
        case 'capture_screenshot':
          h.onCaptureScreenshot();
          break;
        case 'capture_region':
          h.onCaptureRegion();
          break;
        case 'run_ocr':
          h.onRunOcr();
          break;
        case 'toggle_eye_break':
          h.onToggleEyeBreak();
          break;
        case 'toggle_hydration':
          h.onToggleHydration();
          break;
        case 'trigger_eye_break_now':
          h.onTriggerEyeBreakNow();
          break;
        case 'skip_eye_break':
          h.onSkipEyeBreak();
          break;
        case 'write_clipboard':
          h.onWriteClipboard(action.text);
          break;
        case 'pick_screen_color':
          h.onPickScreenColor();
          break;
        case 'launch_app':
          h.onLaunchApp(action.target, action.name);
          break;
        case 'run_routine':
          h.onRunRoutineById(action.id);
          break;
        case 'ask_ai_clipboard':
          h.onAskAiClipboard(action.text);
          break;
        case 'island_interaction':
          h.onIslandInteraction(action.active);
          break;
        case 'start_focus_minutes':
          h.onStartFocusMinutes(action.minutes);
          break;
        case 'toggle_pin_window':
          h.onTogglePinWindow();
          break;
        case 'unpin_all_windows':
          h.onUnpinAllWindows();
          break;
        case 'notify_island':
          h.onNotifyIsland(action.label, action.tone);
          break;
      }
    }).then((fn) => {
      unlistenAction = fn;
    });

    return () => {
      unlistenReady?.();
      unlistenAction?.();
    };
  }, [inTauri]);

  const handleDismissOnboarding = useCallback(() => {
    markOnboardingCompleted();
    setShowOnboarding(false);
  }, []);

  return (
    <div
      className={`${
        inTauri ? 'h-screen overflow-hidden' : 'min-h-screen'
      } flex flex-col bg-[#0B0B0A] text-[#F5F2EB]`}
    >
      <video
        ref={videoRef}
        playsInline
        muted
        aria-hidden="true"
        className="fixed top-0 left-0 w-1 h-1 opacity-0 pointer-events-none -z-50"
      />

      <OnboardingModal
        open={showOnboarding}
        islandPosition={settings.islandPosition}
        airGestureEnabled={settings.airGestureEnabled}
        peekGuardEnabled={settings.peekGuardEnabled}
        onChangeIslandPosition={(islandPosition) => updateSettings({ islandPosition })}
        onToggleAirGesture={() =>
          updateSettings({ airGestureEnabled: !settings.airGestureEnabled })
        }
        onTogglePeekGuard={() =>
          updateSettings({ peekGuardEnabled: !settings.peekGuardEnabled })
        }
        onClose={handleDismissOnboarding}
        onOpenRoutines={() => setActiveView('routines')}
      />

      <PeekGuardCurtain
        open={peekCurtainOpen}
        faceCount={latestSample?.faceCount ?? 2}
        peekDirection={peekDirection}
        isSimulation={peekIsSimulation}
        onDismiss={handleDismissPeek}
        onDisablePeekGuard={() => {
          updateSettings({ peekGuardEnabled: false });
          handleDismissPeek();
        }}
      />

      {!inTauri && (
        <DynamicIsland
          companionState={companionState}
          gazeX={activeGazeX}
          gazeY={activeGazeY}
          peekDirection={peekDirection}
          calmMode={settings.calmEyesMode}
          eyeStyle={settings.eyeStyle}
          autoHideIsland={settings.autoHideIsland}
          islandPosition={settings.islandPosition}
          hoverSensitivity={settings.hoverSensitivity}
          eyeBreakEnabled={settings.eyeBreakEnabled}
          eyeBreakIntervalMinutes={settings.eyeBreakIntervalMinutes}
          eyeBreakDurationSeconds={settings.eyeBreakDurationSeconds}
          eyeBreakRemainingSec={eyeBreakRemainingSec}
          hydrationEnabled={settings.hydrationEnabled}
          hydrationIntervalMinutes={settings.hydrationIntervalMinutes}
          cameraActive={cameraStatus === 'ready'}
          isPaused={isPaused}
          handDetected={handDetected}
          islandEvent={islandEvent}
          airGestureEnabled={settings.airGestureEnabled}
          peekGuardEnabled={settings.peekGuardEnabled}
          primaryRoutineName={settings.routines[0]?.name ?? ''}
          focusDistracted={focusDistracted}
          isAudioPlaying={effectiveAudioPlaying}
          currentTrack={currentTrack}
          trackProgressSec={effectiveTrackProgressSec}
          focusActive={focusActive}
          focusSessionActive={focusSessionActive}
          focusMinutes={settings.focusMinutes}
          focusRemainingSec={focusRemainingSec}
          volumeOverlay={volumeOverlay}
          lastGesture={lastGesture}
          holdPreview={holdPreview}
          shelfItems={shelfItems}
          aiProvider={settings.aiConfig.provider}
          hasAiKey={Boolean(settings.aiConfig.apiKey.trim())}
          aiBusy={aiBusy}
          recentAiMessages={recentAiMessages}
          systemStatus={systemStatus}
          toolsState={toolsState}
          keepAwakeEnabled={keepAwakeEnabled}
          livePickingColor={livePickingColor}
          quickApps={installedApps}
          routinesSummary={routinesSummary}
          onClearAiChat={handleClearAiChat}
          onToggleCamera={() => (cameraStatus === 'ready' ? stopCamera() : startCamera())}
          onTogglePause={() => setIsPaused((p) => !p)}
          onToggleAirGesture={() =>
            updateSettings({ airGestureEnabled: !settings.airGestureEnabled })
          }
          onTogglePeekGuard={() =>
            updateSettings({ peekGuardEnabled: !settings.peekGuardEnabled })
          }
          onRunPrimaryRoutine={() => handleRunRoutine()}
          onOpenRoutines={() => setActiveView('routines')}
          onToggleAudio={toggleAudio}
          onNextTrack={() => cycleTrack(1)}
          onPrevTrack={() => cycleTrack(-1)}
          onToggleFocus={handleToggleFocus}
          onSaveFocusMinutes={handleSaveFocusMinutes}
          onResetFocus={handleResetFocus}
          onEndFocus={handleEndFocus}
          onRunAiPrompt={handleRunAiPrompt}
          onOpenAiSettings={() => setActiveView('ai')}
          onDropShelfData={handleDropShelfData}
          onCopyShelfFile={copyFileToClipboard}
          onClearShelf={() => setShelfItems([])}
          onRemoveShelfItem={(id) => setShelfItems((prev) => prev.filter((i) => i.id !== id))}
          onUpdateToolsState={setToolsState}
          onToggleKeepAwake={handleToggleKeepAwake}
          onToggleMute={handleToggleMute}
          onSetVolume={applyVolume}
          onCaptureScreenshot={inTauri ? handleCaptureScreenshot : undefined}
          onCaptureRegion={inTauri ? handleCaptureRegion : undefined}
          onRunOcr={inTauri ? handleRunOcr : undefined}
          onToggleEyeBreak={() => updateSettings({ eyeBreakEnabled: !settings.eyeBreakEnabled })}
          onToggleHydration={() => updateSettings({ hydrationEnabled: !settings.hydrationEnabled })}
          onTriggerEyeBreakNow={handleTriggerEyeBreakNow}
          onSkipEyeBreak={handleSkipEyeBreak}
          onWriteClipboard={handleWriteClipboardText}
          onPickScreenColor={handlePickScreenColor}
          onLaunchApp={handleLaunchAppDirect}
          onRunRoutineById={(id) => handleRunRoutine(id)}
          onAskAiClipboard={handleAskAiWithClipboard}
          onStartFocusMinutes={handleStartFocusMinutes}
          onTogglePinWindow={() => {
            void handleTogglePinWindow();
          }}
          onUnpinAllWindows={() => {
            void handleUnpinAllWindows();
          }}
          onNotifyIsland={(label, tone) => pushIslandEvent(label, tone ?? 'volt', 3200)}
        />
      )}

      <div className={`flex-1 min-h-0 flex flex-col md:flex-row ${inTauri ? '' : 'pt-14'}`}>
        {/* Left Navigation Sidebar */}
        <aside
          className={`md:w-[232px] shrink-0 bg-[#0E0E0C] border-b md:border-b-0 md:border-r border-[#22221E] flex flex-col justify-between p-4 gap-4 ${
            !inTauri ? 'md:sticky md:top-14 md:h-[calc(100vh-3.5rem)]' : ''
          }`}
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <GestryLogoMark className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <span className="block text-sm font-extrabold tracking-tight leading-none">
                    GESTRY
                  </span>
                  <span className="mt-0.5 block font-mono-num text-[10px] text-[var(--ink-muted)]">
                    {cameraStatus === 'ready' ? 'Kamera aktif' : 'Kamera siaga'}
                  </span>
                </div>
              </div>

              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-full shrink-0 ${
                  cameraStatus === 'ready' ? 'bg-[var(--good)]' : 'bg-[#4E4C45]'
                }`}
              />
            </div>

            <nav aria-label="Navigasi utama" className="space-y-4">
              {(
                [
                  {
                    group: 'UTAMA',
                    items: [
                      { id: 'home', label: 'Ringkasan', Icon: GridIcon },
                      { id: 'routines', label: 'Mode Aktivitas', Icon: LayersIcon },
                      { id: 'tools', label: 'Tools Harian', Icon: WrenchIcon },
                      { id: 'history', label: 'Riwayat', Icon: ClockIcon },
                    ],
                  },
                  {
                    group: 'KONTROL',
                    items: [
                      { id: 'gestures', label: 'Gestur', Icon: HandWaveIcon },
                      { id: 'ai', label: 'Asisten AI', Icon: SparkIcon },
                      { id: 'settings', label: 'Pengaturan', Icon: SlidersIcon },
                    ],
                  },
                ] as const
              ).map(({ group, items }) => (
                <div key={group} className="space-y-1">
                  <p className="hidden md:block px-3 pb-0.5 font-mono-num text-[10px] font-bold tracking-wider text-[#6D695F]">
                    {group}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-1 gap-1">
                    {items.map(({ id, label, Icon }) => {
                      const active = activeView === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setActiveView(id)}
                          aria-current={active ? 'page' : undefined}
                          className={`flex items-center gap-2.5 min-h-[36px] px-3 py-2 rounded-[6px] text-xs font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-bold'
                              : 'bg-transparent text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[#181815]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate flex-1 text-left">{label}</span>
                          {id === 'settings' && updateInfo?.status === 'update_available' && (
                            <span
                              aria-label="Pembaruan tersedia"
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                active ? 'bg-[var(--accent-ink)]' : 'bg-[var(--accent)]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#22221E]">
            <button
              type="button"
              onClick={() => (cameraStatus === 'ready' ? stopCamera() : startCamera())}
              className={`w-full inline-flex items-center justify-center gap-2 min-h-[36px] px-3 py-2 rounded-[6px] text-xs font-bold cursor-pointer ${
                cameraStatus === 'ready'
                  ? 'brutal-btn bg-[var(--surface-subtle)] text-[var(--ink)]'
                  : 'brutal-btn-accent font-extrabold'
              }`}
            >
              {cameraStatus === 'ready' ? (
                <>
                  <CameraOffIcon className="w-4 h-4" />
                  <span>Matikan Kamera</span>
                </>
              ) : (
                <>
                  <CameraIcon className="w-4 h-4" />
                  <span>Nyalakan Kamera</span>
                </>
              )}
            </button>

            {inTauri && (
              <button
                type="button"
                onClick={() => {
                  toggleIslandWindow().then((vis) => {
                    if (typeof vis === 'boolean') setIslandVisible(vis);
                  });
                }}
                title="Tampilkan atau sembunyikan Dynamic Island (Alt+G)"
                className="w-full brutal-btn flex items-center justify-between gap-2 min-h-[32px] px-2.5 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer"
              >
                <span className="truncate">
                  {islandVisible ? 'Sembunyikan Island' : 'Tampilkan Island'}
                </span>
                <kbd className="font-mono-num text-[9px] font-bold px-1.5 py-[1px] rounded bg-[#0B0B0A] border border-[#32322C] text-[var(--accent)] shrink-0">
                  Alt+G
                </kbd>
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                aria-label={settings.soundEnabled ? 'Matikan efek suara' : 'Nyalakan efek suara'}
                title={settings.soundEnabled ? 'Suara Aktif' : 'Suara Mati'}
                className="brutal-btn inline-flex items-center justify-center min-w-[36px] min-h-[34px] rounded-[6px] cursor-pointer shrink-0"
              >
                {settings.soundEnabled ? (
                  <VolumeIcon className="w-4 h-4" />
                ) : (
                  <VolumeMuteIcon className="w-4 h-4 text-[var(--ink-muted)]" />
                )}
              </button>

              {inTauri ? (
                <button
                  type="button"
                  onClick={() => hideDashboardWindow()}
                  title="Sembunyikan dashboard ke System Tray (Dynamic Island tetap aktif)"
                  className="brutal-btn flex-1 min-h-[34px] px-2.5 py-1 rounded-[6px] hover:border-[var(--danger)] hover:text-[var(--danger)] text-[11px] font-semibold cursor-pointer truncate"
                >
                  Sembunyikan ke Tray
                </button>
              ) : (
                <span className="text-[11px] text-[var(--ink-muted)] font-mono-num truncate">
                  Suara: {settings.soundEnabled ? 'ON' : 'OFF'}
                </span>
              )}
            </div>
          </div>
        </aside>

        {/* Right Scrollable Content Pane */}
        <main
          ref={mainPaneRef}
          className="flex-1 min-w-0 overflow-y-auto px-6 sm:px-8 py-6"
        >
          <div className="max-w-5xl mx-auto">
            {activeView === 'home' && (
              <DailyHome
                cameraStatus={cameraStatus}
                loadingMessage={loadingMessage}
                cameraError={cameraError}
                showRawCamera={settings.showRawCamera}
                mediaStream={mediaStream}
                sample={latestSample}
                companionState={companionState}
                gazeX={activeGazeX}
                gazeY={activeGazeY}
                peekDirection={peekDirection}
                calmMode={settings.calmEyesMode}
                eyeStyle={settings.eyeStyle}
                airGestureEnabled={settings.airGestureEnabled}
                peekGuardEnabled={settings.peekGuardEnabled}
                routines={settings.routines}
                focusActive={focusActive}
                focusSessionActive={focusSessionActive}
                focusMinutes={settings.focusMinutes}
                focusRemainingSec={focusRemainingSec}
                reminders={toolsState.reminders}
                isAudioPlaying={effectiveAudioPlaying}
                aiBusy={aiBusy}
                currentTrack={currentTrack}
                trackProgressSec={effectiveTrackProgressSec}
                volumePercent={volumePercent}
                holdPreview={holdPreview}
                onStartCamera={startCamera}
                onToggleAirGesture={() =>
                  updateSettings({ airGestureEnabled: !settings.airGestureEnabled })
                }
                onTogglePeekGuard={() =>
                  updateSettings({ peekGuardEnabled: !settings.peekGuardEnabled })
                }
                onRunRoutine={handleRunRoutine}
                onOpenRoutines={() => setActiveView('routines')}
                onToggleFocus={handleToggleFocus}
                onSaveFocusMinutes={handleSaveFocusMinutes}
                onResetFocus={handleResetFocus}
                onEndFocus={handleEndFocus}
                onSaveReminders={(reminders) =>
                  setToolsState((prev) => ({ ...prev, reminders }))
                }
                onNotifyIsland={(label, tone) => pushIslandEvent(label, tone ?? 'volt', 3200)}
                onToggleRawCamera={() =>
                  updateSettings({ showRawCamera: !settings.showRawCamera })
                }
                onToggleAudio={toggleAudio}
                onNextTrack={() => cycleTrack(1)}
                onPrevTrack={() => cycleTrack(-1)}
                onVolumeChange={applyVolume}
                onPointerGaze={(x, y) => setPointerGaze({ x, y })}
              />
            )}

            {activeView === 'routines' && (
              <RoutinesView
                routines={settings.routines}
                installedApps={installedApps}
                onSaveRoutines={(routines) => {
                  const validIds = new Set(routines.map((r) => r.id));
                  const cleanedBindings = { ...settings.gestureBindings };
                  for (const g of Object.keys(cleanedBindings) as GestureType[]) {
                    const actionId = cleanedBindings[g];
                    const rid = getRoutineIdFromAction(actionId);
                    if (rid && !validIds.has(rid)) {
                      cleanedBindings[g] = 'none';
                    }
                  }
                  updateSettings({ routines, gestureBindings: cleanedBindings });
                }}
                onRunRoutine={handleRunRoutine}
              />
            )}

            {activeView === 'tools' && (
              <ToolsView
                toolsState={toolsState}
                keepAwakeEnabled={keepAwakeEnabled}
                livePickingColor={livePickingColor}
                onUpdateToolsState={setToolsState}
                onToggleKeepAwake={handleToggleKeepAwake}
                onPickScreenColor={handlePickScreenColor}
                onWriteClipboard={handleWriteClipboardText}
                onCaptureScreenshot={inTauri ? handleCaptureScreenshot : undefined}
                onCaptureRegion={inTauri ? handleCaptureRegion : undefined}
                onRunOcr={inTauri ? handleRunOcr : undefined}
                onAskAiWithText={handleAskAiWithClipboard}
                pinnedWindowTitle={systemStatus.pinnedWindowTitle}
                pinShortcut={settings.globalShortcuts.pinWindow}
                onTogglePinWindow={inTauri ? handleTogglePinWindow : undefined}
                onUnpinAllWindows={inTauri ? handleUnpinAllWindows : undefined}
                onNotifyIsland={(label, tone) => pushIslandEvent(label, tone ?? 'volt', 3200)}
              />
            )}

            {activeView === 'history' && (
              <HistoryView
                todayLog={todayLog}
                recentLogs={recentLogs}
                onResetLogs={() => {
                  clearAllLogs();
                  setTodayLog(createEmptyDailyLog());
                }}
              />
            )}

            {activeView === 'gestures' && (
              <GesturesView
                bindings={settings.gestureBindings}
                routines={settings.routines}
                airGestureEnabled={settings.airGestureEnabled}
                pinchVolumeEnabled={settings.pinchVolumeEnabled}
                cameraActive={cameraStatus === 'ready'}
                onUpdateBinding={(gesture, action) =>
                  updateSettings({
                    gestureBindings: { ...settings.gestureBindings, [gesture]: action },
                  })
                }
                onResetBindings={() =>
                  updateSettings({ gestureBindings: { ...DEFAULT_GESTURE_BINDINGS } })
                }
                onSimulateGesture={handleSimulateGesture}
                onToggleAirGesture={() =>
                  updateSettings({ airGestureEnabled: !settings.airGestureEnabled })
                }
                onTogglePinchVolume={() =>
                  updateSettings({ pinchVolumeEnabled: !settings.pinchVolumeEnabled })
                }
                onStartCamera={startCamera}
              />
            )}

            {activeView === 'ai' && (
              <AiAssistantView
                aiConfig={settings.aiConfig}
                aiBusy={aiBusy}
                aiMessages={aiMessages}
                lastAiResult={lastAiResult}
                aiError={aiError}
                onRunAiPrompt={handleRunAiPrompt}
                onClearAiChat={handleClearAiChat}
                onUpdateAiConfig={handleUpdateAiConfig}
                onReadClipboardText={handleReadClipboardForAi}
                onCaptureOcrText={inTauri ? handleCaptureOcrForAi : undefined}
                prefilledContext={pendingAiContext}
                onConsumePrefilledContext={() => setPendingAiContext(null)}
              />
            )}

            {activeView === 'settings' && (
              <SettingsView
                settings={settings}
                previewMood={previewMood}
                monitors={monitors}
                updateInfo={updateInfo}
                checkingUpdate={checkingUpdate}
                onUpdateSettings={updateSettings}
                onSimulatePeek={handleSimulatePeek}
                onPreviewMood={setPreviewMood}
                onTriggerIslandEvent={pushIslandEvent}
                onRefreshMonitors={refreshMonitors}
                onCheckUpdate={() => handleCheckUpdate(true)}
                onOpenDownloadUrl={(url) => openExternalTarget(url)}
                onOpenOnboarding={() => setShowOnboarding(true)}
                onTriggerEyeBreakNow={handleTriggerEyeBreakNow}
                onTriggerHydrationNow={handleTriggerHydrationNow}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
