import { getCurrentWebview } from '@tauri-apps/api/webview';
import { useEffect, useState } from 'react';
import { createThumbnailDataUrl } from '../core/thumbnail';
import type { IslandWindowMode } from '../core/types';
import {
  configureIslandWindow,
  copyFileToClipboard,
  emitIslandAction,
  emitIslandReady,
  inspectDroppedFile,
  listenGlobalShortcut,
  listenIslandState,
  openLocalFile,
  revealLocalFile,
  showDashboardWindow,
  toggleIslandWindow,
  type IslandStatePayload,
} from '../platform/tauriBridge';
import { DEFAULT_TOOLS_STATE } from '../core/storage';
import { DynamicIsland } from './DynamicIsland';

const INITIAL_ISLAND_STATE: IslandStatePayload = {
  companionState: 'idle',
  gazeX: 0,
  gazeY: 0,
  peekDirection: 1,
  calmMode: false,
  autoHideIsland: true,
  islandPosition: 'top_center',
  islandMonitorIndex: null,
  accentTheme: 'lime',
  eyeStyle: 'neo',
  hoverSensitivity: 'normal',
  eyeBreakEnabled: false,
  eyeBreakIntervalMinutes: 20,
  eyeBreakDurationSeconds: 20,
  eyeBreakRemainingSec: 0,
  hydrationEnabled: false,
  hydrationIntervalMinutes: 60,
  cameraActive: false,
  isPaused: false,
  handDetected: false,
  islandEvent: null,
  airGestureEnabled: true,
  peekGuardEnabled: false,
  primaryRoutineName: '',
  focusDistracted: false,
  isAudioPlaying: false,
  currentTrack: null,
  trackProgressSec: 0,
  focusActive: false,
  focusSessionActive: false,
  focusMinutes: 25,
  focusRemainingSec: 25 * 60,
  volumeOverlay: null,
  lastGesture: null,
  holdPreview: { type: null, progress: 0 },
  shelfItems: [],
  aiProvider: 'gemini',
  hasAiKey: false,
  aiBusy: false,
  recentAiMessages: [],
  systemStatus: {
    batteryPercent: null,
    isCharging: false,
    audioDeviceName: '',
    audioIsWireless: false,
    wifiConnected: false,
    wifiSsid: '',
  },
  toolsState: DEFAULT_TOOLS_STATE,
  keepAwakeEnabled: false,
  livePickingColor: null,
  quickApps: [],
  routinesSummary: [],
};

