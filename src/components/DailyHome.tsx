import { useEffect, useRef, useState } from 'react';
import { GESTURE_LABELS } from '../core/gestureRecognizer';
import type {
  CameraStatus,
  ClockReminder,
  CompanionState,
  GestureHoldPreview,
  IslandEvent,
  SpotifyTrack,
  VisionSample,
  WorkspaceRoutine,
} from '../core/types';
import { GestryEyes } from './GestryEyes';
import {
  CameraIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  HandWaveIcon,
  PauseIcon,
  PlayIcon,
  ShieldIcon,
  SparkIcon,
  TrashIcon,
  VolumeIcon,
} from './Icons';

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
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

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
      ctx.strokeStyle = '#D4FF00';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'square';
      for (const [a, b] of pairs) {
        ctx.beginPath();
        ctx.moveTo(mx(pts[a].x), my(pts[a].y));
        ctx.lineTo(mx(pts[b].x), my(pts[b].y));
        ctx.stroke();
      }
      pts.forEach((pt, idx) => {
        ctx.fillStyle = [4, 8, 12, 16, 20].includes(idx) ? '#D4FF00' : '#F5F2EB';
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#272723]">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">RINGKASAN</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            {cameraStatus === 'ready'
              ? 'Kamera lokal aktif memantau gestur dan privasi secara offline.'
              : 'Dynamic Island siap di tepi atas layar. Nyalakan kamera saat butuh kontrol gestur.'}
          </p>
        </div>

        <span
          className={`font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-[4px] border ${
            cameraStatus === 'ready'
              ? 'border-[var(--good)] bg-[var(--good-soft)] text-[var(--good)]'
              : 'border-[#383732] bg-[#0B0B0A] text-[var(--ink-muted)]'
          }`}
        >
          {cameraStatus === 'ready' ? 'KAMERA AKTIF' : 'SIAGA'}
        </span>
      </div>

      {/* Panel 1: Media Aktif & Volume */}
      <section aria-label="Media aktif dan volume" className="brutal-panel p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-[2px] border ${
                  currentTrack
                    ? 'bg-[var(--good-soft)] text-[var(--good)] border-[var(--good)]'
                    : 'bg-[#0B0B0A] text-[var(--ink-muted)] border-[#383732]'
                }`}
              >
                {currentTrack
                  ? `${currentTrack.sourceLabel ?? 'MEDIA'} // ${isAudioPlaying ? 'DIPUTAR' : 'JEDA'}`
                  : 'MEDIA // SIAGA'}
              </span>
              {holdPreview.type && (
                <span className="font-mono-num text-xs font-bold text-[var(--accent)]">
                  {GESTURE_LABELS[holdPreview.type]} ({Math.round(holdPreview.progress * 100)}%)
                </span>
              )}
            </div>
            <h2 className="mt-2 text-base sm:text-lg font-extrabold tracking-tight truncate">
              {currentTrack ? currentTrack.title : 'Tidak ada media diputar'}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] truncate">
              {currentTrack
                ? `${currentTrack.artist}${currentTrack.album ? ` · ${currentTrack.album}` : ''}`
                : 'Putar musik atau film di Spotify, Chrome, YouTube, atau VLC untuk kontrol otomatis.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrevTrack}
              disabled={!currentTrack}
              aria-label="Media sebelumnya"
              className="brutal-btn inline-flex items-center justify-center min-w-[38px] min-h-[38px] rounded-[4px] bg-[var(--surface-subtle)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              disabled={!currentTrack}
              aria-label={isAudioPlaying ? 'Jeda media' : 'Putar media'}
              className="brutal-btn-accent inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-[4px] text-xs font-extrabold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isAudioPlaying ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4" />}
              {isAudioPlaying ? 'JEDA' : 'PUTAR'}
            </button>
            <button
              type="button"
              onClick={onNextTrack}
              disabled={!currentTrack}
              aria-label="Media berikutnya"
              className="brutal-btn inline-flex items-center justify-center min-w-[38px] min-h-[38px] rounded-[4px] bg-[var(--surface-subtle)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 w-full border border-[#383732] bg-[#0B0B0A] overflow-hidden rounded-[2px]">
            <div
              className="h-full bg-[var(--good)] transition-[width] duration-300"
              style={{ width: `${trackPct}%` }}
            />
          </div>
          <div className="flex justify-between font-mono-num text-[11px] text-[var(--ink-muted)]">
            <span>{currentTrack ? formatClock(trackProgressSec) : '00:00'}</span>
            <span>{currentTrack ? formatClock(currentTrack.durationSec) : '00:00'}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1 border-t border-[#272723]">
          <VolumeIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <span className="text-xs text-[var(--ink-muted)] shrink-0">Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={volumePercent}
            aria-label="Volume speaker"
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="flex-1 accent-[#D4FF00] cursor-pointer"
          />
          <span className="font-mono-num text-xs font-bold w-10 text-right">{volumePercent}%</span>
        </div>
      </section>

      {/* Panel 2: Balanced 2-Column Grid (Radar Kamera + Kontrol Cepat) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left: Radar Lokal */}
        <section
          aria-label="Radar kamera lokal"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => {
            if (cameraStatus !== 'ready') onPointerGaze(0, 0);
          }}
          className="md:col-span-6 brutal-panel relative min-h-[240px] overflow-hidden bg-[#0B0B0A] select-none flex flex-col justify-center"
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
            <div className="relative z-10 flex flex-col items-center justify-center p-5 text-center text-[#F5F2EB]">
              <GestryEyes
                mood={companionState}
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
              <p className="mt-3 font-mono-num text-xs font-bold">RADAR KAMERA NONAKTIF</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] max-w-xs">
                Gerakkan kursor atau klik matanya untuk interaksi, atau nyalakan kamera lokal.
              </p>
              <button
                type="button"
                onClick={onStartCamera}
                className="brutal-btn-accent mt-4 inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-[4px] text-xs font-extrabold cursor-pointer"
              >
                <CameraIcon className="w-4 h-4" />
                Nyalakan Kamera Lokal
              </button>
            </div>
          )}

          {cameraStatus === 'loading' && (
            <div className="relative z-10 flex flex-col items-center justify-center p-5 text-center text-[#F5F2EB]">
              <GestryEyes mood="idle" isThinking={true} size="md" />
              <p className="mt-3 font-mono-num text-xs font-bold">MENYIAPKAN RADAR LOKAL</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{loadingMessage || 'Meminta akses kamera...'}</p>
            </div>
          )}

          {cameraStatus === 'error' && (
            <div className="relative z-10 flex flex-col items-center justify-center p-5 text-center text-[#F5F2EB]">
              <GestryEyes mood="peek_alert" peekDirection={1} size="md" />
              <p className="mt-3 font-mono-num text-xs font-bold text-[#FF4D2E]">KAMERA TIDAK DAPAT DIAKSES</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] max-w-xs">
                {cameraError || 'Pastikan izin kamera aktif dan tidak sedang dipakai app lain.'}
              </p>
              <button
                type="button"
                onClick={onStartCamera}
                className="brutal-btn mt-4 min-h-[36px] px-4 py-1.5 rounded-[4px] bg-[#1E1E1B] text-xs font-bold cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {cameraStatus === 'ready' && (
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#F5F2EB]">
              <span className="px-2.5 py-1 rounded-[3px] bg-[#141412]/90 border border-[#383732] font-mono-num font-bold">
                WAJAH: {sample?.faceCount ?? 0} | TANGAN: {sample?.handLandmarks ? 'ADA' : 'NONE'}
              </span>
              <button
                type="button"
                onClick={onToggleRawCamera}
                className="px-2.5 py-1 rounded-[3px] bg-[#141412]/90 border border-[#F2EFE9] hover:bg-[#D4FF00] hover:text-[#0B0B0A] font-bold cursor-pointer"
              >
                {showRawCamera ? 'Sembunyikan Video' : 'Lihat Video'}
              </button>
            </div>
          )}
        </section>

        {/* Right: Kontrol Cepat Harian */}
        <section aria-label="Kontrol cepat" className="md:col-span-6 brutal-panel p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <h2 className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">KONTROL CEPAT</h2>

            <div className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-2.5">
                <ShieldIcon className="w-4 h-4 text-[var(--warn)] shrink-0" />
                <div>
                  <p className="text-sm font-bold">Peek Guard Anti-Intip</p>
                  <p className="text-xs text-[var(--ink-muted)]">Blokir layar saat ada 2+ wajah</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onTogglePeekGuard}
                className={`min-h-[32px] px-3 py-1 rounded-[4px] border text-xs font-extrabold cursor-pointer shrink-0 ${
                  peekGuardEnabled
                    ? 'bg-[var(--warn-soft)] border-[var(--warn)] text-[var(--warn)]'
                    : 'bg-[#0B0B0A] border-[#383732] text-[var(--ink)]'
                }`}
              >
                {peekGuardEnabled ? 'AKTIF' : 'MATI'}
              </button>
            </div>

            <div className="pt-3 border-t border-[#272723] space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SparkIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <p className="text-sm font-bold">Mode Aktivitas</p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRoutines}
                  className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
                >
                  Atur Mode
                </button>
              </div>

              {pinnedRoutines.length > 0 ? (
                <div className="space-y-1.5">
                  {pinnedRoutines.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-[4px] border border-[#272723] bg-[#0B0B0A] px-2.5 py-1.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{r.name}</p>
                        <p className="font-mono-num text-[10px] text-[var(--ink-muted)] truncate">
                          {r.apps.length} app
                          {r.startFocusMinutes ? ` · ${r.startFocusMinutes}m` : ''}
                          {r.enablePeekGuard ? ' · Peek Guard' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRunRoutine(r.id)}
                        className="min-h-[26px] px-2.5 py-0.5 rounded-[3px] border border-[#D4FF00] bg-[#D4FF00] text-[#0B0B0A] text-[10px] font-extrabold cursor-pointer shrink-0"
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

            <div className="pt-3 border-t border-[#272723] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClockIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <p className="text-sm font-bold">Timer &amp; Pengingat</p>
                </div>
                <div className="inline-flex rounded-[4px] border border-[#2C2C27] bg-[#0B0B0A] p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setTimerTabMode('countdown')}
                    className={`px-2 py-0.5 rounded-[3px] cursor-pointer ${
                      timerTabMode === 'countdown'
                        ? 'bg-[#D4FF00] text-[#0B0B0A]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Timer ({formatClock(focusRemainingSec)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimerTabMode('reminder')}
                    className={`px-2 py-0.5 rounded-[3px] cursor-pointer ${
                      timerTabMode === 'reminder'
                        ? 'bg-[#D4FF00] text-[#0B0B0A]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Pengingat ({reminders.filter((r) => r.enabled).length})
                  </button>
                </div>
              </div>

              {timerTabMode === 'countdown' ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono-num text-base text-[var(--accent)] font-extrabold">
                      {formatClock(focusRemainingSec)}
                    </p>
                    <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[2px] border border-[#383732] bg-[#0B0B0A] text-[var(--ink-muted)]">
                      {focusActive ? 'BERJALAN' : focusSessionActive ? 'DIJEDA' : 'SIAP'}
                    </span>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = Number(timerDraftMinutes);
                      if (Number.isFinite(val)) onSaveFocusMinutes(val);
                    }}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={timerDraftMinutes}
                      onChange={(e) => setTimerDraftMinutes(e.target.value)}
                      aria-label="Atur durasi timer fokus (menit)"
                      className="w-16 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-2.5 py-1 font-mono-num text-xs text-[var(--ink)]"
                    />
                    <span className="text-xs text-[var(--ink-muted)]">mnt</span>
                    <button
                      type="submit"
                      className="brutal-btn min-h-[30px] px-2.5 py-1 rounded-[4px] bg-[var(--surface-subtle)] text-[11px] font-bold cursor-pointer"
                    >
                      Simpan
                    </button>
                    <div className="flex-1" />
                    <button
                      type="button"
                      onClick={onToggleFocus}
                      className={`min-h-[30px] px-3 py-1 rounded-[4px] border text-xs font-extrabold cursor-pointer ${
                        focusActive
                          ? 'bg-[var(--accent)] border-[var(--border)] text-[#0B0B0A]'
                          : 'bg-[#0B0B0A] border-[#383732] hover:border-[var(--accent)] text-[var(--ink)]'
                      }`}
                    >
                      {focusActive ? 'Jeda' : 'Mulai'}
                    </button>
                    <button
                      type="button"
                      onClick={onResetFocus}
                      className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] bg-[#0B0B0A] hover:border-[var(--border)] text-xs font-bold text-[var(--ink)] cursor-pointer"
                    >
                      Reset
                    </button>
                    {(focusActive || focusSessionActive) && (
                      <button
                        type="button"
                        onClick={onEndFocus}
                        className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[var(--danger)] bg-[var(--danger-soft)] text-xs font-bold text-[var(--danger)] cursor-pointer"
                      >
                        Akhiri
                      </button>
                    )}
                  </form>
                </>
              ) : (
                <div className="space-y-2">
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
                    className="flex gap-1.5"
                  >
                    <input
                      type="time"
                      value={remTimeDraft}
                      onChange={(e) => setRemTimeDraft(e.target.value)}
                      aria-label="Jam pengingat"
                      className="w-24 rounded-[4px] border border-[#383732] bg-[#0B0B0A] px-2 py-1 font-mono-num text-xs text-[var(--ink)]"
                    />
                    <input
                      type="text"
                      value={remLabelDraft}
                      onChange={(e) => setRemLabelDraft(e.target.value)}
                      placeholder="Judul pengingat..."
                      className="flex-1 min-w-0 rounded-[4px] border border-[#383732] bg-[#0B0B0A] px-2.5 py-1 text-xs text-[var(--ink)]"
                    />
                    <button
                      type="submit"
                      className="brutal-btn-accent min-h-[30px] px-2.5 rounded-[4px] text-[11px] font-extrabold cursor-pointer shrink-0"
                    >
                      Set
                    </button>
                  </form>

                  <div className="flex gap-1.5">
                    {[10, 30].map((m) => (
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
                        className="px-2 py-0.5 rounded-[3px] border border-[#383732] bg-[#0B0B0A] text-[10px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        +{m}m
                      </button>
                    ))}
                  </div>

                  {reminders.length > 0 && (
                    <div className="space-y-1 max-h-24 overflow-y-auto pr-0.5">
                      {reminders.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] border border-[#272723] bg-[#0B0B0A] text-[11px]"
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
                            <span className="font-mono-num font-bold text-[var(--accent)]">
                              {r.timeHHMM}
                            </span>
                            <span className={`truncate ${r.enabled ? '' : 'line-through text-[#7F7B71]'}`}>
                              {r.label}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveReminders(reminders.filter((x) => x.id !== r.id))}
                            aria-label={`Hapus ${r.label}`}
                            className="text-[#7F7B71] hover:text-[#FF4D2E] cursor-pointer p-0.5"
                          >
                            <TrashIcon className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#272723] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <HandWaveIcon className="w-4 h-4 text-[var(--good)] shrink-0" />
                <div>
                  <p className="text-sm font-bold">Kontrol Gestur Tangan</p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Kendali media, scroll &amp; volume pakai tangan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleAirGesture}
                className={`min-h-[32px] px-3 py-1 rounded-[4px] border text-xs font-extrabold cursor-pointer shrink-0 ${
                  airGestureEnabled
                    ? 'bg-[var(--good-soft)] border-[var(--good)] text-[var(--good)]'
                    : 'bg-[#0B0B0A] border-[#383732] text-[var(--ink)]'
                }`}
              >
                {airGestureEnabled ? 'AKTIF' : 'MATI'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
