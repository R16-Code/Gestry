import { useEffect, useRef, useState } from 'react';
import { GESTURE_LABELS } from '../core/gestureRecognizer';
import type {
  AudioAppSession,
  CameraStatus,
  ClockReminder,
  CompanionState,
  EyeStyleId,
  GestureHoldPreview,
  IslandEvent,
  SpotifyTrack,
  VisionSample,
  WorkspaceRoutine,
} from '../core/types';
import {
  isTauriRuntime,
  listAudioSessions,
  setAudioSessionMute,
  setAudioSessionVolume,
} from '../platform/tauriBridge';
import { GestryEyes } from './GestryEyes';
import {
  CameraIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  HandWaveIcon,
  LayersIcon,
  PauseIcon,
  PlayIcon,
  ShieldIcon,
  TrashIcon,
  VolumeIcon,
} from './Icons';
import { ToggleSwitch } from './ToggleSwitch';

interface DailyHomeProps {
  cameraStatus: CameraStatus;
  loadingMessage: string;
  cameraError: string | null;
  showRawCamera: boolean;
  mediaStream: MediaStream | null;
  sample: VisionSample | null;
  companionState: CompanionState;
  gazeX: number;
  gazeY: number;
  peekDirection: number;
  calmMode: boolean;
  eyeStyle?: EyeStyleId;
  airGestureEnabled: boolean;
  peekGuardEnabled: boolean;
  routines: WorkspaceRoutine[];
  focusActive: boolean;
  focusSessionActive: boolean;
  focusMinutes: number;
  focusRemainingSec: number;
  reminders: ClockReminder[];
  isAudioPlaying: boolean;
  aiBusy: boolean;
  currentTrack: SpotifyTrack | null;
  trackProgressSec: number;
  volumePercent: number;
  holdPreview: GestureHoldPreview;
  onStartCamera: () => void;
  onToggleAirGesture: () => void;
  onTogglePeekGuard: () => void;
  onRunRoutine: (routineId?: string) => void;
  onOpenRoutines: () => void;
  onToggleFocus: () => void;
  onSaveFocusMinutes: (minutes: number) => void;
  onResetFocus: () => void;
  onEndFocus: () => void;
  onSaveReminders: (reminders: ClockReminder[]) => void;
  onNotifyIsland: (label: string, tone?: IslandEvent['tone']) => void;
  onToggleRawCamera: () => void;
  onToggleAudio: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onVolumeChange: (vol: number) => void;
  onPointerGaze: (x: number, y: number) => void;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DailyHome({
  cameraStatus,
  loadingMessage,
  cameraError,
  showRawCamera,
  mediaStream,
  sample,
  companionState,
  gazeX,
  gazeY,
  peekDirection,
  calmMode,
  eyeStyle = 'neo',
  airGestureEnabled,
  peekGuardEnabled,
  routines,
  focusActive,
  focusSessionActive,
  focusMinutes,
  focusRemainingSec,
  reminders,
  isAudioPlaying,
  aiBusy,
  currentTrack,
  trackProgressSec,
  volumePercent,
  holdPreview,
  onStartCamera,
  onToggleAirGesture,
  onTogglePeekGuard,
  onRunRoutine,
  onOpenRoutines,
  onToggleFocus,
  onSaveFocusMinutes,
  onResetFocus,
  onEndFocus,
  onSaveReminders,
  onNotifyIsland,
  onToggleRawCamera,
  onToggleAudio,
  onNextTrack,
  onPrevTrack,
  onVolumeChange,
  onPointerGaze,
}: DailyHomeProps) {
  const [timerDraftMinutes, setTimerDraftMinutes] = useState(String(focusMinutes));
  const [timerTabMode, setTimerTabMode] = useState<'countdown' | 'reminder'>('countdown');
  const [remTimeDraft, setRemTimeDraft] = useState(() => {
    const d = new Date(Date.now() + 15 * 60_000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [remLabelDraft, setRemLabelDraft] = useState('');
  const [showAppMixer, setShowAppMixer] = useState(false);
  const [appSessions, setAppSessions] = useState<AudioAppSession[]>([]);
  const [mixerLoading, setMixerLoading] = useState(false);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!showAppMixer || !isTauriRuntime()) return;
    let alive = true;
    const sync = async (spinner = false) => {
      if (spinner) setMixerLoading(true);
      const list = await listAudioSessions();
      if (!alive) return;
      setAppSessions(list);
      if (spinner) setMixerLoading(false);
    };
    sync(true);
    const id = window.setInterval(() => sync(false), 2500);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [showAppMixer]);

  useEffect(() => {
    setTimerDraftMinutes(String(focusMinutes));
  }, [focusMinutes]);

  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid) return;
    if (cameraStatus === 'ready' && showRawCamera && mediaStream) {
      if (vid.srcObject !== mediaStream) {
        vid.srcObject = mediaStream;
      }
      vid.play().catch(() => {});
    } else {
      vid.srcObject = null;
    }
  }, [cameraStatus, showRawCamera, mediaStream]);

  useEffect(() => {
    const canvas = radarCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (cameraStatus !== 'ready' || !sample) return;

    const mx = (x: number) => (1 - x) * w;
    const my = (y: number) => y * h;

    sample.faces.forEach((face, idx) => {
      const boxW = face.width * w;
      const boxH = face.height * h;
      const boxX = mx(face.x + face.width);
      const boxY = my(face.y);
      const isIntruder = idx > 0;

      ctx.strokeStyle = isIntruder ? '#FF4D2E' : '#39FF88';
      ctx.lineWidth = isIntruder ? 3 : 2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.fillStyle = isIntruder ? '#FF4D2E' : '#39FF88';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(isIntruder ? 'PENGINTIP' : 'UTAMA', boxX, Math.max(14, boxY - 6));
    });

    if (sample.handLandmarks && sample.handLandmarks.length >= 21) {
      const pts = sample.handLandmarks;
      const pairs: [number, number][] = [
        [0, 1], [1, 2], [2, 3], [3, 4],
        [0, 5], [5, 6], [6, 7], [7, 8],
        [5, 9], [9, 10], [10, 11], [11, 12],
        [9, 13], [13, 14], [14, 15], [15, 16],
        [13, 17], [17, 18], [18, 19], [19, 20],
        [0, 17],
      ];
      const accentHex =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#D4FF00';
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'square';
      for (const [a, b] of pairs) {
        ctx.beginPath();
        ctx.moveTo(mx(pts[a].x), my(pts[a].y));
        ctx.lineTo(mx(pts[b].x), my(pts[b].y));
        ctx.stroke();
      }
      pts.forEach((pt, idx) => {
        ctx.fillStyle = [4, 8, 12, 16, 20].includes(idx) ? accentHex : '#F5F2EB';
        ctx.beginPath();
        ctx.arc(mx(pt.x), my(pt.y), idx % 4 === 0 && idx > 0 ? 4 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, [cameraStatus, sample]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (cameraStatus === 'ready') return;
    const rect = e.currentTarget.getBoundingClientRect();
    onPointerGaze(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      ((e.clientY - rect.top) / rect.height) * 2 - 1
    );
  };

  const trackPct = currentTrack
    ? Math.min(100, Math.round((trackProgressSec / Math.max(currentTrack.durationSec, 1)) * 100))
    : 0;

  const pinnedRoutines = routines.filter((r) => r.pinToQuickControls);
  const enabledRemindersCount = reminders.filter((r) => r.enabled).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Ringkasan</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            {cameraStatus === 'ready'
              ? 'Kamera lokal aktif memantau gestur dan privasi secara offline.'
              : 'Dynamic Island aktif di tepi layar. Nyalakan kamera saat butuh kontrol gestur atau Peek Guard.'}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-full border ${
            cameraStatus === 'ready'
              ? 'border-[var(--good)]/50 bg-[var(--good-soft)] text-[var(--good)]'
              : 'border-[#2E2E29] bg-[#131311] text-[var(--ink-muted)]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full ${
              cameraStatus === 'ready' ? 'bg-[var(--good)]' : 'bg-[#6D695F]'
            }`}
          />
          {cameraStatus === 'ready' ? 'KAMERA AKTIF' : 'SIAGA'}
        </span>
      </header>

      {/* Row 1: Balanced Radar Stage (Left) + Now Playing & Volume (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-label="Radar kamera lokal"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => {
            if (cameraStatus !== 'ready') onPointerGaze(0, 0);
          }}
          className="lg:col-span-7 brutal-panel relative min-h-[264px] overflow-hidden bg-[#0B0B0A] select-none flex flex-col justify-center"
        >
          <video
            ref={previewVideoRef}
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover -scale-x-100 transition-opacity duration-200 ${
              cameraStatus === 'ready' && showRawCamera ? 'opacity-65' : 'opacity-0 pointer-events-none'
            }`}
          />
          <canvas ref={radarCanvasRef} width={480} height={300} className="absolute inset-0 w-full h-full" />

          {cameraStatus === 'off' && (
            <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center text-[#F5F2EB]">
              <GestryEyes
                mood={companionState}
                eyeStyle={eyeStyle}
                gazeX={gazeX}
                gazeY={gazeY}
                peekDirection={peekDirection}
                calmMode={calmMode}
                handDetected={Boolean(sample?.handLandmarks)}
                isPlayingMusic={isAudioPlaying}
                isThinking={aiBusy}
                interactive={true}
                size="lg"
              />
              <p className="mt-3.5 text-sm font-bold">Radar Kamera Nonaktif</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] max-w-xs">
                Gerakkan kursor untuk berinteraksi dengan Gestry, atau nyalakan kamera lokal.
              </p>
              <button
                type="button"
                onClick={onStartCamera}
                className="brutal-btn-accent mt-4 inline-flex items-center gap-2 min-h-[36px] px-4 py-1.5 rounded-[6px] text-xs font-extrabold cursor-pointer"
              >
                <CameraIcon className="w-4 h-4" />
                <span>Nyalakan Kamera Lokal</span>
              </button>
            </div>
          )}

          {cameraStatus === 'loading' && (
            <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center text-[#F5F2EB]">
              <GestryEyes mood="idle" isThinking={true} size="md" />
              <p className="mt-3 text-sm font-bold">Menyiapkan Radar Lokal</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{loadingMessage || 'Meminta akses kamera...'}</p>
            </div>
          )}

          {cameraStatus === 'error' && (
            <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center text-[#F5F2EB]">
              <GestryEyes mood="peek_alert" peekDirection={1} size="md" />
              <p className="mt-3 text-sm font-bold text-[#FF4D2E]">Kamera Tidak Dapat Diakses</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] max-w-xs">
                {cameraError || 'Pastikan izin kamera aktif dan tidak sedang dipakai app lain.'}
              </p>
              <button
                type="button"
                onClick={onStartCamera}
                className="brutal-btn mt-4 min-h-[36px] px-4 py-1.5 rounded-[6px] text-xs font-bold cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {cameraStatus === 'ready' && (
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#F5F2EB]">
              <span className="px-2.5 py-1 rounded-[6px] bg-[#131311]/90 border border-[#2C2C27] font-mono-num font-bold">
                Wajah: {sample?.faceCount ?? 0} · Tangan: {sample?.handLandmarks ? 'Terdeteksi' : 'Siaga'}
              </span>
              <button
                type="button"
                onClick={onToggleRawCamera}
                className="px-2.5 py-1 rounded-[6px] bg-[#131311]/90 border border-[#383732] hover:border-[var(--accent)] hover:text-[var(--accent)] font-bold cursor-pointer transition-colors"
              >
                {showRawCamera ? 'Sembunyikan Video' : 'Lihat Video'}
              </button>
            </div>
          )}
        </section>

        <section
          aria-label="Media aktif dan volume"
          className="lg:col-span-5 brutal-panel p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border ${
                  currentTrack
                    ? 'bg-[var(--good-soft)] text-[var(--good)] border-[var(--good)]/40'
                    : 'bg-[#0B0B0A] text-[var(--ink-muted)] border-[#2E2E29]'
                }`}
              >
                {currentTrack
                  ? `${currentTrack.sourceLabel ?? 'MEDIA'} · ${isAudioPlaying ? 'DIPUTAR' : 'JEDA'}`
                  : 'MEDIA · SIAGA'}
              </span>
              {holdPreview.type && (
                <span className="font-mono-num text-[11px] font-bold text-[var(--accent)] truncate">
                  {GESTURE_LABELS[holdPreview.type]} ({Math.round(holdPreview.progress * 100)}%)
                </span>
              )}
            </div>

            <div className="flex items-center gap-3.5">
              {currentTrack?.thumbnailUrl ? (
                <img
                  src={currentTrack.thumbnailUrl}
                  alt={currentTrack.title}
                  className="w-14 h-14 rounded-[8px] border border-[#2E2E29] object-cover shrink-0 bg-[#0B0B0A]"
                />
              ) : (
                <div className="w-14 h-14 rounded-[8px] border border-[#2A2A25] bg-[#0B0B0A] flex items-center justify-center text-[var(--ink-muted)] shrink-0">
                  <VolumeIcon className="w-5 h-5 opacity-60" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold tracking-tight truncate">
                  {currentTrack ? currentTrack.title : 'Tidak ada media diputar'}
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5 line-clamp-2">
                  {currentTrack
                    ? `${currentTrack.artist}${currentTrack.album ? ` · ${currentTrack.album}` : ''}`
                    : 'Putar Spotify, YouTube, atau VLC untuk kontrol otomatis.'}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-[#0B0B0A] border border-[#2A2A25] overflow-hidden">
                <div
                  className="h-full bg-[var(--good)] transition-[width] duration-300"
                  style={{ width: `${trackPct}%` }}
                />
              </div>
              <div className="flex justify-between font-mono-num text-[10px] text-[var(--ink-muted)]">
                <span>{currentTrack ? formatClock(trackProgressSec) : '00:00'}</span>
                <span>{currentTrack ? formatClock(currentTrack.durationSec) : '00:00'}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={onPrevTrack}
                disabled={!currentTrack}
                aria-label="Media sebelumnya"
                className="brutal-btn inline-flex items-center justify-center w-9 h-9 rounded-[6px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleAudio}
                disabled={!currentTrack}
                aria-label={isAudioPlaying ? 'Jeda media' : 'Putar media'}
                className="brutal-btn-accent inline-flex items-center justify-center gap-1.5 h-9 px-5 rounded-[6px] text-xs font-extrabold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                {isAudioPlaying ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4" />}
                <span>{isAudioPlaying ? 'Jeda' : 'Putar'}</span>
              </button>
              <button
                type="button"
                onClick={onNextTrack}
                disabled={!currentTrack}
                aria-label="Media berikutnya"
                className="brutal-btn inline-flex items-center justify-center w-9 h-9 rounded-[6px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-3.5 border-t border-[#22221E]">
            <div className="flex items-center gap-3">
              <VolumeIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span className="text-xs text-[var(--ink-muted)] shrink-0">Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={volumePercent}
                aria-label="Volume speaker"
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="flex-1 accent-[var(--accent)] cursor-pointer"
              />
              <span className="font-mono-num text-xs font-bold w-9 text-right">{volumePercent}%</span>
              {isTauriRuntime() && (
                <button
                  type="button"
                  onClick={() => setShowAppMixer((v) => !v)}
                  className={`min-h-[26px] px-2 rounded-[5px] border font-mono-num text-[10px] font-bold cursor-pointer shrink-0 transition-colors ${
                    showAppMixer
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[#32322C] bg-[#0B0B0A] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Mixer App
                </button>
              )}
            </div>

            {showAppMixer && (
              <div className="rounded-[8px] border border-[#262622] bg-[#0B0B0A] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-num font-bold text-[var(--accent)]">
                    MIXER PER APLIKASI ({appSessions.length})
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      setMixerLoading(true);
                      setAppSessions(await listAudioSessions());
                      setMixerLoading(false);
                    }}
                    className="font-mono-num text-[10px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {mixerLoading ? 'Memuat...' : 'Segarkan'}
                  </button>
                </div>

                {appSessions.length === 0 ? (
                  <p className="text-[11px] text-[var(--ink-muted)] text-center py-2">
                    Belum ada aplikasi yang sedang mengeluarkan suara.
                  </p>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-2 pr-1">
                    {appSessions.map((sess) => (
                      <div key={sess.id} className="flex items-center gap-2.5 text-xs">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            sess.active ? 'bg-[var(--good)]' : 'bg-[#5A5851]'
                          }`}
                        />
                        <span className="w-24 truncate font-semibold text-[11px]">{sess.name}</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={sess.muted ? 0 : sess.volume}
                          aria-label={`Volume ${sess.name}`}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setAppSessions((prev) =>
                              prev.map((x) =>
                                x.id === sess.id ? { ...x, volume: val, muted: false } : x
                              )
                            );
                            if (sess.muted) void setAudioSessionMute(sess.id, false);
                            void setAudioSessionVolume(sess.id, val);
                          }}
                          className="flex-1 accent-[var(--accent)] cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const nextMuted = !sess.muted;
                            setAppSessions((prev) =>
                              prev.map((x) =>
                                x.id === sess.id ? { ...x, muted: nextMuted } : x
                              )
                            );
                            void setAudioSessionMute(sess.id, nextMuted);
                          }}
                          className={`w-12 py-0.5 rounded-[4px] border font-mono-num text-[10px] font-bold cursor-pointer shrink-0 ${
                            sess.muted
                              ? 'border-[var(--danger)]/60 bg-[#2E1510] text-[var(--danger)]'
                              : 'border-[#32322C] bg-[#141412] text-[var(--ink)]'
                          }`}
                        >
                          {sess.muted ? 'MUTE' : `${sess.volume}%`}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Row 2: Separated Kontrol Cepat & Mode Aktivitas (Left) + Dedicated Timer & Pengingat (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-label="Kontrol cepat dan mode aktivitas"
          className="lg:col-span-6 brutal-panel p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <h2 className="font-mono-num text-[11px] font-bold tracking-wider text-[var(--ink-muted)]">
              KONTROL CEPAT
            </h2>

            <div className="divide-y divide-[#22221E]">
              <div className="pb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-[6px] bg-[#1B1B18] border border-[#2C2C27] flex items-center justify-center text-[var(--warn)] shrink-0">
                    <ShieldIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Peek Guard Anti-Intip</p>
                    <p className="text-xs text-[var(--ink-muted)] truncate">
                      Blokir layar saat terdeteksi 2+ wajah
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={peekGuardEnabled}
                  onChange={() => onTogglePeekGuard()}
                  ariaLabel="Toggle Peek Guard Anti-Intip"
                  tone="warn"
                />
              </div>

              <div className="pt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-[6px] bg-[#1B1B18] border border-[#2C2C27] flex items-center justify-center text-[var(--good)] shrink-0">
                    <HandWaveIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Kontrol Gestur Tangan</p>
                    <p className="text-xs text-[var(--ink-muted)] truncate">
                      Kendali media, scroll, volume &amp; mode pakai tangan
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={airGestureEnabled}
                  onChange={() => onToggleAirGesture()}
                  ariaLabel="Toggle Kontrol Gestur Tangan"
                  tone="good"
                />
              </div>
            </div>

            <div className="pt-3.5 border-t border-[#22221E] space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <LayersIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <h3 className="text-sm font-bold">Mode Aktivitas</h3>
                </div>
                <button
                  type="button"
                  onClick={onOpenRoutines}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
                >
                  Atur Mode
                </button>
              </div>

              {pinnedRoutines.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pinnedRoutines.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-[6px] border border-[#262622] bg-[#0B0B0A] px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{r.name}</p>
                        <p className="font-mono-num text-[10px] text-[var(--ink-muted)] truncate">
                          {r.apps.length} app
                          {r.startFocusMinutes ? ` · ${r.startFocusMinutes}m` : ''}
                          {r.enablePeekGuard ? ' · Guard' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRunRoutine(r.id)}
                        className="brutal-btn-accent min-h-[28px] px-2.5 py-1 rounded-[5px] text-[10px] font-extrabold cursor-pointer shrink-0"
                      >
                        Jalankan
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--ink-muted)]">
                  Belum ada mode yang di-pin ke Kontrol Cepat.
                </p>
              )}
            </div>
          </div>
        </section>

        <section
          aria-label="Timer dan pengingat"
          className="lg:col-span-6 brutal-panel p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClockIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <h2 className="text-sm font-bold">Timer &amp; Pengingat</h2>
            </div>
            <div className="inline-flex rounded-[6px] border border-[#2A2A25] bg-[#0B0B0A] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setTimerTabMode('countdown')}
                className={`px-2.5 py-1 rounded-[5px] cursor-pointer transition-colors ${
                  timerTabMode === 'countdown'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-bold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Timer
              </button>
              <button
                type="button"
                onClick={() => setTimerTabMode('reminder')}
                className={`px-2.5 py-1 rounded-[5px] cursor-pointer transition-colors ${
                  timerTabMode === 'reminder'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-bold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Pengingat ({enabledRemindersCount})
              </button>
            </div>
          </div>

          {timerTabMode === 'countdown' ? (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="rounded-[8px] border border-[#262622] bg-[#0B0B0A] px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono-num text-[10px] font-bold text-[var(--ink-muted)] block">
                    HITUNG MUNDUR FOKUS
                  </span>
                  <p className="font-mono-num text-3xl text-[var(--accent)] font-bold tracking-tight mt-0.5">
                    {formatClock(focusRemainingSec)}
                  </p>
                </div>
                <span
                  className={`font-mono-num text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                    focusActive
                      ? 'border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)]'
                      : 'border-[#2E2E29] bg-[#131311] text-[var(--ink-muted)]'
                  }`}
                >
                  {focusActive ? 'BERJALAN' : focusSessionActive ? 'DIJEDA' : 'SIAP'}
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = Number(timerDraftMinutes);
                  if (Number.isFinite(val)) onSaveFocusMinutes(val);
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={timerDraftMinutes}
                    onChange={(e) => setTimerDraftMinutes(e.target.value)}
                    aria-label="Atur durasi timer fokus (menit)"
                    className="w-16 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-2.5 py-1.5 font-mono-num text-xs text-[var(--ink)]"
                  />
                  <span className="text-xs text-[var(--ink-muted)]">mnt</span>
                  <button
                    type="submit"
                    className="brutal-btn min-h-[32px] px-3 rounded-[6px] text-xs font-semibold cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>

                <div className="flex-1" />

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleFocus}
                    className={`min-h-[32px] px-3.5 rounded-[6px] text-xs font-bold cursor-pointer ${
                      focusActive
                        ? 'brutal-btn-accent'
                        : 'brutal-btn-accent'
                    }`}
                  >
                    {focusActive ? 'Jeda' : 'Mulai'}
                  </button>
                  <button
                    type="button"
                    onClick={onResetFocus}
                    className="brutal-btn min-h-[32px] px-3 rounded-[6px] text-xs font-semibold cursor-pointer"
                  >
                    Reset
                  </button>
                  {(focusActive || focusSessionActive) && (
                    <button
                      type="button"
                      onClick={onEndFocus}
                      className="min-h-[32px] px-3 rounded-[6px] border border-[var(--danger)]/50 bg-[var(--danger-soft)] text-xs font-bold text-[var(--danger)] cursor-pointer"
                    >
                      Akhiri
                    </button>
                  )}
                </div>
              </form>
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!/^\d{2}:\d{2}$/.test(remTimeDraft)) return;
                  const label = remLabelDraft.trim() || `Pengingat ${remTimeDraft}`;
                  onSaveReminders(
                    [
                      ...reminders,
                      {
                        id: `rem-${Date.now().toString(36)}`,
                        timeHHMM: remTimeDraft,
                        label,
                        enabled: true,
                      },
                    ].slice(0, 12)
                  );
                  setRemLabelDraft('');
                  onNotifyIsland(`PENGINGAT DIATUR · ${remTimeDraft}`, 'volt');
                }}
                className="flex gap-2"
              >
                <input
                  type="time"
                  value={remTimeDraft}
                  onChange={(e) => setRemTimeDraft(e.target.value)}
                  aria-label="Jam pengingat"
                  className="w-24 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-2.5 py-1.5 font-mono-num text-xs text-[var(--ink)]"
                />
                <input
                  type="text"
                  value={remLabelDraft}
                  onChange={(e) => setRemLabelDraft(e.target.value)}
                  placeholder="Judul pengingat (misal: Rapat tim)..."
                  className="flex-1 min-w-0 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 text-xs text-[var(--ink)]"
                />
                <button
                  type="submit"
                  className="brutal-btn-accent min-h-[32px] px-3.5 rounded-[6px] text-xs font-extrabold cursor-pointer shrink-0"
                >
                  Tambah
                </button>
              </form>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[var(--ink-muted)] mr-1">Cepat:</span>
                {[10, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      const d = new Date(Date.now() + m * 60_000);
                      const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                      onSaveReminders(
                        [
                          ...reminders,
                          {
                            id: `rem-${Date.now().toString(36)}`,
                            timeHHMM: hhmm,
                            label: `Pengingat +${m} Menit`,
                            enabled: true,
                          },
                        ].slice(0, 12)
                      );
                      onNotifyIsland(`PENGINGAT +${m}M · ${hhmm}`, 'volt');
                    }}
                    className="px-2.5 py-1 rounded-[5px] border border-[#2E2E29] bg-[#0B0B0A] hover:border-[var(--accent)] text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                  >
                    +{m} mnt
                  </button>
                ))}
              </div>

              {reminders.length > 0 ? (
                <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                  {reminders.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] border border-[#262622] bg-[#0B0B0A] text-xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onSaveReminders(
                            reminders.map((x) =>
                              x.id === r.id
                                ? { ...x, enabled: !x.enabled, firedDateKey: undefined }
                                : x
                            )
                          )
                        }
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded-[4px] border inline-flex items-center justify-center shrink-0 ${
                            r.enabled
                              ? 'border-[var(--good)] bg-[var(--good-soft)] text-[var(--good)]'
                              : 'border-[#383732] bg-[#141412] text-transparent'
                          }`}
                        >
                          <CheckIcon className="w-2.5 h-2.5" />
                        </span>
                        <span className="font-mono-num font-bold text-[var(--accent)]">
                          {r.timeHHMM}
                        </span>
                        <span className={`truncate ${r.enabled ? '' : 'line-through text-[var(--ink-muted)]'}`}>
                          {r.label}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveReminders(reminders.filter((x) => x.id !== r.id))}
                        aria-label={`Hapus ${r.label}`}
                        className="text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer p-1"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--ink-muted)] py-2">
                  Belum ada pengingat jam hari ini.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