export function IslandWindowApp() {
  const [state, setState] = useState<IslandStatePayload>(INITIAL_ISLAND_STATE);
  const [externalDragHover, setExternalDragHover] = useState(false);
  const [shelfDropPulse, setShelfDropPulse] = useState(0);
  const [quickAiPulse, setQuickAiPulse] = useState(0);
  const [windowMode, setWindowMode] = useState<IslandWindowMode>('slim');

  useEffect(() => {
    configureIslandWindow(windowMode, state.islandPosition, state.islandMonitorIndex);
    emitIslandAction({
      type: 'island_interaction',
      active: windowMode === 'expanded' || windowMode === 'hover',
    });
  }, [windowMode, state.islandPosition, state.islandMonitorIndex]);

  useEffect(() => {
    document.documentElement.dataset.accent = state.accentTheme || 'lime';
  }, [state.accentTheme]);

  useEffect(() => {
    document.documentElement.dataset.window = 'island';
    let unlistenState: (() => void) | undefined;
    let unlistenDragDrop: (() => void) | undefined;
    let unlistenShortcut: (() => void) | undefined;

    listenGlobalShortcut((action) => {
      if (action === 'quick_ai') {
        setQuickAiPulse((n) => n + 1);
      }
    }).then((fn) => {
      unlistenShortcut = fn;
    });

    listenIslandState((payload) => {
      setState(payload);
    }).then((fn) => {
      unlistenState = fn;
      emitIslandReady();
    });

    getCurrentWebview()
      .onDragDropEvent(async (event) => {
        if (event.payload.type === 'enter' || event.payload.type === 'over') {
          setExternalDragHover(true);
        } else if (event.payload.type === 'leave') {
          setExternalDragHover(false);
        } else if (event.payload.type === 'drop') {
          setExternalDragHover(false);
          const paths = event.payload.paths ?? [];
          for (const rawPath of paths.slice(0, 5)) {
            const info = await inspectDroppedFile(rawPath);
            if (!info) continue;
            const previewUrl =
              info.isImage && info.previewDataUrl
                ? await createThumbnailDataUrl(info.previewDataUrl)
                : undefined;
            await emitIslandAction({
              type: 'drop_shelf',
              title: info.name,
              content: info.path,
              kind: info.isImage ? 'image' : 'file',
              filePath: info.path,
              previewUrl,
              sizeLabel: info.sizeLabel,
            });
          }
          if (paths.length > 0) {
            setShelfDropPulse((n) => n + 1);
          }
        }
      })
      .then((fn) => {
        unlistenDragDrop = fn;
      })
      .catch(() => {});

    return () => {
      unlistenState?.();
      unlistenDragDrop?.();
      unlistenShortcut?.();
      delete document.documentElement.dataset.window;
    };
  }, []);

  const handleOpenDashboard = () => {
    showDashboardWindow();
  };

  return (
    <div className="min-h-screen w-full bg-transparent">
      <DynamicIsland
        companionState={state.companionState}
        gazeX={state.gazeX}
        gazeY={state.gazeY}
        peekDirection={state.peekDirection}
        calmMode={state.calmMode}
        eyeStyle={state.eyeStyle}
        eyeBreakEnabled={state.eyeBreakEnabled}
        eyeBreakIntervalMinutes={state.eyeBreakIntervalMinutes}
        eyeBreakDurationSeconds={state.eyeBreakDurationSeconds}
        eyeBreakRemainingSec={state.eyeBreakRemainingSec}
        hydrationEnabled={state.hydrationEnabled}
        hydrationIntervalMinutes={state.hydrationIntervalMinutes}
        autoHideIsland={state.autoHideIsland}
        islandPosition={state.islandPosition}
        hoverSensitivity={state.hoverSensitivity}
        inStandaloneWindow={true}
        cameraActive={state.cameraActive}
        isPaused={state.isPaused}
        handDetected={state.handDetected}
        islandEvent={state.islandEvent}
        airGestureEnabled={state.airGestureEnabled}
        peekGuardEnabled={state.peekGuardEnabled}
        primaryRoutineName={state.primaryRoutineName}
        focusDistracted={state.focusDistracted}
        isAudioPlaying={state.isAudioPlaying}
        currentTrack={state.currentTrack}
        trackProgressSec={state.trackProgressSec}
        focusActive={state.focusActive}
        focusSessionActive={state.focusSessionActive}
        focusMinutes={state.focusMinutes}
        focusRemainingSec={state.focusRemainingSec}
        volumeOverlay={state.volumeOverlay}
        lastGesture={state.lastGesture}
        holdPreview={state.holdPreview}
        shelfItems={state.shelfItems}
        aiProvider={state.aiProvider}
        hasAiKey={state.hasAiKey}
        aiBusy={state.aiBusy}
        recentAiMessages={state.recentAiMessages}
        systemStatus={state.systemStatus}
        toolsState={state.toolsState}
        keepAwakeEnabled={state.keepAwakeEnabled}
        livePickingColor={state.livePickingColor}
        quickApps={state.quickApps}
        routinesSummary={state.routinesSummary}
        onClearAiChat={() => emitIslandAction({ type: 'clear_ai_chat' })}
        externalDragHover={externalDragHover}
        shelfDropPulse={shelfDropPulse}
        quickAiPulse={quickAiPulse}
        onExpandedChange={undefined}
        onWindowModeChange={setWindowMode}
        onOpenDashboard={handleOpenDashboard}
        onHideIsland={() => {
          toggleIslandWindow();
        }}
        onToggleCamera={() => emitIslandAction({ type: 'toggle_camera' })}
        onTogglePause={() => emitIslandAction({ type: 'toggle_pause' })}
        onToggleAirGesture={() => emitIslandAction({ type: 'toggle_air_gesture' })}
        onTogglePeekGuard={() => emitIslandAction({ type: 'toggle_peek_guard' })}
        onRunPrimaryRoutine={() => emitIslandAction({ type: 'run_primary_routine' })}
        onOpenRoutines={() => {
          emitIslandAction({ type: 'open_routines_view' });
          showDashboardWindow();
        }}
        onToggleAudio={() => emitIslandAction({ type: 'toggle_audio' })}
        onNextTrack={() => emitIslandAction({ type: 'next_track' })}
        onPrevTrack={() => emitIslandAction({ type: 'prev_track' })}
        onToggleFocus={() => emitIslandAction({ type: 'toggle_focus' })}
        onSaveFocusMinutes={(minutes) => emitIslandAction({ type: 'save_focus_minutes', minutes })}
        onResetFocus={() => emitIslandAction({ type: 'reset_focus' })}
        onEndFocus={() => emitIslandAction({ type: 'end_focus' })}
        onRunAiPrompt={async (prompt) => {
          await emitIslandAction({ type: 'run_ai_prompt', prompt });
        }}
        onOpenAiSettings={() => {
          emitIslandAction({ type: 'open_ai_settings' });
          showDashboardWindow();
        }}
        onDropShelfData={(title, content, kind, meta) =>
          emitIslandAction({
            type: 'drop_shelf',
            title,
            content,
            kind,
            filePath: meta?.filePath,
            previewUrl: meta?.previewUrl,
            sizeLabel: meta?.sizeLabel,
          })
        }
        onOpenShelfFile={(path) => openLocalFile(path)}
        onRevealShelfFile={(path) => revealLocalFile(path)}
        onCopyShelfFile={(path) => copyFileToClipboard(path)}
        onClearShelf={() => emitIslandAction({ type: 'clear_shelf' })}
        onRemoveShelfItem={(id) => emitIslandAction({ type: 'remove_shelf', id })}
        onUpdateToolsState={(toolsState) => emitIslandAction({ type: 'update_tools_state', toolsState })}
        onToggleKeepAwake={() => emitIslandAction({ type: 'toggle_keep_awake' })}
        onToggleMute={() => emitIslandAction({ type: 'toggle_mute' })}
        onSetVolume={(percent) => emitIslandAction({ type: 'set_volume', percent })}
        onCaptureScreenshot={() => emitIslandAction({ type: 'capture_screenshot' })}
        onCaptureRegion={() => emitIslandAction({ type: 'capture_region' })}
        onRunOcr={() => emitIslandAction({ type: 'run_ocr' })}
        onToggleEyeBreak={() => emitIslandAction({ type: 'toggle_eye_break' })}
        onToggleHydration={() => emitIslandAction({ type: 'toggle_hydration' })}
        onTriggerEyeBreakNow={() => emitIslandAction({ type: 'trigger_eye_break_now' })}
        onSkipEyeBreak={() => emitIslandAction({ type: 'skip_eye_break' })}
        onWriteClipboard={(text) => emitIslandAction({ type: 'write_clipboard', text })}
        onPickScreenColor={async () => {
          await emitIslandAction({ type: 'pick_screen_color' });
          return null;
        }}
        onLaunchApp={(target, name) => emitIslandAction({ type: 'launch_app', target, name })}
        onRunRoutineById={(id) => emitIslandAction({ type: 'run_routine', id })}
        onAskAiClipboard={(text) => {
          emitIslandAction({ type: 'ask_ai_clipboard', text });
          showDashboardWindow();
        }}
        onStartFocusMinutes={(minutes) => emitIslandAction({ type: 'start_focus_minutes', minutes })}
        onTogglePinWindow={() => emitIslandAction({ type: 'toggle_pin_window' })}
        onUnpinAllWindows={() => emitIslandAction({ type: 'unpin_all_windows' })}
        onNotifyIsland={(label, tone) => emitIslandAction({ type: 'notify_island', label, tone })}
      />
    </div>
  );
}
