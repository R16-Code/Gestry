import { useEffect, useMemo, useRef, useState } from 'react';
import { AI_PROVIDERS } from '../core/aiAssistant';
import { GESTURE_LABELS } from '../core/gestureRecognizer';
import { evaluateMathPrompt } from '../core/smartTools';
import { DEFAULT_TOOLS_STATE } from '../core/storage';
import { fileToThumbnailDataUrl, formatBytes } from '../core/thumbnail';
import type {
  AiChatMessage,
  AiProviderId,
  AudioAppSession,
  CompanionState,
  EyeStyleId,
  GestureEvent,
  GestureHoldPreview,
  HoverSensitivity,
  IslandEvent,
  IslandPosition,
  IslandWindowMode,
  ShelfItem,
  SpotifyTrack,
  SystemStatusSummary,
  ToolsWorkspaceState,
} from '../core/types';
import {
  isTauriRuntime,
  listAudioSessions,
  setAudioSessionMute,
  setAudioSessionVolume,
} from '../platform/tauriBridge';
import { GestryEyes, type EyeEventReaction } from './GestryEyes';
import {
  CameraIcon,
  CaptureIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  FolderIcon,
  HandWaveIcon,
  LayersIcon,
  PauseIcon,
  PlayIcon,
  ShieldIcon,
  SparkIcon,
  TrashIcon,
} from './Icons';

const SHORT_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
] as const;

function readNowClock(d = new Date()) {
  return {
    hh: String(d.getHours()).padStart(2, '0'),
    mm: String(d.getMinutes()).padStart(2, '0'),
    dateLabel: `${SHORT_DAYS[d.getDay()]} ${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`,
  };
}

type DrawerTab = 'main' | 'timer' | 'ai' | 'shelf' | 'tools';
type MiniToolTab = 'notes' | 'clipboard' | 'snippets' | 'color' | 'awake';

const DRAWER_TABS: { id: DrawerTab; label: string }[] = [
  { id: 'main', label: 'Utama' },
  { id: 'timer', label: 'Timer' },
  { id: 'ai', label: 'AI' },
  { id: 'shelf', label: 'Shelf' },
  { id: 'tools', label: 'Tools' },
];

const TIMER_PRESETS = [5, 15, 25, 45];

const QUICK_ISLAND_AI = [
  { label: 'Cuaca Jakarta', prompt: 'Cuaca Jakarta hari ini' },
  { label: '15% dari 480rb', prompt: '15% dari 480rb' },
  { label: 'Cari di Google', prompt: 'Cari di Google berita teknologi hari ini' },
  { label: 'Mode Kerja', prompt: 'Jalankan Mode Kerja' },
];

const BUILTIN_SYSTEM_APPS: { name: string; target: string }[] = [
  { name: 'Task Manager', target: 'task manager' },
  { name: 'Windows Settings', target: 'settings' },
  { name: 'Control Panel', target: 'control panel' },
  { name: 'File Explorer', target: 'file explorer' },
  { name: 'Command Prompt', target: 'cmd' },
  { name: 'PowerShell', target: 'powershell' },
  { name: 'Paint', target: 'paint' },
  { name: 'Snipping Tool', target: 'snipping tool' },
  { name: 'Device Manager', target: 'device manager' },
  { name: 'Resource Monitor', target: 'resource monitor' },
  { name: 'Bluetooth Settings', target: 'bluetooth settings' },
  { name: 'Wi-Fi Settings', target: 'wifi settings' },
  { name: 'Sound Settings', target: 'sound settings' },
  { name: 'Display Settings', target: 'display settings' },
  { name: 'Notepad', target: 'notepad' },
  { name: 'Calculator', target: 'calculator' },
  { name: 'Terminal', target: 'terminal' },
];

type PaletteItem =
  | {
      id: string;
      kind: 'math';
      badge: 'HITUNG';
      title: string;
      subtitle: string;
      copyValue: string;
      startsWithMatch: true;
    }
  | {
      id: string;
      kind: 'routine';
      badge: 'MODE';
      title: string;
      subtitle: string;
      routineId: string;
      startsWithMatch: boolean;
    }
  | {
      id: string;
      kind: 'snippet';
      badge: 'SNIPPET';
      title: string;
      subtitle: string;
      copyValue: string;
      startsWithMatch: boolean;
    }
  | {
      id: string;
      kind: 'app';
      badge: 'APP' | 'SISTEM';
      title: string;
      subtitle: string;
      target: string;
      startsWithMatch: boolean;
    }
  | {
      id: string;
      kind: 'action';
      badge: 'AKSI';
      title: string;
      subtitle: string;
      actionKey: string;
      numberValue?: number;
      startsWithMatch: boolean;
    };

const BUILTIN_QUICK_ACTIONS: {
  actionKey: string;
  keywords: string[];
  title: string;
  subtitle: string;
}[] = [
  {
    actionKey: 'toggle_pin_window',
    keywords: ['pin', 'always on top', 'tempel', 'topmost'],
    title: 'Pin / Lepas Jendela Always-on-Top',
    subtitle: 'Kunci jendela aktif selalu di atas (0 ms)',
  },
  {
    actionKey: 'open_mixer',
    keywords: ['mixer', 'volume mixer', 'app volume'],
    title: 'Buka Volume Mixer per Aplikasi',
    subtitle: 'Atur volume & mute tiap aplikasi di Island',
  },
  {
    actionKey: 'toggle_mute',
    keywords: ['mute', 'bisu', 'unmute'],
    title: 'Toggle Mute Speaker',
    subtitle: 'Bisukan / nyalakan audio sistem Windows',
  },
  {
    actionKey: 'run_ocr',
    keywords: ['ocr', 'baca teks', 'salin teks'],
    title: 'OCR Teks Layar (Offline)',
    subtitle: 'Pilih area layar dan salin teks otomatis',
  },
  {
    actionKey: 'capture_region',
    keywords: ['capture', 'crop', 'area', 'snip'],
    title: 'Capture Area ke Shelf',
    subtitle: 'Potong area layar ke Shelf & Clipboard',
  },
  {
    actionKey: 'capture_screenshot',
    keywords: ['screenshot', 'tangkap layar', 'ss'],
    title: 'Screenshot Layar Penuh',
    subtitle: 'Tangkap seluruh layar ke Shelf & Clipboard',
  },
  {
    actionKey: 'pick_color',
    keywords: ['warna', 'color', 'pipet', 'eyedropper', 'hex'],
    title: 'Ambil Warna Layar (Color Picker)',
    subtitle: 'Klik piksel mana saja untuk salin kode HEX',
  },
  {
    actionKey: 'toggle_awake',
    keywords: ['awake', 'keep awake', 'layar nyala', 'anti sleep'],
    title: 'Toggle Keep Awake',
    subtitle: 'Tahan layar Windows tetap menyala',
  },
  {
    actionKey: 'toggle_camera',
    keywords: ['kamera', 'camera', 'webcam'],
    title: 'Nyalakan / Matikan Kamera Gestry',
    subtitle: 'Toggle pelacakan wajah & gestur udara',
  },
  {
    actionKey: 'toggle_peek',
    keywords: ['peek', 'anti intip', 'privasi'],
    title: 'Toggle Peek Guard Anti-Intip',
    subtitle: 'Aktifkan / matikan tirai proteksi multi-wajah',
  },
  {
    actionKey: 'eye_break_now',
    keywords: ['istirahat', 'mata', '20-20-20', 'break'],
    title: 'Mulai Istirahat Mata Sekarang',
    subtitle: 'Jalankan timer istirahat 20-20-20 seketika',
  },
];

interface DynamicIslandProps {
  companionState: CompanionState;
  gazeX: number;
  gazeY: number;
  peekDirection: number;
  calmMode: boolean;
  eyeStyle?: EyeStyleId;
  eyeBreakEnabled?: boolean;
  eyeBreakIntervalMinutes?: number;
  eyeBreakDurationSeconds?: number;
  eyeBreakRemainingSec?: number;
  hydrationEnabled?: boolean;
  hydrationIntervalMinutes?: number;
  autoHideIsland?: boolean;
  islandPosition?: IslandPosition;
  hoverSensitivity?: HoverSensitivity;
  inStandaloneWindow?: boolean;
  cameraActive: boolean;
  isPaused: boolean;
  handDetected: boolean;
  islandEvent: IslandEvent | null;
  airGestureEnabled: boolean;
  peekGuardEnabled: boolean;
  primaryRoutineName?: string;
  focusDistracted?: boolean;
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
  recentAiMessages?: AiChatMessage[];
  systemStatus?: SystemStatusSummary;
  toolsState?: ToolsWorkspaceState;
  keepAwakeEnabled?: boolean;
  livePickingColor?: string | null;
  quickApps?: { name: string; target: string }[];
  routinesSummary?: { id: string; name: string; appCount: number }[];
  externalDragHover?: boolean;
  shelfDropPulse?: number;
  quickAiPulse?: number;
  onToggleCamera: () => void;
  onTogglePause: () => void;
  onToggleAirGesture: () => void;
  onTogglePeekGuard: () => void;
  onRunPrimaryRoutine: () => void;
  onOpenRoutines?: () => void;
  onToggleAudio: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onToggleFocus: () => void;
  onSaveFocusMinutes: (minutes: number) => void;
  onResetFocus: () => void;
  onEndFocus: () => void;
  onRunAiPrompt: (prompt: string) => Promise<void>;
  onClearAiChat?: () => void;
  onOpenAiSettings: () => void;
  onDropShelfData: (
    title: string,
    content: string,
    kind: ShelfItem['kind'],
    meta?: { filePath?: string; previewUrl?: string; sizeLabel?: string }
  ) => void;
  onOpenShelfFile?: (path: string) => void;
  onRevealShelfFile?: (path: string) => void;
  onCopyShelfFile?: (path: string) => Promise<boolean>;
  onClearShelf?: () => void;
  onRemoveShelfItem: (id: string) => void;
  onUpdateToolsState?: (next: ToolsWorkspaceState) => void;
  onToggleKeepAwake?: () => void;
  onToggleMute?: () => void;
  onSetVolume?: (percent: number) => void;
  onCaptureScreenshot?: () => void;
  onCaptureRegion?: () => void;
  onRunOcr?: () => void;
  onToggleEyeBreak?: () => void;
  onToggleHydration?: () => void;
  onTriggerEyeBreakNow?: () => void;
  onSkipEyeBreak?: () => void;
  onWriteClipboard?: (text: string) => void;
  onPickScreenColor?: () => Promise<string | null>;
  onLaunchApp?: (target: string, name?: string) => void;
  onRunRoutineById?: (id: string) => void;
  onAskAiClipboard?: (text: string) => void;
  onStartFocusMinutes?: (minutes: number) => void;
  onTogglePinWindow?: () => void;
  onUnpinAllWindows?: () => void;
  onNotifyIsland?: (label: string, tone?: IslandEvent['tone']) => void;
  onExpandedChange?: (expanded: boolean) => void;
  onWindowModeChange?: (mode: IslandWindowMode) => void;
  onOpenDashboard?: () => void;
  onHideIsland?: () => void;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatNetSpeed(kbps?: number | null): string {
  if (typeof kbps !== 'number' || !Number.isFinite(kbps) || kbps < 0) return '0 KB/s';
  if (kbps >= 1024) return `${(kbps / 1024).toFixed(1)} MB/s`;
  return `${Math.round(kbps)} KB/s`;
}

function formatAudioDeviceLabel(raw?: string): string {
  if (!raw || !raw.trim()) return 'Default';
  const stripped = raw.split('(')[0].replace(/[()]+/g, '').trim();
  return stripped || raw.replace(/[()]+/g, '').trim() || 'Default';
}

export function DynamicIsland({
  companionState,
  gazeX,
  gazeY,
  peekDirection,
  calmMode,
  eyeStyle = 'neo',
  eyeBreakEnabled = false,
  eyeBreakIntervalMinutes = 20,
  eyeBreakDurationSeconds = 20,
  eyeBreakRemainingSec = 0,
  hydrationEnabled = false,
  hydrationIntervalMinutes = 60,
  autoHideIsland = false,
  islandPosition = 'top_center',
  hoverSensitivity = 'normal',
  inStandaloneWindow = false,
  cameraActive,
  isPaused,
  handDetected,
  islandEvent,
  airGestureEnabled,
  peekGuardEnabled,
  primaryRoutineName = 'Mode Kerja',
  focusDistracted = false,
  isAudioPlaying,
  currentTrack,
  trackProgressSec,
  focusActive,
  focusSessionActive,
  focusMinutes,
  focusRemainingSec,
  volumeOverlay,
  lastGesture,
  holdPreview,
  shelfItems,
  aiProvider,
  hasAiKey,
  aiBusy,
  recentAiMessages = [],
  systemStatus,
  toolsState = DEFAULT_TOOLS_STATE,
  keepAwakeEnabled = false,
  livePickingColor = null,
  externalDragHover,
  shelfDropPulse,
  quickAiPulse,
  onToggleCamera,
  onTogglePause,
  onToggleAirGesture,
  onTogglePeekGuard,
  onRunPrimaryRoutine,
  onOpenRoutines,
  onToggleAudio,
  onNextTrack,
  onPrevTrack,
  onToggleFocus,
  onSaveFocusMinutes,
  onResetFocus,
  onEndFocus,
  onRunAiPrompt,
  onClearAiChat,
  onOpenAiSettings,
  onDropShelfData,
  onOpenShelfFile,
  onRevealShelfFile,
  onCopyShelfFile,
  onClearShelf,
  onRemoveShelfItem,
  onUpdateToolsState,
  onToggleKeepAwake,
  onToggleMute,
  onSetVolume,
  onCaptureScreenshot,
  onCaptureRegion,
  onRunOcr,
  onToggleEyeBreak,
  onToggleHydration,
  onTriggerEyeBreakNow,
  onSkipEyeBreak,
  onWriteClipboard,
  onPickScreenColor,
  onLaunchApp,
  onRunRoutineById,
  onAskAiClipboard,
  onStartFocusMinutes,
  onTogglePinWindow,
  onUnpinAllWindows,
  onNotifyIsland,
  quickApps = [],
  routinesSummary = [],
  onExpandedChange,
  onWindowModeChange,
  onOpenDashboard,
  onHideIsland,
}: DynamicIslandProps) {
  const [expanded, setExpanded] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('main');
  const [timerMode, setTimerMode] = useState<'countdown' | 'reminder' | 'wellness'>('countdown');
  const [timerDraftMinutes, setTimerDraftMinutes] = useState(String(focusMinutes));
  const [dragHover, setDragHover] = useState(false);
  const [shelfDraft, setShelfDraft] = useState('');
  const [aiInput, setAiInput] = useState('');
  const [paletteIndex, setPaletteIndex] = useState(-1);
  const [showMixer, setShowMixer] = useState(false);
  const [audioSessions, setAudioSessions] = useState<AudioAppSession[]>([]);
  const [mixerLoading, setMixerLoading] = useState(false);
  const [copiedAiId, setCopiedAiId] = useState<string | null>(null);
  const [miniTool, setMiniTool] = useState<MiniToolTab>('notes');
  const [miniCheckDraft, setMiniCheckDraft] = useState('');
  const [miniClipSearch, setMiniClipSearch] = useState('');
  const [miniSnipLabel, setMiniSnipLabel] = useState('');
  const [miniSnipContent, setMiniSnipContent] = useState('');
  const [miniRemTime, setMiniRemTime] = useState(() => {
    const d = new Date(Date.now() + 15 * 60_000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [miniRemLabel, setMiniRemLabel] = useState('');
  const [miniCopiedId, setMiniCopiedId] = useState<string | null>(null);
  const [feedbackItemId, setFeedbackItemId] = useState<{ id: string; text: string } | null>(null);
  const [islandHovered, setIslandHovered] = useState(false);
  const [hoverGrace, setHoverGrace] = useState(false);
  const hoverGraceTimerRef = useRef<number | null>(null);
  const hoverEnterTimerRef = useRef<number | null>(null);
  const [islandPointerGaze, setIslandPointerGaze] = useState({ x: 0, y: 0 });
  const [nowClock, setNowClock] = useState(() => readNowClock());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const aiListRef = useRef<HTMLDivElement | null>(null);
  const aiInputRef = useRef<HTMLInputElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const pickingFileRef = useRef(false);

  useEffect(() => {
    const syncClock = () => setNowClock(readNowClock());
    const id = window.setInterval(syncClock, 10_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (drawerTab === 'ai' && aiListRef.current) {
      aiListRef.current.scrollTop = aiListRef.current.scrollHeight;
    }
  }, [drawerTab, recentAiMessages.length, aiBusy]);

  useEffect(() => {
    setTimerDraftMinutes(String(focusMinutes));
  }, [focusMinutes]);

  useEffect(() => {
    if ((shelfDropPulse ?? 0) > 0) {
      setDrawerTab('shelf');
      setExpanded(true);
    }
  }, [shelfDropPulse]);

  useEffect(() => {
    if ((quickAiPulse ?? 0) > 0) {
      setDrawerTab('ai');
      setExpanded(true);
      window.setTimeout(() => aiInputRef.current?.focus(), 80);
    }
  }, [quickAiPulse]);

  useEffect(() => {
    return () => {
      if (hoverGraceTimerRef.current !== null) {
        window.clearTimeout(hoverGraceTimerRef.current);
      }
      if (hoverEnterTimerRef.current !== null) {
        window.clearTimeout(hoverEnterTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    onExpandedChange?.(expanded);
  }, [expanded, onExpandedChange]);

  useEffect(() => {
    if (!expanded) {
      setShowMixer(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  useEffect(() => {
    if (!expanded || drawerTab !== 'main' || !showMixer || !isTauriRuntime()) return;
    let alive = true;
    const refreshSessions = async (showSpinner = false) => {
      if (showSpinner) setMixerLoading(true);
      const list = await listAudioSessions();
      if (!alive) return;
      setAudioSessions(list);
      if (showSpinner) setMixerLoading(false);
    };
    refreshSessions(true);
    const id = window.setInterval(() => {
      refreshSessions(false);
    }, 2500);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [drawerTab, expanded, showMixer]);

  useEffect(() => {
    if (!expanded) return;
    let pickResetTimer: number | null = null;
    const onFocusBack = () => {
      if (!pickingFileRef.current) return;
      pickResetTimer = window.setTimeout(() => {
        pickingFileRef.current = false;
      }, 250);
    };
    window.addEventListener('focus', onFocusBack);

    if (inStandaloneWindow) {
      const onBlur = () => {
        if (pickingFileRef.current) return;
        setExpanded(false);
      };
      window.addEventListener('blur', onBlur);
      return () => {
        window.removeEventListener('focus', onFocusBack);
        window.removeEventListener('blur', onBlur);
        if (pickResetTimer !== null) window.clearTimeout(pickResetTimer);
      };
    }

    const onDocMouseDown = (e: MouseEvent) => {
      if (pickingFileRef.current) return;
      if (shellRef.current && !shellRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => {
      window.removeEventListener('focus', onFocusBack);
      document.removeEventListener('mousedown', onDocMouseDown);
      if (pickResetTimer !== null) window.clearTimeout(pickResetTimer);
    };
  }, [expanded, inStandaloneWindow]);

  const showGestureBanner = Boolean(lastGesture);
  const showHoldProgress = Boolean(holdPreview.type && holdPreview.progress > 0);
  const showVolume = volumeOverlay !== null;
  const isHandSignaling =
    (handDetected && airGestureEnabled) ||
    islandEvent?.label === 'MENDETEKSI GESTUR...';

  const contextSlide = aiBusy
    ? 'ai'
    : focusActive
      ? 'timer'
      : isAudioPlaying
        ? 'music'
        : focusSessionActive
          ? 'timer'
          : currentTrack
            ? 'music'
            : 'status';

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      if (next) {
        if (contextSlide === 'timer') setDrawerTab('timer');
        else if (contextSlide === 'ai') setDrawerTab('ai');
        else setDrawerTab('main');
      }
      return next;
    });
  };

  const isDragHovering = dragHover || Boolean(externalDragHover);
  const sourceLabel = currentTrack?.sourceLabel ?? 'MEDIA';
  const isDistractionAlert = Boolean(focusDistracted && focusActive);
  const isEyeBreakActive = (eyeBreakRemainingSec ?? 0) > 0;
  const isOverriddenByAlert =
    isDragHovering ||
    Boolean(livePickingColor) ||
    isEyeBreakActive ||
    companionState === 'peek_alert' ||
    isDistractionAlert ||
    showVolume ||
    showGestureBanner ||
    showHoldProgress ||
    isHandSignaling ||
    Boolean(islandEvent) ||
    companionState === 'paused' ||
    companionState === 'away';

  const shouldShowFull =
    expanded ||
    islandHovered ||
    hoverGrace ||
    isDragHovering ||
    Boolean(livePickingColor) ||
    isEyeBreakActive ||
    isDistractionAlert ||
    companionState === 'peek_alert' ||
    showVolume ||
    showGestureBanner ||
    showHoldProgress ||
    isHandSignaling ||
    Boolean(islandEvent) ||
    aiBusy;

  const isSlimMode = Boolean(autoHideIsland && !shouldShowFull);
  const isHoverRich = !expanded && !isSlimMode && (islandHovered || hoverGrace);
  const showStandbyHoverBar = Boolean(
    isHoverRich && !expanded && !isOverriddenByAlert && contextSlide === 'status'
  );
  const windowMode: IslandWindowMode = expanded
    ? 'expanded'
    : isSlimMode
      ? 'slim'
      : isHoverRich
        ? 'hover'
        : 'collapsed';

  useEffect(() => {
    onWindowModeChange?.(windowMode);
  }, [windowMode, onWindowModeChange]);

  const showMusicHero = !isOverriddenByAlert && contextSlide === 'music' && Boolean(currentTrack);
  const fullTrackLabel = currentTrack
    ? `${sourceLabel} · ${currentTrack.title}${
        currentTrack.artist && currentTrack.artist.toUpperCase() !== sourceLabel
          ? ` — ${currentTrack.artist}`
          : ''
      }`
    : '';
  const shouldMarquee = isHoverRich && showMusicHero && fullTrackLabel.length > 34;

  const eyeEventReaction: EyeEventReaction | null = (() => {
    if (showVolume) return 'volume';
    if (!islandEvent) return null;
    const upper = islandEvent.label.toUpperCase();
    if (upper.includes('PENGINGAT')) return 'reminder';
    if (upper.includes('CHARGER')) return 'charging';
    if (upper.includes('BATERAI RENDAH')) return 'battery_low';
    if (upper.includes('MODE BATERAI')) return 'battery_unplug';
    if (upper.includes('TWS') || upper.includes('BLUETOOTH') || upper.includes('AUDIO ·')) {
      return 'bluetooth';
    }
    if (upper.includes('WI-FI TERPUTUS') || upper.includes('OFFLINE')) return 'wifi_off';
    if (upper.includes('WI-FI')) return 'wifi_on';
    return null;
  })();

  const pillHeadline = (() => {
    if (livePickingColor) return `PILIH WARNA ${livePickingColor} · KLIK KIRI`;
    if (isDragHovering) return 'LEPAS UNTUK SIMPAN';
    if (isEyeBreakActive) return `ISTIRAHAT MATA · ${eyeBreakRemainingSec}d`;
    if (companionState === 'peek_alert') return 'ADA ORANG MENGINTIP!';
    if (isDistractionAlert) return `EH, LAGI FOKUS! ${formatClock(focusRemainingSec)}`;
    if (showVolume) return `VOLUME ${volumeOverlay}%`;
    if (showGestureBanner && lastGesture) return lastGesture.actionLabel.toUpperCase();
    if (showHoldProgress && holdPreview.type) return `TAHAN: ${GESTURE_LABELS[holdPreview.type].toUpperCase()}`;
    if (isHandSignaling) return 'MENDETEKSI GESTUR...';
    if (islandEvent) return islandEvent.label;
    if (companionState === 'paused') return 'KAMERA DIJEDA';
    if (companionState === 'away') return 'KAMU SEDANG PERGI';

    switch (contextSlide) {
      case 'music':
        return currentTrack
          ? isHoverRich
            ? fullTrackLabel
            : `${sourceLabel} · ${currentTrack.title}`
          : 'MEDIA · TIDAK ADA AKTIF';
      case 'timer':
        if (focusActive) {
          return isAudioPlaying && currentTrack
            ? `${formatClock(focusRemainingSec)} · ${currentTrack.title}`
            : `TIMER ${formatClock(focusRemainingSec)}`;
        }
        return focusSessionActive
          ? `TIMER JEDA ${formatClock(focusRemainingSec)}`
          : `TIMER ${formatClock(focusRemainingSec)}`;
      case 'ai':
        return aiBusy ? 'MEMPROSES AI...' : 'TANYA / SURUH AI';
      default:
        return cameraActive
          ? peekGuardEnabled
            ? 'PEEK GUARD AKTIF'
            : 'SIAP & MENGAWASI'
          : 'SIAP MENEMANI';
    }
  })();

  const borderColorClass = (() => {
    if (isDragHovering) return 'border-[var(--accent)]';
    if (companionState === 'peek_alert' || isDistractionAlert) return 'border-[#FF4D2E]';
    if (isEyeBreakActive) return 'border-[#39FF88]';
    if (showVolume || showGestureBanner || showHoldProgress || isHandSignaling) {
      return 'border-[var(--accent)]';
    }
    if (islandEvent) {
      if (islandEvent.tone === 'danger') return 'border-[#FF4D2E]';
      if (islandEvent.tone === 'good') return 'border-[#39FF88]';
      if (islandEvent.tone === 'warn') return 'border-[#FFB800]';
      return 'border-[var(--accent)]';
    }
    if (contextSlide === 'timer' && focusActive) return 'border-[var(--accent)]';
    if (contextSlide === 'music' && isAudioPlaying) return 'border-[#39FF88]';
    if (showStandbyHoverBar) return 'border-[var(--accent)]/85';
    return 'border-[#F2EFE9]';
  })();

  const pillWidth = isSlimMode
    ? 'w-[196px]'
    : expanded
      ? 'w-[min(94vw,436px)]'
      : isHoverRich
        ? 'w-[min(94vw,424px)]'
        : isDragHovering ||
            isDistractionAlert ||
            showGestureBanner ||
            showVolume ||
            companionState === 'peek_alert' ||
            Boolean(islandEvent) ||
            isHandSignaling ||
            (contextSlide === 'music' && isAudioPlaying) ||
            (contextSlide === 'timer' && (focusActive || focusSessionActive))
          ? 'w-[min(92vw,344px)]'
          : 'w-[292px]';

  const trackPct = currentTrack
    ? Math.min(100, Math.round((trackProgressSec / Math.max(currentTrack.durationSec, 1)) * 100))
    : 0;

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!dragHover) setDragHover(true);
  };

  const handleDragLeave = () => {
    setDragHover(false);
  };

  const updateIslandPointerGaze = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    setIslandPointerGaze({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  };

  const saveBrowserFiles = async (fileList: File[]) => {
    for (const file of fileList.slice(0, 5)) {
      const isImage = file.type.startsWith('image/');
      const previewUrl = isImage ? await fileToThumbnailDataUrl(file) : undefined;
      const sizeLabel = formatBytes(file.size);
      onDropShelfData(
        file.name,
        `${file.name} (${sizeLabel})`,
        isImage ? 'image' : 'file',
        { previewUrl, sizeLabel }
      );
    }
    if (fileList.length > 0) {
      setDrawerTab('shelf');
      setExpanded(true);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragHover(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      await saveBrowserFiles(files);
      return;
    }

    const uri = e.dataTransfer.getData('text/uri-list');
    const text = e.dataTransfer.getData('text/plain');
    const raw = (uri || text || '').trim();
    if (!raw) return;

    const isUrl = /^https?:\/\//i.test(raw);
    onDropShelfData(
      isUrl ? raw.replace(/^https?:\/\//i, '').slice(0, 34) : raw.slice(0, 34),
      raw,
      isUrl ? 'link' : 'text'
    );
    setDrawerTab('shelf');
    setExpanded(true);
  };

  const handlePickFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    pickingFileRef.current = false;
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length > 0) {
      await saveBrowserFiles(files);
    }
  };

  const handleAddDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const val = shelfDraft.trim();
    if (!val) return;
    const isUrl = /^https?:\/\//i.test(val);
    onDropShelfData(
      isUrl ? val.replace(/^https?:\/\//i, '').slice(0, 34) : val.slice(0, 34),
      val,
      isUrl ? 'link' : 'text'
    );
    setShelfDraft('');
  };

  const paletteItems = useMemo<PaletteItem[]>(() => {
    if (drawerTab !== 'ai') return [];
    const q = aiInput.trim();
    if (!q) return [];
    const lower = q.toLowerCase();
    const wordCount = lower.split(/\s+/).filter(Boolean).length;
    const isLikelyQuestion = q.includes('?');
    const items: PaletteItem[] = [];

    const mathMatch = evaluateMathPrompt(q);
    if (mathMatch) {
      items.push({
        id: 'palette-math',
        kind: 'math',
        badge: 'HITUNG',
        title: mathMatch.reply,
        subtitle: 'Enter untuk salin hasil ke Clipboard',
        copyValue: mathMatch.copyValue,
        startsWithMatch: true,
      });
    }

    const timerMatch = lower.match(/^(?:timer|fokus|focus)\s+(\d{1,3})\s*(?:m|mnt|menit)?$/i);
    if (timerMatch) {
      const mins = Math.max(1, Math.min(180, Number(timerMatch[1])));
      items.push({
        id: 'palette-action-timer',
        kind: 'action',
        badge: 'AKSI',
        title: `Mulai Timer Fokus ${mins} Menit`,
        subtitle: 'Enter untuk mulai hitung mundur di Dynamic Island',
        actionKey: 'start_timer',
        numberValue: mins,
        startsWithMatch: true,
      });
    }

    const volMatch = lower.match(/^(?:vol|volume|suara)\s+(\d{1,3})\s*%?$/i);
    if (volMatch) {
      const pct = Math.max(0, Math.min(100, Number(volMatch[1])));
      items.push({
        id: 'palette-action-vol',
        kind: 'action',
        badge: 'AKSI',
        title: `Atur Volume Speaker ke ${pct}%`,
        subtitle: 'Enter untuk ubah volume Windows langsung (0 ms)',
        actionKey: 'set_volume',
        numberValue: pct,
        startsWithMatch: true,
      });
    }

    if (!isLikelyQuestion && wordCount <= 3) {
      const matchedActions = BUILTIN_QUICK_ACTIONS.filter((a) =>
        a.keywords.some((kw) => kw.includes(lower) || lower.includes(kw))
      ).sort(
        (a, b) =>
          Number(b.keywords.some((kw) => kw.startsWith(lower))) -
          Number(a.keywords.some((kw) => kw.startsWith(lower)))
      );
      for (const act of matchedActions) {
        if (items.length >= 5) break;
        items.push({
          id: `palette-act-${act.actionKey}`,
          kind: 'action',
          badge: 'AKSI',
          title: act.title,
          subtitle: act.subtitle,
          actionKey: act.actionKey,
          startsWithMatch: act.keywords.some((kw) => kw.startsWith(lower)),
        });
      }

      const routineMatches = routinesSummary
        .filter((r) => r.name.toLowerCase().includes(lower))
        .sort(
          (a, b) =>
            Number(b.name.toLowerCase().startsWith(lower)) -
            Number(a.name.toLowerCase().startsWith(lower))
        );
      for (const r of routineMatches) {
        if (items.length >= 5) break;
        items.push({
          id: `palette-routine-${r.id}`,
          kind: 'routine',
          badge: 'MODE',
          title: r.name,
          subtitle: `${r.appCount} app · Jalankan preset lokal`,
          routineId: r.id,
          startsWithMatch: r.name.toLowerCase().startsWith(lower),
        });
      }

      const snippetMatches = toolsState.snippets
        .filter(
          (s) =>
            s.label.toLowerCase().includes(lower) || s.content.toLowerCase().includes(lower)
        )
        .sort(
          (a, b) =>
            Number(b.label.toLowerCase().startsWith(lower)) -
            Number(a.label.toLowerCase().startsWith(lower))
        );
      for (const s of snippetMatches) {
        if (items.length >= 5) break;
        items.push({
          id: `palette-snip-${s.id}`,
          kind: 'snippet',
          badge: 'SNIPPET',
          title: s.label,
          subtitle: s.content.replace(/\s+/g, ' ').slice(0, 44),
          copyValue: s.content,
          startsWithMatch: s.label.toLowerCase().startsWith(lower),
        });
      }
    }

    if (!isLikelyQuestion && wordCount <= 2) {
      const seen = new Set<string>();
      const appCandidates: { name: string; target: string; badge: 'APP' | 'SISTEM' }[] = [];
      for (const sys of BUILTIN_SYSTEM_APPS) {
        const key = sys.name.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          appCandidates.push({ ...sys, badge: 'SISTEM' });
        }
      }
      for (const app of quickApps) {
        const key = app.name.trim().toLowerCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          appCandidates.push({ name: app.name, target: app.target, badge: 'APP' });
        }
      }
      const matchedApps = appCandidates
        .filter(
          (a) =>
            a.name.toLowerCase().includes(lower) || a.target.toLowerCase().includes(lower)
        )
        .sort((a, b) => {
          const aStart = Number(a.name.toLowerCase().startsWith(lower));
          const bStart = Number(b.name.toLowerCase().startsWith(lower));
          if (aStart !== bStart) return bStart - aStart;
          return a.name.length - b.name.length;
        });

      for (const a of matchedApps) {
        if (items.length >= 5) break;
        items.push({
          id: `palette-app-${a.name.toLowerCase()}`,
          kind: 'app',
          badge: a.badge,
          title: a.name,
          subtitle:
            a.badge === 'SISTEM'
              ? 'Enter untuk buka utilitas Windows (0 ms)'
              : 'Enter untuk buka aplikasi lokal (0 ms)',
          target: a.target,
          startsWithMatch: a.name.toLowerCase().startsWith(lower),
        });
      }
    }

    return items.slice(0, 5);
  }, [aiInput, drawerTab, quickApps, routinesSummary, toolsState.snippets]);

  useEffect(() => {
    if (paletteItems.length === 0) {
      setPaletteIndex(-1);
      return;
    }
    const q = aiInput.trim();
    const wordCount = q.split(/\s+/).filter(Boolean).length;
    const first = paletteItems[0];
    if (first.kind === 'math' || first.kind === 'action' || (wordCount <= 2 && !q.includes('?') && first.startsWithMatch)) {
      setPaletteIndex(0);
    } else {
      setPaletteIndex(-1);
    }
  }, [aiInput, paletteItems]);

  const executePaletteItem = (item: PaletteItem) => {
    if (item.kind === 'math') {
      if (onWriteClipboard) {
        onWriteClipboard(item.copyValue);
      } else {
        navigator.clipboard?.writeText(item.copyValue).catch(() => {});
      }
      onNotifyIsland?.(`HASIL DISALIN · ${item.copyValue}`, 'good');
      setAiInput('');
      return;
    }
    if (item.kind === 'action') {
      setAiInput('');
      switch (item.actionKey) {
        case 'start_timer':
          if (item.numberValue) {
            if (onStartFocusMinutes) {
              onStartFocusMinutes(item.numberValue);
            } else {
              onSaveFocusMinutes(item.numberValue);
              onToggleFocus();
            }
          }
          setExpanded(false);
          return;
        case 'set_volume':
          if (typeof item.numberValue === 'number') {
            onSetVolume?.(item.numberValue);
          }
          return;
        case 'toggle_mute':
          onToggleMute?.();
          return;
        case 'toggle_pin_window':
          setExpanded(false);
          window.setTimeout(() => onTogglePinWindow?.(), 100);
          return;
        case 'open_mixer':
          setDrawerTab('main');
          setShowMixer(true);
          return;
        case 'run_ocr':
          setExpanded(false);
          window.setTimeout(() => onRunOcr?.(), 120);
          return;
        case 'capture_region':
          setExpanded(false);
          window.setTimeout(() => onCaptureRegion?.(), 120);
          return;
        case 'capture_screenshot':
          setExpanded(false);
          window.setTimeout(() => onCaptureScreenshot?.(), 120);
          return;
        case 'pick_color':
          setExpanded(false);
          window.setTimeout(() => {
            void onPickScreenColor?.();
          }, 120);
          return;
        case 'toggle_awake':
          onToggleKeepAwake?.();
          return;
        case 'toggle_camera':
          onToggleCamera();
          return;
        case 'toggle_peek':
          onTogglePeekGuard();
          return;
        case 'eye_break_now':
          onTriggerEyeBreakNow?.();
          setExpanded(false);
          return;
      }
      return;
    }
    if (item.kind === 'routine') {
      onRunRoutineById?.(item.routineId);
      setAiInput('');
      setExpanded(false);
      return;
    }
    if (item.kind === 'snippet') {
      if (onWriteClipboard) {
        onWriteClipboard(item.copyValue);
      } else {
        navigator.clipboard?.writeText(item.copyValue).catch(() => {});
      }
      onNotifyIsland?.(`DISALIN · ${item.title.toUpperCase()}`, 'good');
      setAiInput('');
      setExpanded(false);
      return;
    }
    if (item.kind === 'app') {
      if (onLaunchApp) {
        onLaunchApp(item.target, item.title);
      } else {
        void onRunAiPrompt(`Buka ${item.title}`);
      }
      setAiInput('');
      setExpanded(false);
    }
  };

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = aiInput.trim();
    if (!val || aiBusy) return;
    setAiInput('');
    await onRunAiPrompt(val);
  };

  const activateItem = (item: ShelfItem) => {
    if (item.filePath && onOpenShelfFile) {
      onOpenShelfFile(item.filePath);
      setFeedbackItemId({ id: item.id, text: 'Dibuka!' });
    } else {
      navigator.clipboard?.writeText(item.content).catch(() => {});
      setFeedbackItemId({ id: item.id, text: 'Tersalin!' });
    }
    window.setTimeout(
      () => setFeedbackItemId((cur) => (cur?.id === item.id ? null : cur)),
      1400
    );
  };

  const isBottom = islandPosition === 'bottom_center';
  const outerPosClass = isBottom
    ? `${inStandaloneWindow ? 'bottom-0' : 'bottom-3'} left-1/2 -translate-x-1/2`
    : !inStandaloneWindow && islandPosition === 'top_right'
      ? 'top-0 right-6'
      : 'top-0 left-1/2 -translate-x-1/2';

  const shellShapeClass = isBottom
    ? 'rounded-[14px] border-2 flex flex-col-reverse'
    : 'rounded-t-none rounded-b-[14px] border-2 border-t-0 flex flex-col';

  const slimBorderColor = isSlimMode
    ? focusActive
      ? 'border-[var(--accent)]'
      : isAudioPlaying
        ? 'border-[#39FF88]'
        : keepAwakeEnabled
          ? 'border-[var(--accent)]/80'
          : 'border-[#4A4942]'
    : borderColorClass;

  const hoverTiming =
    hoverSensitivity === 'fast'
      ? { enterMs: 0, leaveMs: 220 }
      : hoverSensitivity === 'relaxed'
        ? { enterMs: 180, leaveMs: 700 }
        : { enterMs: 0, leaveMs: 420 };

  const hasBatteryPct = typeof systemStatus?.batteryPercent === 'number';
  const batteryPct = systemStatus?.batteryPercent ?? null;
  const batteryCharging = Boolean(systemStatus?.isCharging);

  return (
    <div ref={shellRef} className={`fixed ${outerPosClass} z-50 flex flex-col items-center`}>
      <div
        onMouseEnter={(e) => {
          if (hoverGraceTimerRef.current !== null) {
            window.clearTimeout(hoverGraceTimerRef.current);
            hoverGraceTimerRef.current = null;
          }
          if (hoverEnterTimerRef.current !== null) {
            window.clearTimeout(hoverEnterTimerRef.current);
            hoverEnterTimerRef.current = null;
          }
          updateIslandPointerGaze(e);
          if (isSlimMode && hoverTiming.enterMs > 0 && !islandHovered) {
            hoverEnterTimerRef.current = window.setTimeout(() => {
              setHoverGrace(true);
              setIslandHovered(true);
              hoverEnterTimerRef.current = null;
            }, hoverTiming.enterMs);
          } else {
            setHoverGrace(true);
            setIslandHovered(true);
          }
        }}
        onMouseMove={updateIslandPointerGaze}
        onMouseLeave={() => {
          if (hoverEnterTimerRef.current !== null) {
            window.clearTimeout(hoverEnterTimerRef.current);
            hoverEnterTimerRef.current = null;
          }
          setIslandHovered(false);
          setIslandPointerGaze({ x: 0, y: 0 });
          if (hoverGraceTimerRef.current !== null) {
            window.clearTimeout(hoverGraceTimerRef.current);
          }
          hoverGraceTimerRef.current = window.setTimeout(() => {
            setHoverGrace(false);
            hoverGraceTimerRef.current = null;
          }, hoverTiming.leaveMs);
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group island-shell overflow-hidden ${pillWidth} ${shellShapeClass} ${slimBorderColor} ${
          isSlimMode ? 'island-standby-glow' : showStandbyHoverBar ? 'island-hover-glow' : ''
        } bg-[#111110] text-[#F5F2EB] shadow-[4px_4px_0px_#000000]`}
      >
        {isSlimMode ? (
          <div className="w-full h-[26px] px-2.5 flex items-center justify-between gap-2">
            <GestryEyes
              mood={companionState}
              eyeStyle={eyeStyle}
              eventReaction={eyeEventReaction}
              gazeX={gazeX}
              gazeY={gazeY}
              peekDirection={peekDirection}
              calmMode={calmMode}
              handDetected={isHandSignaling}
              isPlayingMusic={isAudioPlaying}
              isThinking={aiBusy}
              isHovered={islandHovered}
              isDragHover={isDragHovering}
              interactive={true}
              size="xs"
            />

            <button
              type="button"
              onClick={() => {
                setHoverGrace(true);
                setIslandHovered(true);
              }}
              aria-label="Munculkan Dynamic Island"
              className="flex-1 min-w-0 h-full flex items-center justify-between gap-1.5 cursor-pointer"
            >
              <div className="min-w-0 flex-1 flex items-center justify-center">
                {focusActive ? (
                  <span className="font-mono-num text-[11px] font-extrabold text-[var(--accent)] leading-none">
                    {formatClock(focusRemainingSec)}
                  </span>
                ) : isAudioPlaying ? (
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-end gap-[1.5px] h-2.5 shrink-0" aria-hidden="true">
                      <span className="island-eq-bar w-[2px] h-1.5 bg-[#39FF88]" style={{ animationDelay: '0ms' }} />
                      <span className="island-eq-bar w-[2px] h-2.5 bg-[#39FF88]" style={{ animationDelay: '180ms' }} />
                      <span className="island-eq-bar w-[2px] h-1.5 bg-[#39FF88]" style={{ animationDelay: '340ms' }} />
                    </span>
                    <span className="font-mono-num text-[9px] font-bold text-[#39FF88] truncate max-w-[64px] leading-none">
                      {currentTrack?.title || sourceLabel}
                    </span>
                  </span>
                ) : (
                  <span className="font-mono-num text-[11px] font-bold tracking-wider text-[#F5F2EB] leading-none">
                    {nowClock.hh}
                    <span className="island-colon-pulse text-[var(--accent)]">:</span>
                    {nowClock.mm}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {keepAwakeEnabled ? (
                  <span className="font-mono-num text-[8px] font-extrabold text-[var(--accent)] leading-none">
                    AWAKE
                  </span>
                ) : hasBatteryPct && batteryPct !== null ? (
                  <span
                    className={`font-mono-num text-[9px] font-bold leading-none ${
                      batteryPct <= 20 && !batteryCharging
                        ? 'text-[#FF4D2E]'
                        : batteryCharging
                          ? 'text-[#39FF88]'
                          : 'text-[#B5B0A4]'
                    }`}
                  >
                    {batteryPct}%{batteryCharging ? '⚡' : ''}
                  </span>
                ) : null}

                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    cameraActive && !isPaused
                      ? 'bg-[#39FF88] animate-pulse'
                      : focusActive || keepAwakeEnabled
                        ? 'bg-[var(--accent)]'
                        : isAudioPlaying
                          ? 'bg-[#39FF88]'
                          : 'bg-[#6E6A60]'
                  }`}
                />
              </div>
            </button>
          </div>
        ) : (
          <>
            {/* Top Capsule Bar */}
            <div className="relative flex items-center justify-between gap-2 px-2.5 py-1.5 min-h-[38px]">
              <GestryEyes
                mood={
                  isDistractionAlert
                    ? 'peek_alert'
                    : showGestureBanner || showHoldProgress
                      ? 'gesture'
                      : companionState
                }
                eyeStyle={eyeStyle}
                eventReaction={eyeEventReaction}
                gazeX={islandHovered ? islandPointerGaze.x : gazeX}
                gazeY={islandHovered ? islandPointerGaze.y : gazeY}
                peekDirection={peekDirection}
                calmMode={calmMode}
                handDetected={isHandSignaling}
                isPlayingMusic={isAudioPlaying}
                isThinking={aiBusy}
                isHovered={islandHovered}
                isDragHover={isDragHovering}
                interactive={!expanded}
                size="sm"
              />

              <button
                type="button"
                onClick={toggleExpanded}
                aria-expanded={expanded}
                aria-label={expanded ? 'Tutup semua panel Dynamic Island' : 'Buka semua kontrol Dynamic Island'}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer rounded-[6px] px-0.5 py-0.5"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {!expanded && livePickingColor && (
                    <span
                      className="w-[20px] h-[20px] rounded-[4px] border border-[#F2EFE9] shrink-0"
                      style={{ backgroundColor: livePickingColor }}
                    />
                  )}
                  {!expanded && !livePickingColor && showMusicHero && currentTrack?.thumbnailUrl && (
                    <img
                      src={currentTrack.thumbnailUrl}
                      alt={currentTrack.title}
                      className="w-[22px] h-[22px] rounded-[4px] object-cover border border-[#383732] shrink-0"
                    />
                  )}
                  {expanded ? (
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-extrabold tracking-tight text-[#F5F2EB]">
                        GESTRY
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          !cameraActive || isPaused ? 'bg-[#5A5851]' : 'bg-[#39FF88]'
                        }`}
                        title={cameraActive ? 'Kamera aktif' : 'Kamera siaga'}
                      />
                    </div>
                  ) : showStandbyHoverBar ? (
                    <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {cameraActive && !isPaused && (
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full bg-[#39FF88] animate-pulse shrink-0"
                          />
                        )}
                        <span className="font-mono-num text-xs font-extrabold tracking-tight text-[#F5F2EB] shrink-0">
                          {nowClock.hh}
                          <span className="island-colon-pulse text-[var(--accent)]">:</span>
                          {nowClock.mm}
                        </span>
                        <span className="text-[10px] font-semibold text-[#9E998E] truncate">
                          · {nowClock.dateLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-bold shrink-0">
                        {typeof systemStatus?.ramUsedPercent === 'number' && (
                          <span className="text-[#7F7B71]">
                            RAM{' '}
                            <span
                              className={
                                systemStatus.ramUsedPercent >= 85
                                  ? 'text-[#FF4D2E]'
                                  : systemStatus.ramUsedPercent >= 70
                                    ? 'text-[#FFB800]'
                                    : 'text-[#F5F2EB]'
                              }
                            >
                              {systemStatus.ramUsedPercent}%
                            </span>
                          </span>
                        )}
                        {hasBatteryPct && batteryPct !== null ? (
                          <span
                            className={
                              batteryCharging
                                ? 'text-[#39FF88]'
                                : batteryPct <= 20
                                  ? 'text-[#FF4D2E]'
                                  : 'text-[#B5B0A4]'
                            }
                          >
                            {batteryCharging ? '⚡' : ''}
                            {batteryPct}%
                          </span>
                        ) : systemStatus?.audioMuted ? (
                          <span className="text-[#FF4D2E]">MUTE</span>
                        ) : typeof systemStatus?.volumePercent === 'number' ? (
                          <span className="text-[#B5B0A4]">VOL {systemStatus.volumePercent}%</span>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <p
                        className={`${shouldMarquee ? 'island-marquee-track' : 'truncate'} text-[11px] font-bold tracking-wide ${
                          companionState === 'peek_alert' || isDistractionAlert
                            ? 'text-[#FF4D2E]'
                            : isEyeBreakActive
                              ? 'text-[#39FF88]'
                              : showVolume || showGestureBanner || showHoldProgress || isHandSignaling
                              ? 'text-[var(--accent)]'
                              : islandEvent
                                ? islandEvent.tone === 'danger'
                                  ? 'text-[#FF4D2E]'
                                  : islandEvent.tone === 'good'
                                    ? 'text-[#39FF88]'
                                    : islandEvent.tone === 'warn'
                                      ? 'text-[#FFB800]'
                                      : 'text-[var(--accent)]'
                                : contextSlide === 'timer' && focusActive
                                  ? 'text-[var(--accent)]'
                                  : contextSlide === 'music' && isAudioPlaying
                                    ? 'text-[#39FF88]'
                                    : 'text-[#F5F2EB]'
                        } font-mono-num`}
                      >
                        {pillHeadline}
                      </p>
                    </div>
                  )}
                </div>

                {!expanded && !showStandbyHoverBar && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {showHoldProgress ? (
                      <div className="w-10 h-2 border border-[#F2EFE9] bg-[#1E1E1B] overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent)] transition-[width] duration-75"
                          style={{ width: `${Math.round(holdPreview.progress * 100)}%` }}
                        />
                      </div>
                    ) : showVolume && volumeOverlay !== null ? (
                      <div className="w-14 h-2 rounded-[2px] border border-[var(--accent)] bg-[#1E1E1B] overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent)] transition-[width] duration-100"
                          style={{ width: `${volumeOverlay}%` }}
                        />
                      </div>
                    ) : showMusicHero && isAudioPlaying ? (
                      <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                        <span className="island-eq-bar w-[2.5px] h-2 bg-[#39FF88]" style={{ animationDelay: '0ms' }} />
                        <span className="island-eq-bar w-[2.5px] h-3 bg-[#39FF88]" style={{ animationDelay: '180ms' }} />
                        <span className="island-eq-bar w-[2.5px] h-2 bg-[#39FF88]" style={{ animationDelay: '340ms' }} />
                      </span>
                    ) : (
                      <span
                        className={`w-2 h-2 rounded-[2px] border border-[#0B0B0A] ${
                          !cameraActive || isPaused
                            ? 'bg-[#5A5851]'
                            : companionState === 'peek_alert'
                              ? 'bg-[#FF4D2E]'
                              : companionState === 'away'
                                ? 'bg-[#B5B0A4]'
                                : 'bg-[#39FF88]'
                        }`}
                      />
                    )}
                  </div>
                )}
              </button>

          {!expanded && (
            <div className="flex items-center gap-1 shrink-0">
              {isEyeBreakActive && onSkipEyeBreak && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSkipEyeBreak();
                  }}
                  title="Lewati istirahat mata kali ini"
                  className="px-2 h-6 rounded-[4px] border border-[#383732] bg-[#1E1E1B] hover:border-[#39FF88] text-[10px] font-bold text-[#F5F2EB] cursor-pointer"
                >
                  Lewati
                </button>
              )}
              {showStandbyHoverBar && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCamera();
                    }}
                    aria-label={cameraActive ? 'Matikan Kamera' : 'Nyalakan Kamera'}
                    title={cameraActive ? 'Matikan Kamera' : 'Nyalakan Kamera'}
                    className={`inline-flex items-center justify-center w-[26px] h-[26px] rounded-[4px] border cursor-pointer transition-colors ${
                      cameraActive
                        ? 'border-[#39FF88]/70 bg-[#10291B] text-[#39FF88]'
                        : 'border-[#383732] bg-[#1E1E1B] hover:border-[var(--accent)] text-[#F5F2EB] hover:text-[var(--accent)]'
                    }`}
                  >
                    <CameraIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onCaptureScreenshot) {
                        onCaptureScreenshot();
                      } else {
                        setDrawerTab('shelf');
                        setExpanded(true);
                      }
                    }}
                    aria-label="Quick Capture ke Shelf dan Clipboard"
                    title="Quick Capture ke Shelf & Clipboard (Ctrl+V)"
                    className="inline-flex items-center justify-center w-[26px] h-[26px] rounded-[4px] border border-[#383732] bg-[#1E1E1B] hover:border-[var(--accent)] text-[#F5F2EB] hover:text-[var(--accent)] cursor-pointer transition-colors"
                  >
                    <CaptureIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDrawerTab('ai');
                      setExpanded(true);
                    }}
                    aria-label="Buka Asisten AI"
                    title="Buka Asisten AI"
                    className="inline-flex items-center justify-center w-[26px] h-[26px] rounded-[4px] border border-[var(--accent)]/60 bg-[#181815] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-ink)] cursor-pointer transition-colors"
                  >
                    <SparkIcon className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              {showMusicHero && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleAudio();
                    }}
                    aria-label={isAudioPlaying ? 'Jeda media' : 'Putar media'}
                    className="inline-flex items-center justify-center w-6 h-6 rounded-[4px] bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer"
                  >
                    {isAudioPlaying ? <PauseIcon className="w-3 h-3" /> : <PlayIcon className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNextTrack();
                    }}
                    aria-label="Media berikutnya"
                    className="inline-flex items-center justify-center w-6 h-6 rounded-[4px] bg-[#1E1E1B] hover:bg-[#2E2E2A] text-[#F5F2EB] cursor-pointer"
                  >
                    <ChevronRightIcon className="w-3 h-3" />
                  </button>
                </>
              )}
              {!isOverriddenByAlert && contextSlide === 'timer' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFocus();
                  }}
                  aria-label={focusActive ? 'Jeda timer' : 'Mulai timer'}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-[4px] bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer"
                >
                  {focusActive ? <PauseIcon className="w-3 h-3" /> : <PlayIcon className="w-3 h-3" />}
                </button>
              )}
            </div>
          )}

          {expanded && (
            <div className="flex items-center gap-1.5 shrink-0">
              {onHideIsland && (
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    onHideIsland();
                  }}
                  title="Klik atau tekan Alt+G untuk sembunyikan/tampilkan Island"
                  className="min-h-[28px] px-2 py-1 rounded-[4px] border border-[#383732] bg-[#181815] hover:border-[var(--accent)] hover:text-[var(--accent)] font-mono-num text-[9px] font-bold text-[#B5B0A4] cursor-pointer"
                >
                  Alt+G
                </button>
              )}
              {onOpenDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    onOpenDashboard();
                  }}
                  className="min-h-[28px] px-2.5 py-1 rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] font-extrabold cursor-pointer"
                >
                  Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Tutup Dynamic Island"
                className="w-7 h-7 rounded-[4px] border border-[#383732] bg-[#1E1E1B] hover:border-[#F2EFE9] hover:text-[var(--accent)] text-xs font-extrabold text-[#F5F2EB] inline-flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </div>
          )}
        </div>

        {/* Expanded Compact Tabbed Notch (Zero Scrollbar) */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`px-3.5 pb-3.5 pt-2.5 space-y-3 ${
                isBottom ? 'border-b border-[#272723]' : 'border-t border-[#272723]'
              }`}
            >
              {/* 5 Mini Tabs */}
              <div
                role="tablist"
                aria-label="Tab Dynamic Island"
                className="grid grid-cols-5 gap-1 p-1 rounded-[5px] bg-[#0B0B0A] border border-[#272723]"
              >
                {DRAWER_TABS.map((t) => {
                  const active = drawerTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDrawerTab(t.id)}
                      className={`min-h-[26px] rounded-[3px] text-[11px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[#B5B0A4] hover:text-[#F5F2EB]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Utama (Media + Album Art + System Status + 2x2 Quick Toggles) */}
              {drawerTab === 'main' && (
                <div className="space-y-2">
                  <div className="rounded-[5px] border border-[#2C2C27] bg-[#181815] p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {currentTrack?.thumbnailUrl ? (
                          <img
                            src={currentTrack.thumbnailUrl}
                            alt={currentTrack.title}
                            className="w-11 h-11 rounded-[4px] object-cover border border-[#383732] shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-[4px] border border-[#383732] bg-[#0B0B0A] flex items-center justify-center font-mono-num text-xs font-extrabold text-[var(--accent)] shrink-0">
                            {currentTrack ? sourceLabel.slice(0, 2) : '♪'}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p
                              className={`font-mono-num text-[10px] font-bold truncate ${
                                currentTrack ? 'text-[#39FF88]' : 'text-[#B5B0A4]'
                              }`}
                            >
                              {currentTrack
                                ? `${sourceLabel} // ${isAudioPlaying ? 'DIPUTAR' : 'JEDA'}`
                                : 'MEDIA // SIAGA'}
                            </p>
                            {isAudioPlaying && (
                              <span className="inline-flex items-end gap-[2px] h-2.5 shrink-0" aria-hidden="true">
                                <span className="island-eq-bar w-[2px] h-1.5 bg-[#39FF88]" style={{ animationDelay: '0ms' }} />
                                <span className="island-eq-bar w-[2px] h-2.5 bg-[#39FF88]" style={{ animationDelay: '160ms' }} />
                                <span className="island-eq-bar w-[2px] h-1.5 bg-[#39FF88]" style={{ animationDelay: '320ms' }} />
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold truncate mt-0.5">
                            {currentTrack ? currentTrack.title : 'Tidak ada media diputar'}
                          </p>
                          <p className="text-[11px] text-[#B5B0A4] truncate">
                            {currentTrack
                              ? `${currentTrack.artist}${currentTrack.album ? ` · ${currentTrack.album}` : ''}`
                              : 'Spotify, YouTube, Chrome, atau VLC'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={onPrevTrack}
                          disabled={!currentTrack}
                          aria-label="Media sebelumnya"
                          className="w-7 h-7 rounded-[4px] border border-[#383732] hover:border-[#F2EFE9] bg-[#141412] inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ChevronLeftIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={onToggleAudio}
                          disabled={!currentTrack}
                          aria-label={isAudioPlaying ? 'Jeda media' : 'Putar media'}
                          className="w-7 h-7 rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {isAudioPlaying ? <PauseIcon className="w-3.5 h-3.5" /> : <PlayIcon className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={onNextTrack}
                          disabled={!currentTrack}
                          aria-label="Media berikutnya"
                          className="w-7 h-7 rounded-[4px] border border-[#383732] hover:border-[#F2EFE9] bg-[#141412] inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ChevronRightIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="h-1 w-full bg-[#2B2B27] overflow-hidden rounded-[2px]">
                        <div
                          className="h-full bg-[#39FF88] transition-[width] duration-300"
                          style={{ width: `${trackPct}%` }}
                        />
                      </div>
                      {currentTrack && currentTrack.durationSec > 1 && (
                        <div className="flex justify-between font-mono-num text-[9px] text-[#7F7B71]">
                          <span>{formatClock(trackProgressSec)}</span>
                          <span>{formatClock(currentTrack.durationSec)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2x2 System Monitor Grid OR Per-App Audio Mixer */}
                  {showMixer ? (
                    <div className="rounded-[5px] border border-[#2C2C27] bg-[#0B0B0A] p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num">
                        <span className="font-bold text-[var(--accent)]">
                          MIXER PER APLIKASI ({audioSessions.length})
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              setMixerLoading(true);
                              const list = await listAudioSessions();
                              setAudioSessions(list);
                              setMixerLoading(false);
                            }}
                            className="text-[#B5B0A4] hover:text-[#F5F2EB] font-bold cursor-pointer"
                          >
                            {mixerLoading ? '...' : 'Segarkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowMixer(false)}
                            className="px-1.5 py-0.5 rounded-[3px] border border-[#383732] bg-[#181815] text-[#F5F2EB] hover:border-[var(--accent)] font-bold cursor-pointer"
                          >
                            Tutup
                          </button>
                        </div>
                      </div>

                      {audioSessions.length === 0 ? (
                        <p className="text-[11px] text-[#9E998E] text-center py-5">
                          {isTauriRuntime()
                            ? mixerLoading
                              ? 'Membaca sesi audio Windows...'
                              : 'Belum ada aplikasi yang sedang memutar audio.'
                            : 'Mixer per aplikasi tersedia di aplikasi desktop Windows.'}
                        </p>
                      ) : (
                        <div className="max-h-[96px] overflow-y-auto space-y-1.5 pr-0.5">
                          {audioSessions.map((sess) => (
                            <div
                              key={sess.id}
                              onWheel={(e) => {
                                e.preventDefault();
                                const nextVol = Math.max(
                                  0,
                                  Math.min(100, sess.volume + (e.deltaY < 0 ? 5 : -5))
                                );
                                setAudioSessions((prev) =>
                                  prev.map((x) => (x.id === sess.id ? { ...x, volume: nextVol } : x))
                                );
                                void setAudioSessionVolume(sess.id, nextVol);
                              }}
                              className="px-2 py-1 rounded-[4px] border border-[#242420] bg-[#131311] space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    aria-hidden="true"
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      sess.active ? 'bg-[#39FF88]' : 'bg-[#5A5851]'
                                    }`}
                                  />
                                  <span className="font-bold text-[#F5F2EB] truncate">
                                    {sess.name}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextMuted = !sess.muted;
                                    setAudioSessions((prev) =>
                                      prev.map((x) =>
                                        x.id === sess.id ? { ...x, muted: nextMuted } : x
                                      )
                                    );
                                    void setAudioSessionMute(sess.id, nextMuted);
                                  }}
                                  className={`font-mono-num text-[9px] font-bold px-1.5 py-[1px] rounded-[3px] border cursor-pointer shrink-0 ${
                                    sess.muted
                                      ? 'border-[#FF4D2E]/60 bg-[#2E1510] text-[#FF4D2E]'
                                      : 'border-[#32322C] bg-[#0B0B0A] text-[var(--accent)]'
                                  }`}
                                >
                                  {sess.muted ? 'MUTE' : `${sess.volume}%`}
                                </button>
                              </div>
                              <div
                                role="slider"
                                tabIndex={0}
                                aria-label={`Volume ${sess.name}`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={sess.muted ? 0 : sess.volume}
                                onClick={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const pct = Math.max(
                                    0,
                                    Math.min(
                                      100,
                                      Math.round(
                                        ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100
                                      )
                                    )
                                  );
                                  setAudioSessions((prev) =>
                                    prev.map((x) =>
                                      x.id === sess.id ? { ...x, volume: pct, muted: false } : x
                                    )
                                  );
                                  if (sess.muted) void setAudioSessionMute(sess.id, false);
                                  void setAudioSessionVolume(sess.id, pct);
                                }}
                                className="py-[2px] -my-[2px] cursor-pointer"
                              >
                                <div className="h-[3px] w-full rounded-full bg-[#242420] overflow-hidden">
                                  <div
                                    className={`h-full transition-[width] duration-100 ${
                                      sess.muted ? 'bg-[#FF4D2E]' : 'bg-[var(--accent)]'
                                    }`}
                                    style={{ width: `${sess.muted ? 0 : sess.volume}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                  <div className="grid grid-cols-2 gap-1.5 font-mono-num text-[10px]">
                    {/* Card 1: Daya */}
                    <div className="px-2.5 py-1.5 rounded-[5px] border border-[#272723] bg-[#0B0B0A] space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-[#7F7B71] font-bold">DAYA</span>
                          {keepAwakeEnabled && (
                            <span className="px-1 py-[1px] rounded-[2px] bg-[#161613] border border-[var(--accent)]/50 text-[var(--accent)] text-[8px] font-extrabold leading-none">
                              AWAKE
                            </span>
                          )}
                        </div>
                        <span
                          className={`font-bold shrink-0 ${
                            systemStatus?.isCharging
                              ? 'text-[#39FF88]'
                              : systemStatus?.batteryPercent !== null &&
                                  systemStatus?.batteryPercent !== undefined &&
                                  systemStatus.batteryPercent <= 20
                                ? 'text-[#FF4D2E]'
                                : 'text-[#F5F2EB]'
                          }`}
                        >
                          {systemStatus?.batteryPercent !== null &&
                          systemStatus?.batteryPercent !== undefined
                            ? `${systemStatus.isCharging ? '⚡ ' : ''}${systemStatus.batteryPercent}%`
                            : 'Listrik AC'}
                        </span>
                      </div>
                      <div className="h-[3px] w-full rounded-full bg-[#1C1C18] overflow-hidden">
                        <div
                          className={`h-full transition-[width] duration-300 ${
                            systemStatus?.isCharging
                              ? 'bg-[#39FF88]'
                              : systemStatus?.batteryPercent !== null &&
                                  systemStatus?.batteryPercent !== undefined &&
                                  systemStatus.batteryPercent <= 20
                                ? 'bg-[#FF4D2E]'
                                : 'bg-[var(--accent)]'
                          }`}
                          style={{
                            width: `${
                              systemStatus?.batteryPercent !== null &&
                              systemStatus?.batteryPercent !== undefined
                                ? systemStatus.batteryPercent
                                : 100
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Card 2: RAM & CPU */}
                    <div className="px-2.5 py-1.5 rounded-[5px] border border-[#272723] bg-[#0B0B0A] space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[#7F7B71] font-bold">
                          RAM{' '}
                          <span className="text-[#F5F2EB]">
                            {systemStatus?.ramUsedPercent !== null &&
                            systemStatus?.ramUsedPercent !== undefined
                              ? `${systemStatus.ramUsedPercent}%`
                              : '--'}
                          </span>
                          {systemStatus?.ramUsedGb !== null &&
                            systemStatus?.ramUsedGb !== undefined &&
                            systemStatus?.ramTotalGb !== null &&
                            systemStatus?.ramTotalGb !== undefined && (
                              <span className="text-[#7F7B71] font-normal ml-1">
                                ({systemStatus.ramUsedGb.toFixed(1)}/{systemStatus.ramTotalGb.toFixed(0)}G)
                              </span>
                            )}
                        </span>
                        <span className="text-[#7F7B71] font-bold shrink-0">
                          CPU{' '}
                          <span className="text-[var(--accent)]">
                            {systemStatus?.cpuPercent !== null &&
                            systemStatus?.cpuPercent !== undefined
                              ? `${systemStatus.cpuPercent}%`
                              : '--'}
                          </span>
                        </span>
                      </div>
                      <div className="h-[3px] w-full rounded-full bg-[#1C1C18] overflow-hidden">
                        <div
                          className={`h-full transition-[width] duration-300 ${
                            (systemStatus?.ramUsedPercent ?? 0) >= 85
                              ? 'bg-[#FF4D2E]'
                              : (systemStatus?.ramUsedPercent ?? 0) >= 70
                                ? 'bg-[#FFB800]'
                                : 'bg-[var(--accent)]'
                          }`}
                          style={{ width: `${systemStatus?.ramUsedPercent ?? 0}%` }}
                        />
                      </div>
                    </div>

                    {/* Card 3: Audio Device + Mute Toggle + Scroll/Click Volume Bar */}
                    <div
                      onWheel={(e) => {
                        if (!onSetVolume) return;
                        e.preventDefault();
                        const currentVol = systemStatus?.volumePercent ?? 50;
                        const step = e.deltaY < 0 ? 4 : -4;
                        onSetVolume(Math.max(0, Math.min(100, currentVol + step)));
                      }}
                      title={`${systemStatus?.audioDeviceName || 'Default'} — Klik nama untuk Mute/Unmute · Scroll atau klik bar untuk atur volume`}
                      className="px-2.5 py-1.5 rounded-[5px] border border-[#272723] hover:border-[#383732] bg-[#0B0B0A] space-y-1 min-w-0"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleMute?.()}
                        className="w-full flex items-center justify-between gap-1.5 text-left cursor-pointer min-w-0"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <span
                            className={`font-bold shrink-0 ${
                              systemStatus?.audioIsWireless ? 'text-[#39FF88]' : 'text-[#7F7B71]'
                            }`}
                          >
                            {systemStatus?.audioIsWireless ? 'TWS' : 'AUD'}
                          </span>
                          <span className="text-[#F5F2EB] font-bold truncate">
                            {formatAudioDeviceLabel(systemStatus?.audioDeviceName)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowMixer(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                setShowMixer(true);
                              }
                            }}
                            title="Buka Volume Mixer per Aplikasi"
                            className="px-1 py-[1px] rounded-[2px] border border-[#32322C] hover:border-[var(--accent)] bg-[#141412] text-[8px] font-bold text-[#B5B0A4] hover:text-[var(--accent)] cursor-pointer"
                          >
                            MIX
                          </span>
                          <span
                            className={`text-[9px] font-extrabold shrink-0 ${
                              systemStatus?.audioMuted ? 'text-[#FF4D2E]' : 'text-[var(--accent)]'
                            }`}
                          >
                            {systemStatus?.audioMuted
                              ? 'MUTE'
                              : systemStatus?.volumePercent !== null &&
                                  systemStatus?.volumePercent !== undefined
                                ? `${systemStatus.volumePercent}%`
                                : 'ON'}
                          </span>
                        </div>
                      </button>

                      <div
                        role="slider"
                        tabIndex={0}
                        aria-label="Volume audio"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={systemStatus?.audioMuted ? 0 : (systemStatus?.volumePercent ?? 50)}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!onSetVolume) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          const pct = Math.max(
                            0,
                            Math.min(100, Math.round(((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100))
                          );
                          onSetVolume(pct);
                        }}
                        onKeyDown={(e) => {
                          if (!onSetVolume) return;
                          const cur = systemStatus?.volumePercent ?? 50;
                          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                            e.preventDefault();
                            onSetVolume(Math.min(100, cur + 5));
                          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                            e.preventDefault();
                            onSetVolume(Math.max(0, cur - 5));
                          }
                        }}
                        className="py-[2px] -my-[2px] cursor-pointer"
                      >
                        <div className="h-[3px] w-full rounded-full bg-[#1C1C18] overflow-hidden">
                          <div
                            className={`h-full transition-[width] duration-150 ${
                              systemStatus?.audioMuted ? 'bg-[#FF4D2E]' : 'bg-[var(--accent)]'
                            }`}
                            style={{
                              width: `${
                                systemStatus?.audioMuted ? 0 : (systemStatus?.volumePercent ?? 50)
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Card 4: Wi-Fi Network + Live Speed */}
                    <div
                      title={systemStatus?.wifiConnected ? systemStatus.wifiSsid || 'Terhubung' : 'Tidak terhubung'}
                      className="px-2.5 py-1.5 rounded-[5px] border border-[#272723] bg-[#0B0B0A] space-y-1 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-1.5 min-w-0">
                        <span className="text-[#7F7B71] font-bold shrink-0">WI-FI</span>
                        <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              systemStatus?.wifiConnected ? 'bg-[#39FF88]' : 'bg-[#FF4D2E]'
                            }`}
                          />
                          <span
                            className={`font-bold truncate ${
                              systemStatus?.wifiConnected ? 'text-[#39FF88]' : 'text-[#FF4D2E]'
                            }`}
                          >
                            {systemStatus?.wifiConnected
                              ? systemStatus.wifiSsid || 'Online'
                              : 'Offline'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[9px] text-[#7F7B71]">
                        <span
                          className={
                            (systemStatus?.netDownKbps ?? 0) > 10 ? 'text-[#39FF88]' : 'text-[#B5B0A4]'
                          }
                        >
                          ↓ {formatNetSpeed(systemStatus?.netDownKbps)}
                        </span>
                        <span>↑ {formatNetSpeed(systemStatus?.netUpKbps)}</span>
                      </div>
                    </div>
                  </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={onToggleCamera}
                        className={`flex-1 flex items-center justify-center gap-1.5 min-h-[34px] rounded-[4px] border text-[11px] font-bold px-2 cursor-pointer ${
                          cameraActive
                            ? 'border-[#39FF88]/60 bg-[#10291B] text-[#39FF88]'
                            : 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        }`}
                      >
                        <CameraIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {cameraActive ? 'Kamera Aktif' : 'Nyalakan Kamera'}
                        </span>
                      </button>
                      {cameraActive && (
                        <button
                          type="button"
                          onClick={onTogglePause}
                          aria-label={isPaused ? 'Lanjutkan kamera' : 'Jeda privasi kamera'}
                          title={isPaused ? 'Lanjutkan kamera' : 'Jeda privasi kamera'}
                          className={`w-8 min-h-[34px] rounded-[4px] border inline-flex items-center justify-center cursor-pointer shrink-0 ${
                            isPaused
                              ? 'border-[#FFB800] bg-[#2B2109] text-[#FFB800]'
                              : 'border-[#383732] bg-[#181815] text-[#F5F2EB]'
                          }`}
                        >
                          {isPaused ? <PlayIcon className="w-3 h-3" /> : <PauseIcon className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={onToggleAirGesture}
                      className={`flex items-center justify-center gap-1.5 min-h-[34px] rounded-[4px] border text-[11px] font-bold px-2 cursor-pointer ${
                        airGestureEnabled
                          ? 'border-[#39FF88] bg-[#10291B] text-[#39FF88]'
                          : 'border-[#383732] bg-[#181815] text-[#B5B0A4]'
                      }`}
                    >
                      <HandWaveIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Gestur: {airGestureEnabled ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onTogglePeekGuard}
                      className={`flex items-center justify-center gap-1.5 min-h-[34px] rounded-[4px] border text-[11px] font-bold px-2 cursor-pointer ${
                        peekGuardEnabled
                          ? 'border-[#FFB800] bg-[#2B2109] text-[#FFB800]'
                          : 'border-[#383732] bg-[#181815] text-[#B5B0A4]'
                      }`}
                    >
                      <ShieldIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Peek Guard</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (primaryRoutineName) {
                          onRunPrimaryRoutine();
                        } else {
                          onOpenRoutines?.();
                        }
                        setExpanded(false);
                      }}
                      className="flex items-center justify-center gap-1.5 min-h-[34px] rounded-[4px] border border-[#383732] hover:border-[var(--accent)] bg-[#181815] hover:bg-[var(--accent)] text-[#F5F2EB] hover:text-[var(--accent-ink)] text-[11px] font-bold px-2 cursor-pointer transition-colors"
                    >
                      <LayersIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{primaryRoutineName || 'Buat Mode'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Timer, Pengingat Jam & Kesehatan */}
              {drawerTab === 'timer' && (
                <div className="rounded-[5px] border border-[#2C2C27] bg-[#181815] p-2.5 space-y-2">
                  <div className="grid grid-cols-3 gap-1 p-0.5 rounded-[4px] bg-[#0B0B0A] border border-[#272723]">
                    <button
                      type="button"
                      onClick={() => setTimerMode('countdown')}
                      className={`min-h-[24px] rounded-[3px] text-[10px] font-bold cursor-pointer ${
                        timerMode === 'countdown'
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[#B5B0A4] hover:text-[#F5F2EB]'
                      }`}
                    >
                      Fokus
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimerMode('reminder')}
                      className={`min-h-[24px] rounded-[3px] text-[10px] font-bold cursor-pointer ${
                        timerMode === 'reminder'
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[#B5B0A4] hover:text-[#F5F2EB]'
                      }`}
                    >
                      Pengingat ({toolsState.reminders.filter((r) => r.enabled).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimerMode('wellness')}
                      className={`min-h-[24px] rounded-[3px] text-[10px] font-bold cursor-pointer ${
                        timerMode === 'wellness'
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[#B5B0A4] hover:text-[#F5F2EB]'
                      }`}
                    >
                      Sehat
                    </button>
                  </div>

                  {timerMode === 'wellness' ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[4px] bg-[#0B0B0A] border border-[#272723]">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#F5F2EB]">
                            Istirahat Mata ({eyeBreakIntervalMinutes}m / {eyeBreakDurationSeconds}d)
                          </p>
                          <p className="text-[10px] text-[#B5B0A4]">
                            {eyeBreakEnabled ? 'Aktif — jeda pandangan rutin' : 'Nonaktif'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onTriggerEyeBreakNow && (
                            <button
                              type="button"
                              onClick={() => {
                                setExpanded(false);
                                onTriggerEyeBreakNow();
                              }}
                              className="px-2 py-1 rounded-[3px] border border-[#383732] bg-[#141412] hover:border-[var(--accent)] text-[10px] font-bold text-[#B5B0A4] hover:text-[var(--accent)] cursor-pointer"
                            >
                              Uji
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleEyeBreak?.()}
                            className={`px-2 py-1 rounded-[3px] border text-[10px] font-extrabold cursor-pointer ${
                              eyeBreakEnabled
                                ? 'border-[#39FF88] bg-[#10291B] text-[#39FF88]'
                                : 'border-[#383732] bg-[#141412] text-[#B5B0A4]'
                            }`}
                          >
                            {eyeBreakEnabled ? 'ON' : 'OFF'}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[4px] bg-[#0B0B0A] border border-[#272723]">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#F5F2EB]">
                            Pengingat Minum Air (tiap {hydrationIntervalMinutes}m)
                          </p>
                          <p className="text-[10px] text-[#B5B0A4]">
                            {hydrationEnabled ? 'Aktif — notifikasi minum halus' : 'Nonaktif'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleHydration?.()}
                          className={`px-2 py-1 rounded-[3px] border text-[10px] font-extrabold cursor-pointer shrink-0 ${
                            hydrationEnabled
                              ? 'border-[#39FF88] bg-[#10291B] text-[#39FF88]'
                              : 'border-[#383732] bg-[#141412] text-[#B5B0A4]'
                          }`}
                        >
                          {hydrationEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>
                  ) : timerMode === 'countdown' ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ClockIcon className="w-4 h-4 text-[var(--accent)]" />
                          <span className="font-mono-num text-2xl font-extrabold tracking-tight text-[var(--accent)]">
                            {formatClock(focusRemainingSec)}
                          </span>
                        </div>
                        <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[2px] border border-[#383732] bg-[#0B0B0A] text-[#B5B0A4]">
                          {focusActive ? 'BERJALAN' : focusSessionActive ? 'DIJEDA' : 'SIAP'}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        {TIMER_PRESETS.map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => onSaveFocusMinutes(mins)}
                            className={`min-h-[26px] rounded-[4px] border text-[11px] font-mono-num font-bold cursor-pointer ${
                              focusMinutes === mins
                                ? 'border-[var(--accent)] bg-[#1E1E1B] text-[var(--accent)]'
                                : 'border-[#383732] bg-[#0B0B0A] text-[#B5B0A4] hover:text-[#F5F2EB]'
                            }`}
                          >
                            {mins}m
                          </button>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = Number(timerDraftMinutes);
                          if (Number.isFinite(val)) onSaveFocusMinutes(val);
                        }}
                        className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#272723]"
                      >
                        <input
                          type="number"
                          min={1}
                          max={180}
                          value={timerDraftMinutes}
                          onChange={(e) => setTimerDraftMinutes(e.target.value)}
                          aria-label="Durasi timer dalam menit"
                          className="w-14 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-2 py-1 font-mono-num text-xs text-[#F5F2EB]"
                        />
                        <span className="text-[11px] text-[#B5B0A4]">mnt</span>
                        <button
                          type="submit"
                          className="min-h-[28px] px-2.5 rounded-[4px] border border-[#383732] bg-[#1E1E1B] hover:border-[#F2EFE9] text-[11px] font-bold cursor-pointer"
                        >
                          Simpan
                        </button>
                        <div className="flex-1" />
                        <button
                          type="button"
                          onClick={onToggleFocus}
                          className="min-h-[28px] px-3 rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-[11px] font-extrabold cursor-pointer"
                        >
                          {focusActive ? 'Jeda' : 'Mulai'}
                        </button>
                        <button
                          type="button"
                          onClick={onResetFocus}
                          className="min-h-[28px] px-2 rounded-[4px] border border-[#383732] bg-[#0B0B0A] hover:border-[#F2EFE9] text-[11px] font-bold text-[#F5F2EB] cursor-pointer"
                        >
                          Reset
                        </button>
                        {(focusActive || focusSessionActive) && (
                          <button
                            type="button"
                            onClick={onEndFocus}
                            className="min-h-[28px] px-2 rounded-[4px] border border-[#FF4D2E] bg-[#2E1510] text-[11px] font-bold text-[#FF4D2E] cursor-pointer"
                          >
                            Akhiri
                          </button>
                        )}
                      </form>
                    </>
                  ) : (
                    <div className="space-y-1.5">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!/^\d{2}:\d{2}$/.test(miniRemTime)) return;
                          const label = miniRemLabel.trim() || `Pengingat ${miniRemTime}`;
                          onUpdateToolsState?.({
                            ...toolsState,
                            reminders: [
                              ...toolsState.reminders,
                              {
                                id: `rem-${Date.now().toString(36)}`,
                                timeHHMM: miniRemTime,
                                label,
                                enabled: true,
                              },
                            ].slice(0, 12),
                          });
                          setMiniRemLabel('');
                          onNotifyIsland?.(`PENGINGAT DIATUR · ${miniRemTime}`, 'volt');
                        }}
                        className="flex gap-1"
                      >
                        <input
                          type="time"
                          value={miniRemTime}
                          onChange={(e) => setMiniRemTime(e.target.value)}
                          className="w-24 rounded-[4px] border border-[#383732] bg-[#0B0B0A] px-1.5 py-1 font-mono-num text-[11px] text-[#F5F2EB]"
                        />
                        <input
                          type="text"
                          value={miniRemLabel}
                          onChange={(e) => setMiniRemLabel(e.target.value)}
                          placeholder="Judul pengingat..."
                          className="flex-1 min-w-0 rounded-[4px] border border-[#383732] bg-[#0B0B0A] px-2 py-1 text-[11px] text-[#F5F2EB]"
                        />
                        <button
                          type="submit"
                          className="px-2.5 rounded-[4px] bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] font-extrabold cursor-pointer"
                        >
                          Set
                        </button>
                      </form>

                      <div className="flex items-center gap-1.5">
                        {[10, 30].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              const d = new Date(Date.now() + m * 60_000);
                              const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                              onUpdateToolsState?.({
                                ...toolsState,
                                reminders: [
                                  ...toolsState.reminders,
                                  {
                                    id: `rem-${Date.now().toString(36)}`,
                                    timeHHMM: hhmm,
                                    label: `Pengingat +${m} Menit`,
                                    enabled: true,
                                  },
                                ].slice(0, 12),
                              });
                              onNotifyIsland?.(`PENGINGAT +${m}M · ${hhmm}`, 'volt');
                            }}
                            className="px-2 py-0.5 rounded-[3px] border border-[#383732] bg-[#0B0B0A] text-[10px] font-bold text-[#B5B0A4] hover:text-[#F5F2EB] cursor-pointer"
                          >
                            +{m}m
                          </button>
                        ))}
                      </div>

                      <div className="max-h-[84px] overflow-y-auto space-y-1 pr-0.5">
                        {toolsState.reminders.length === 0 ? (
                          <p className="text-[11px] text-[#B5B0A4] text-center py-3">
                            Belum ada pengingat jam. Atur jam meeting atau istirahatmu.
                          </p>
                        ) : (
                          toolsState.reminders.map((r) => (
                            <div
                              key={r.id}
                              className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-[4px] bg-[#0B0B0A] border border-[#272723] text-[11px]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateToolsState?.({
                                    ...toolsState,
                                    reminders: toolsState.reminders.map((x) =>
                                      x.id === r.id
                                        ? { ...x, enabled: !x.enabled, firedDateKey: undefined }
                                        : x
                                    ),
                                  })
                                }
                                className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded-[2px] border inline-flex items-center justify-center shrink-0 ${
                                    r.enabled
                                      ? 'border-[#39FF88] bg-[#10291B] text-[#39FF88]'
                                      : 'border-[#383732] bg-[#141412] text-transparent'
                                  }`}
                                >
                                  <CheckIcon className="w-2.5 h-2.5" />
                                </span>
                                <span className="font-mono-num font-bold text-[var(--accent)]">{r.timeHHMM}</span>
                                <span className={`truncate ${r.enabled ? '' : 'line-through text-[#7F7B71]'}`}>
                                  {r.label}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateToolsState?.({
                                    ...toolsState,
                                    reminders: toolsState.reminders.filter((x) => x.id !== r.id),
                                  })
                                }
                                aria-label={`Hapus pengingat ${r.label}`}
                                className="text-[#7F7B71] hover:text-[#FF4D2E] cursor-pointer p-0.5 shrink-0"
                              >
                                <TrashIcon className="w-3 h-3" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: AI Interactive Mini-Chat */}
              {drawerTab === 'ai' && (
                <div className="rounded-[5px] border border-[#2C2C27] bg-[#181815] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-num font-bold text-[#F5F2EB]">
                      {hasAiKey ? AI_PROVIDERS[aiProvider].name.toUpperCase() : 'CHAT + TOOL OFFLINE'}
                    </span>
                    <div className="flex items-center gap-2.5">
                      {recentAiMessages.length > 0 && onClearAiChat && (
                        <button
                          type="button"
                          onClick={onClearAiChat}
                          className="text-[10px] font-bold text-[#B5B0A4] hover:text-[#FF4D2E] cursor-pointer"
                        >
                          Bersihkan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onOpenAiSettings();
                          setExpanded(false);
                        }}
                        className="font-bold text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        {hasAiKey ? 'Atur AI' : 'Pasang API Key'}
                      </button>
                    </div>
                  </div>

                  <div
                    ref={aiListRef}
                    className="h-[132px] overflow-y-auto space-y-1.5 pr-0.5 rounded-[4px] border border-[#272723] bg-[#0B0B0A] p-2"
                  >
                    {paletteItems.length > 0 ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[9px] font-mono-num text-[#9E998E] pb-0.5">
                          <span className="font-bold text-[var(--accent)]">
                            PERINTAH LOKAL · 0 MS · 0 TOKEN
                          </span>
                          <span>↑↓ pilih · Shift+Enter: AI</span>
                        </div>
                        {paletteItems.map((item, idx) => {
                          const selected = idx === paletteIndex;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onMouseEnter={() => setPaletteIndex(idx)}
                              onClick={() => executePaletteItem(item)}
                              className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] border text-left cursor-pointer transition-colors ${
                                selected
                                  ? 'border-[var(--accent)] bg-[#191913]'
                                  : 'border-[#272723] bg-[#121210] hover:border-[#4A4940]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold text-[#F5F2EB] truncate">
                                  {item.title}
                                </p>
                                <p className="text-[9px] text-[#9E998E] truncate">
                                  {item.subtitle}
                                </p>
                              </div>
                              <span
                                className={`font-mono-num text-[9px] font-extrabold px-1.5 py-0.5 rounded-[3px] shrink-0 ${
                                  item.kind === 'math'
                                    ? 'bg-[#10291B] text-[#39FF88] border border-[#39FF88]/40'
                                    : selected
                                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                                      : 'bg-[#1B1B18] text-[#B5B0A4] border border-[#2E2E29]'
                                }`}
                              >
                                {item.badge}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : recentAiMessages.length === 0 ? (
                      <div className="h-full flex flex-col justify-between gap-2">
                        <p className="text-[11px] text-[#B5B0A4] leading-snug">
                          Tanya AI, hitung cepat, cek cuaca live, cari di Google, atau buka aplikasi.
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_ISLAND_AI.map((q) => (
                            <button
                              key={q.label}
                              type="button"
                              onClick={() => onRunAiPrompt(q.prompt)}
                              className="min-h-[24px] px-2 py-0.5 rounded-[4px] border border-[#383732] hover:border-[var(--accent)] bg-[#141412] text-[10px] font-medium text-[#B5B0A4] hover:text-[#F5F2EB] cursor-pointer"
                            >
                              {q.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        {recentAiMessages.map((msg) => {
                          const isUser = msg.role === 'user';
                          const copied = copiedAiId === msg.id;
                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`max-w-[92%] rounded-[4px] px-2 py-1 text-[11px] leading-snug ${
                                  isUser
                                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                                    : 'bg-[#181815] border border-[#2C2C27] text-[#F5F2EB]'
                                }`}
                              >
                                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                {!isUser && msg.steps && msg.steps.length > 0 && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {msg.steps.map((s, idx) => (
                                      <span
                                        key={`${s.tool}-${idx}`}
                                        className="font-mono-num text-[9px] font-bold px-1.5 py-0.5 rounded-[2px] border border-[#39FF88]/40 bg-[#10291B] text-[#39FF88]"
                                      >
                                        ✓ {s.label}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {!isUser && (
                                  <div className="mt-1 flex items-center justify-end">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard
                                          ?.writeText(msg.copyValue ?? msg.text)
                                          .catch(() => {});
                                        setCopiedAiId(msg.id);
                                        window.setTimeout(
                                          () => setCopiedAiId((cur) => (cur === msg.id ? null : cur)),
                                          1200
                                        );
                                      }}
                                      className="font-mono-num text-[9px] font-bold text-[#B5B0A4] hover:text-[var(--accent)] cursor-pointer"
                                    >
                                      {copied ? '✓ Disalin' : 'Salin'}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        {aiBusy && (
                          <p className="font-mono-num text-[10px] text-[var(--accent)] animate-pulse">
                            Mengetik balasan...
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <form onSubmit={handleAiSubmit} className="flex gap-1.5">
                    <input
                      ref={aiInputRef}
                      type="text"
                      value={aiInput}
                      onChange={(e) => setAiInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (paletteItems.length === 0) return;
                        if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          setPaletteIndex((prev) =>
                            prev + 1 >= paletteItems.length ? 0 : prev + 1
                          );
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          setPaletteIndex((prev) =>
                            prev <= -1 ? paletteItems.length - 1 : prev - 1
                          );
                        } else if (
                          e.key === 'Enter' &&
                          !e.shiftKey &&
                          paletteIndex >= 0 &&
                          paletteItems[paletteIndex]
                        ) {
                          e.preventDefault();
                          executePaletteItem(paletteItems[paletteIndex]);
                        } else if (e.key === 'Tab') {
                          e.preventDefault();
                          executePaletteItem(paletteItems[Math.max(0, paletteIndex)]);
                        }
                      }}
                      placeholder="Ketik app, timer 20, vol 50, pin, atau tanya AI..."
                      className="flex-1 min-w-0 rounded-[4px] bg-[#0B0B0A] border border-[#383732] focus:border-[var(--accent)] px-2.5 py-1.5 text-xs text-[#F5F2EB] placeholder:text-[#7F7B71]"
                    />
                    <button
                      type="submit"
                      disabled={aiBusy}
                      className="min-h-[30px] px-3 rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] disabled:opacity-50 text-xs font-extrabold cursor-pointer shrink-0"
                    >
                      {aiBusy ? '...' : 'Kirim'}
                    </button>
                  </form>
                </div>
              )}

              {/* Tab 4: Shelf 2.0 (Native 1-Click Copy + Open + Reveal) */}
              {drawerTab === 'shelf' && (
                <div className="rounded-[5px] border border-[#2C2C27] bg-[#181815] p-2.5 space-y-2">
                  <form onSubmit={handleAddDraft} className="flex gap-1">
                    <input
                      type="text"
                      value={shelfDraft}
                      onChange={(e) => setShelfDraft(e.target.value)}
                      placeholder="Catatan atau link..."
                      className="flex-1 min-w-0 rounded-[4px] bg-[#0B0B0A] border border-[#383732] focus:border-[var(--accent)] px-2 py-1.5 text-xs text-[#F5F2EB] placeholder:text-[#7F7B71]"
                    />
                    <button
                      type="submit"
                      className="min-h-[30px] px-2 rounded-[4px] border border-[#383732] bg-[#1E1E1B] hover:border-[var(--accent)] hover:text-[var(--accent)] text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Simpan
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handlePickFiles}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        pickingFileRef.current = true;
                        fileInputRef.current?.click();
                      }}
                      className="min-h-[30px] px-2 rounded-[4px] border border-[#383732] bg-[#1E1E1B] hover:border-[var(--accent)] text-[#F5F2EB] text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      + File
                    </button>
                    {onCaptureScreenshot && (
                      <button
                        type="button"
                        onClick={() => {
                          setExpanded(false);
                          window.setTimeout(() => onCaptureScreenshot(), 120);
                        }}
                        title="Tangkap screenshot layar penuh langsung ke Shelf"
                        className="min-h-[30px] px-2 rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-[11px] font-extrabold cursor-pointer shrink-0"
                      >
                        Layar
                      </button>
                    )}
                    {onCaptureRegion && (
                      <button
                        type="button"
                        onClick={() => {
                          setExpanded(false);
                          window.setTimeout(() => onCaptureRegion(), 120);
                        }}
                        title="Pilih & potong area layar ke Shelf + Clipboard"
                        className="min-h-[30px] px-2 rounded-[4px] border border-[var(--accent)] bg-[#141410] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-ink)] text-[11px] font-extrabold cursor-pointer shrink-0"
                      >
                        Area
                      </button>
                    )}
                  </form>

                  {shelfItems.length > 0 ? (
                    <div className="space-y-1.5">
                      <ul className="space-y-1 max-h-[146px] overflow-y-auto pr-0.5">
                        {shelfItems.slice(0, 6).map((item) => {
                          const badgeLabel =
                            item.kind === 'image'
                              ? 'FOTO'
                              : item.kind === 'file'
                                ? 'FILE'
                                : item.kind === 'link'
                                  ? 'LINK'
                                  : 'TEKS';
                          const feedback = feedbackItemId?.id === item.id ? feedbackItemId.text : null;

                          const handleCopyShelfItem = async () => {
                            let ok = false;
                            if (item.filePath && onCopyShelfFile) {
                              ok = await onCopyShelfFile(item.filePath);
                            } else {
                              await navigator.clipboard?.writeText(item.content).then(
                                () => {
                                  ok = true;
                                },
                                () => {
                                  ok = false;
                                }
                              );
                            }
                            setFeedbackItemId({ id: item.id, text: ok ? 'Tersalin!' : 'Gagal salin' });
                            window.setTimeout(
                              () => setFeedbackItemId((cur) => (cur?.id === item.id ? null : cur)),
                              1400
                            );
                          };

                          return (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-[4px] border border-[#2C2C27] bg-[#0B0B0A] text-[11px]"
                            >
                              <button
                                type="button"
                                onClick={() => activateItem(item)}
                                title={
                                  item.filePath
                                    ? `Klik untuk buka: ${item.filePath}`
                                    : `Klik untuk salin: ${item.content}`
                                }
                                className="flex items-center gap-2 min-w-0 flex-1 text-left text-[#F5F2EB] hover:text-[var(--accent)] cursor-pointer"
                              >
                                {item.kind === 'image' && item.previewUrl ? (
                                  <img
                                    src={item.previewUrl}
                                    alt={item.title}
                                    className="w-6 h-6 rounded-[2px] object-cover border border-[#383732] shrink-0"
                                  />
                                ) : (
                                  <span className="font-mono-num text-[9px] font-bold px-1.5 py-0.5 rounded-[2px] border border-[#383732] bg-[#181815] text-[var(--accent)] shrink-0">
                                    {badgeLabel}
                                  </span>
                                )}
                                <span className="truncate flex-1">{feedback ?? item.title}</span>
                                {item.sizeLabel && !feedback && (
                                  <span className="font-mono-num text-[9px] text-[#7F7B71] shrink-0">
                                    {item.sizeLabel}
                                  </span>
                                )}
                              </button>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={handleCopyShelfItem}
                                  title="Salin ke clipboard (siap Ctrl+V)"
                                  className="px-1.5 py-0.5 rounded-[3px] border border-[#383732] hover:border-[var(--accent)] bg-[#141412] font-mono-num text-[9px] font-bold text-[var(--accent)] cursor-pointer"
                                >
                                  Copy
                                </button>
                                {item.filePath && onRevealShelfFile && (
                                  <button
                                    type="button"
                                    onClick={() => onRevealShelfFile(item.filePath!)}
                                    aria-label={`Tampilkan folder ${item.title}`}
                                    title="Tampilkan di File Explorer"
                                    className="text-[#B5B0A4] hover:text-[var(--accent)] cursor-pointer p-0.5"
                                  >
                                    <FolderIcon className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onRemoveShelfItem(item.id)}
                                  aria-label={`Hapus ${item.title}`}
                                  className="text-[#B5B0A4] hover:text-[#FF4D2E] cursor-pointer p-0.5"
                                >
                                  <TrashIcon className="w-3 h-3" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                      {onClearShelf && (
                        <div className="flex justify-between items-center text-[10px] text-[#7F7B71]">
                          <span>Klik Copy lalu Ctrl+V ke WA / Discord / Docs</span>
                          <button
                            type="button"
                            onClick={onClearShelf}
                            className="font-bold text-[#B5B0A4] hover:text-[#FF4D2E] cursor-pointer"
                          >
                            Bersihkan ({shelfItems.length})
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#B5B0A4] text-center py-3">
                      Tarik file, foto, link, atau teks ke atas kapsul untuk simpan &amp; salin cepat.
                    </p>
                  )}
                </div>
              )}

              {/* Tab 5: Daily Micro-Tools (5 focused tools) */}
              {drawerTab === 'tools' && (
                <div className="rounded-[5px] border border-[#2C2C27] bg-[#181815] p-2.5 space-y-2">
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        { id: 'notes', label: 'Catatan' },
                        { id: 'clipboard', label: 'Clip' },
                        { id: 'snippets', label: 'Snippet' },
                        { id: 'color', label: 'Warna' },
                        { id: 'awake', label: keepAwakeEnabled || systemStatus?.pinnedWindowTitle ? 'Layar+' : 'Layar' },
                      ] as const
                    ).map((mt) => (
                      <button
                        key={mt.id}
                        type="button"
                        onClick={() => setMiniTool(mt.id)}
                        className={`min-h-[24px] rounded-[3px] border text-[10px] font-bold cursor-pointer ${
                          miniTool === mt.id
                            ? 'border-[var(--accent)] bg-[#1E1E1B] text-[var(--accent)]'
                            : 'border-[#2C2C27] bg-[#0B0B0A] text-[#B5B0A4] hover:text-[#F5F2EB]'
                        }`}
                      >
                        {mt.label}
                      </button>
                    ))}
                  </div>

                  {/* 5A. Scratchpad & Checklist */}
                  {miniTool === 'notes' && (
                    <div className="space-y-1.5">
                      <textarea
                        rows={2}
                        value={toolsState.scratchpad}
                        onChange={(e) =>
                          onUpdateToolsState?.({ ...toolsState, scratchpad: e.target.value })
                        }
                        placeholder="Catatan cepat (auto-save)..."
                        className="w-full rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-2 py-1 text-[11px] text-[#F5F2EB] placeholder:text-[#7F7B71] resize-none"
                      />
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const txt = miniCheckDraft.trim();
                          if (!txt) return;
                          onUpdateToolsState?.({
                            ...toolsState,
                            checklist: [
                              ...toolsState.checklist,
                              { id: `chk-${Date.now().toString(36)}`, text: txt, done: false },
                            ].slice(0, 20),
                          });
                          setMiniCheckDraft('');
                        }}
                        className="flex gap-1"
                      >
                        <input
                          type="text"
                          value={miniCheckDraft}
                          onChange={(e) => setMiniCheckDraft(e.target.value)}
                          placeholder="+ Checklist baru..."
                          className="flex-1 min-w-0 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-2 py-1 text-[11px] text-[#F5F2EB]"
                        />
                        <button
                          type="submit"
                          className="px-2.5 rounded-[4px] bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] font-extrabold cursor-pointer"
                        >
                          Tambah
                        </button>
                      </form>
                      <div className="max-h-[78px] overflow-y-auto space-y-1 pr-0.5">
                        {toolsState.checklist.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between gap-1.5 px-2 py-0.5 rounded-[3px] bg-[#0B0B0A] border border-[#272723] text-[11px]"
                          >
                            <label className="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={c.done}
                                onChange={() =>
                                  onUpdateToolsState?.({
                                    ...toolsState,
                                    checklist: toolsState.checklist.map((item) =>
                                      item.id === c.id ? { ...item, done: !item.done } : item
                                    ),
                                  })
                                }
                                className="w-3 h-3 accent-[var(--accent)]"
                              />
                              <span className={`truncate ${c.done ? 'line-through text-[#7F7B71]' : ''}`}>
                                {c.text}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateToolsState?.({
                                  ...toolsState,
                                  checklist: toolsState.checklist.filter((item) => item.id !== c.id),
                                })
                              }
                              aria-label={`Hapus ${c.text}`}
                              className="text-[#7F7B71] hover:text-[#FF4D2E] cursor-pointer p-0.5"
                            >
                              <TrashIcon className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 5B. Win32 Clipboard History */}
                  {miniTool === 'clipboard' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={miniClipSearch}
                          onChange={(e) => setMiniClipSearch(e.target.value)}
                          placeholder="Cari riwayat salin..."
                          className="flex-1 min-w-0 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-2 py-1 text-[11px] text-[#F5F2EB] placeholder:text-[#7F7B71]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateToolsState?.({
                              ...toolsState,
                              clipboardPaused: !toolsState.clipboardPaused,
                            })
                          }
                          className={`px-2 py-1 rounded-[4px] border text-[10px] font-bold cursor-pointer shrink-0 ${
                            toolsState.clipboardPaused
                              ? 'border-[#FFB800] bg-[#2B2109] text-[#FFB800]'
                              : 'border-[#383732] bg-[#0B0B0A] text-[#39FF88]'
                          }`}
                        >
                          {toolsState.clipboardPaused ? 'Jeda' : 'Aktif'}
                        </button>
                        {onRunOcr && (
                          <button
                            type="button"
                            onClick={() => {
                              setExpanded(false);
                              window.setTimeout(() => onRunOcr(), 120);
                            }}
                            title="Pilih area layar untuk salin teks (Windows OCR offline)"
                            className="px-2 py-1 rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] font-extrabold cursor-pointer shrink-0"
                          >
                            OCR
                          </button>
                        )}
                        {toolsState.clipboardHistory.some((c) => !c.pinned) && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateToolsState?.({
                                ...toolsState,
                                clipboardHistory: toolsState.clipboardHistory.filter((c) => c.pinned),
                              })
                            }
                            className="px-2 py-1 rounded-[4px] border border-[#383732] bg-[#0B0B0A] hover:border-[#FF4D2E] text-[10px] font-bold text-[#B5B0A4] hover:text-[#FF4D2E] cursor-pointer shrink-0"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <div className="max-h-[118px] overflow-y-auto space-y-1 pr-0.5">
                        {(() => {
                          const q = miniClipSearch.trim().toLowerCase();
                          const filtered = [...toolsState.clipboardHistory]
                            .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt)
                            .filter((c) => !q || c.text.toLowerCase().includes(q));
                          if (filtered.length === 0) {
                            return (
                              <p className="text-[11px] text-[#B5B0A4] text-center py-5">
                                {toolsState.clipboardHistory.length === 0
                                  ? 'Salin teks di Windows untuk mencatat otomatis di sini.'
                                  : 'Tidak ada riwayat yang cocok.'}
                              </p>
                            );
                          }
                          return filtered.map((entry) => (
                            <div
                              key={entry.id}
                              className="flex items-center justify-between gap-1 px-2 py-1 rounded-[4px] bg-[#0B0B0A] border border-[#272723] text-[11px]"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  if (onWriteClipboard) {
                                    onWriteClipboard(entry.text);
                                  } else {
                                    navigator.clipboard?.writeText(entry.text).catch(() => {});
                                  }
                                  setMiniCopiedId(entry.id);
                                  onNotifyIsland?.('CLIPBOARD DISALIN', 'good');
                                  window.setTimeout(
                                    () => setMiniCopiedId((c) => (c === entry.id ? null : c)),
                                    1100
                                  );
                                }}
                                title={entry.text}
                                className="min-w-0 flex-1 text-left truncate text-[#F5F2EB] hover:text-[var(--accent)] cursor-pointer"
                              >
                                {miniCopiedId === entry.id ? '✓ Tersalin' : entry.text.replace(/\s+/g, ' ')}
                              </button>
                              {onAskAiClipboard && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onAskAiClipboard(entry.text);
                                    setExpanded(false);
                                  }}
                                  title="Bawa teks ini ke Asisten AI"
                                  className="px-1.5 py-0.5 rounded-[3px] border border-[var(--accent)]/60 bg-[#181815] hover:bg-[var(--accent)] font-mono-num text-[9px] font-bold text-[var(--accent)] hover:text-[var(--accent-ink)] cursor-pointer shrink-0"
                                >
                                  AI
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateToolsState?.({
                                    ...toolsState,
                                    clipboardHistory: toolsState.clipboardHistory.map((x) =>
                                      x.id === entry.id ? { ...x, pinned: !x.pinned } : x
                                    ),
                                  })
                                }
                                title={entry.pinned ? 'Lepas pin' : 'Pin permanen'}
                                className={`px-1.5 py-0.5 rounded-[3px] border font-mono-num text-[9px] font-bold cursor-pointer shrink-0 ${
                                  entry.pinned
                                    ? 'border-[var(--accent)] bg-[#1C1C16] text-[var(--accent)]'
                                    : 'border-[#383732] bg-[#141412] text-[#7F7B71] hover:text-[#F5F2EB]'
                                }`}
                              >
                                PIN
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateToolsState?.({
                                    ...toolsState,
                                    clipboardHistory: toolsState.clipboardHistory.filter(
                                      (x) => x.id !== entry.id
                                    ),
                                  })
                                }
                                aria-label="Hapus riwayat clipboard"
                                className="text-[#7F7B71] hover:text-[#FF4D2E] cursor-pointer p-0.5 shrink-0"
                              >
                                <TrashIcon className="w-3 h-3" />
                              </button>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  )}

                  {/* 5C. Quick Snippets */}
                  {miniTool === 'snippets' && (
                    <div className="space-y-1.5">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const content = miniSnipContent.trim();
                          if (!content) return;
                          onUpdateToolsState?.({
                            ...toolsState,
                            snippets: [
                              {
                                id: `snp-${Date.now().toString(36)}`,
                                label: miniSnipLabel.trim() || content.slice(0, 18),
                                content,
                              },
                              ...toolsState.snippets,
                            ].slice(0, 20),
                          });
                          setMiniSnipLabel('');
                          setMiniSnipContent('');
                        }}
                        className="flex gap-1"
                      >
                        <input
                          type="text"
                          value={miniSnipLabel}
                          onChange={(e) => setMiniSnipLabel(e.target.value)}
                          placeholder="Label"
                          className="w-20 rounded-[4px] border border-[#383732] bg-[#0B0B0A] px-2 py-1 text-[11px] text-[#F5F2EB]"
                        />
                        <input
                          type="text"
                          value={miniSnipContent}
                          onChange={(e) => setMiniSnipContent(e.target.value)}
                          placeholder="Teks sering pakai..."
                          className="flex-1 min-w-0 rounded-[4px] border border-[#383732] bg-[#0B0B0A] px-2 py-1 text-[11px] text-[#F5F2EB]"
                        />
                        <button
                          type="submit"
                          className="px-2 rounded-[4px] bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] font-extrabold cursor-pointer"
                        >
                          Pin
                        </button>
                      </form>
                      <div className="max-h-[122px] overflow-y-auto space-y-1 pr-0.5">
                        {toolsState.snippets.length === 0 ? (
                          <p className="text-[11px] text-[#B5B0A4] text-center py-6">
                            Pin email, rekening, atau template chat favoritmu.
                          </p>
                        ) : (
                          toolsState.snippets.map((s) => (
                            <div
                              key={s.id}
                              className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-[4px] bg-[#0B0B0A] border border-[#272723] text-[11px]"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-bold text-[var(--accent)] mr-1.5">{s.label}:</span>
                                <span className="text-[#B5B0A4] truncate">{s.content}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (onWriteClipboard) {
                                    onWriteClipboard(s.content);
                                  } else {
                                    navigator.clipboard?.writeText(s.content).catch(() => {});
                                  }
                                  setMiniCopiedId(s.id);
                                  onNotifyIsland?.(`DISALIN · ${s.label.toUpperCase()}`, 'good');
                                  window.setTimeout(
                                    () => setMiniCopiedId((c) => (c === s.id ? null : c)),
                                    1100
                                  );
                                }}
                                className="px-1.5 py-0.5 rounded-[3px] border border-[#383732] bg-[#141412] font-mono-num text-[9px] font-bold text-[#39FF88] cursor-pointer shrink-0"
                              >
                                {miniCopiedId === s.id ? '✓' : 'Salin'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateToolsState?.({
                                    ...toolsState,
                                    snippets: toolsState.snippets.filter((x) => x.id !== s.id),
                                  })
                                }
                                aria-label={`Hapus ${s.label}`}
                                className="text-[#7F7B71] hover:text-[#FF4D2E] cursor-pointer p-0.5 shrink-0"
                              >
                                <TrashIcon className="w-3 h-3" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* 5D. Native Win32 Screen Color Picker */}
                  {miniTool === 'color' && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setExpanded(false);
                          onPickScreenColor?.();
                        }}
                        className="w-full min-h-[34px] rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-extrabold cursor-pointer"
                      >
                        Ambil Warna Layar (Klik Kiri / Esc Batal)
                      </button>

                      {toolsState.recentColors.length > 0 ? (
                        <div className="grid grid-cols-4 gap-1.5">
                          {toolsState.recentColors.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => {
                                if (onWriteClipboard) {
                                  onWriteClipboard(hex);
                                } else {
                                  navigator.clipboard?.writeText(hex).catch(() => {});
                                }
                                setMiniCopiedId(hex);
                                onNotifyIsland?.(`WARNA DISALIN · ${hex}`, 'good');
                                window.setTimeout(
                                  () => setMiniCopiedId((c) => (c === hex ? null : c)),
                                  1000
                                );
                              }}
                              className="flex items-center gap-1.5 px-1.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--accent)] bg-[#0B0B0A] font-mono-num text-[9px] font-bold cursor-pointer"
                            >
                              <span
                                className="w-3 h-3 rounded-[2px] border border-[#F2EFE9]/50 shrink-0"
                                style={{ backgroundColor: hex }}
                              />
                              <span className="truncate">{miniCopiedId === hex ? '✓ OK' : hex}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#B5B0A4] text-center py-4">
                          Arahkan mouse ke piksel mana saja di Windows lalu klik kiri untuk salin HEX.
                        </p>
                      )}
                    </div>
                  )}

                  {/* 5E. Keep Awake & Pin Jendela Always-on-Top */}
                  {miniTool === 'awake' && (
                    <div className="space-y-1.5">
                      <div className="rounded-[4px] border border-[#2C2C27] bg-[#0B0B0A] p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-[11px] font-extrabold">Keep Awake</p>
                            <span
                              className={`font-mono-num text-[9px] font-bold px-1.5 py-[1px] rounded-[2px] border ${
                                keepAwakeEnabled
                                  ? 'border-[#39FF88] bg-[#10291B] text-[#39FF88]'
                                  : 'border-[#383732] bg-[#141412] text-[#B5B0A4]'
                              }`}
                            >
                              {keepAwakeEnabled ? 'AKTIF' : 'MATI'}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#9E998E] truncate mt-0.5">
                            {keepAwakeEnabled
                              ? 'Layar & sleep Windows ditahan aktif'
                              : 'Mengikuti jadwal sleep Windows normal'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={onToggleKeepAwake}
                          className={`min-h-[28px] px-2.5 rounded-[4px] border text-[10px] font-extrabold cursor-pointer shrink-0 ${
                            keepAwakeEnabled
                              ? 'border-[#FF4D2E] bg-[#2E1510] text-[#FF4D2E]'
                              : 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                          }`}
                        >
                          {keepAwakeEnabled ? 'Matikan' : 'Aktifkan'}
                        </button>
                      </div>

                      <div className="rounded-[4px] border border-[#2C2C27] bg-[#0B0B0A] p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-extrabold">Pin Jendela Always-on-Top</p>
                          <p className="text-[10px] text-[#9E998E] truncate mt-0.5">
                            {systemStatus?.pinnedWindowTitle
                              ? `Di-pin: ${systemStatus.pinnedWindowTitle}`
                              : 'Kunci jendela terakhir selalu di atas'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {systemStatus?.pinnedWindowTitle && onUnpinAllWindows && (
                            <button
                              type="button"
                              onClick={onUnpinAllWindows}
                              className="min-h-[28px] px-2 rounded-[4px] border border-[#383732] bg-[#141412] hover:border-[#FF4D2E] text-[10px] font-bold text-[#B5B0A4] hover:text-[#FF4D2E] cursor-pointer"
                            >
                              Lepas
                            </button>
                          )}
                          {onTogglePinWindow && (
                            <button
                              type="button"
                              onClick={() => {
                                setExpanded(false);
                                window.setTimeout(() => onTogglePinWindow(), 100);
                              }}
                              className="min-h-[28px] px-2.5 rounded-[4px] border border-[var(--accent)] bg-[#191913] hover:bg-[var(--accent)] text-[10px] font-extrabold text-[var(--accent)] hover:text-[var(--accent-ink)] cursor-pointer"
                            >
                              Pin Jendela
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
