import { DAILY_ACTIONS, DAILY_GESTURES } from '../core/actions';
import type { DailyActionId, GestureType } from '../core/types';
import { HandWaveIcon } from './Icons';

interface GesturesViewProps {
  bindings: Record<GestureType, DailyActionId>;
  airGestureEnabled: boolean;
  pinchVolumeEnabled: boolean;
  cameraActive: boolean;
  onUpdateBinding: (gesture: GestureType, action: DailyActionId) => void;
  onResetBindings: () => void;
  onSimulateGesture: (gesture: GestureType) => void;
  onToggleAirGesture: () => void;
  onTogglePinchVolume: () => void;
  onStartCamera: () => void;
}

const ACTION_OPTIONS = Object.values(DAILY_ACTIONS);

export function GesturesView({
  bindings,
  airGestureEnabled,
  pinchVolumeEnabled,
  cameraActive,
  onUpdateBinding,
  onResetBindings,
  onSimulateGesture,
  onToggleAirGesture,
  onTogglePinchVolume,
  onStartCamera,
}: GesturesViewProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#272723]">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">KONTROL GESTUR</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Volume memakai gestur jepit naik-turun. Gestur 1 sampai 4 jari bisa dipasang bebas atau dibiarkan kosong.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!cameraActive && (
            <button
              type="button"
              onClick={onStartCamera}
              className="brutal-btn-accent min-h-[36px] px-3.5 py-1.5 rounded-[4px] text-xs font-extrabold cursor-pointer"
            >
              Nyalakan Kamera
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAirGesture}
            className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-[4px] border text-xs font-extrabold cursor-pointer ${
              airGestureEnabled
                ? 'bg-[var(--good-soft)] border-[var(--good)] text-[var(--good)]'
                : 'bg-[var(--surface)] border-[#383732] text-[var(--ink)]'
            }`}
          >
            <HandWaveIcon className="w-3.5 h-3.5" />
            Gestur: {airGestureEnabled ? 'AKTIF' : 'MATI'}
          </button>
        </div>
      </div>

      {/* Dedicated Pinch-and-Drag Volume Card */}
      <section className="brutal-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono-num text-[11px] font-bold text-[var(--accent)]">
            KONTROL ANALOG HALUS
          </span>
          <h2 className="text-sm font-extrabold mt-0.5">Volume Jepit &amp; Geser (Pinch-Drag)</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Tempelkan ujung jempol dan telunjuk lalu gerakkan tangan naik atau turun untuk mengatur volume Windows secara halus.
          </p>
        </div>

        <button
          type="button"
          onClick={onTogglePinchVolume}
          className={`min-h-[38px] px-4 py-1.5 rounded-[4px] border text-xs font-extrabold cursor-pointer shrink-0 ${
            pinchVolumeEnabled
              ? 'bg-[var(--accent)] border-[var(--border)] text-[#0B0B0A]'
              : 'bg-[#0B0B0A] border-[#383732] text-[var(--ink-muted)]'
          }`}
        >
          {pinchVolumeEnabled ? 'JEPIT VOLUME: AKTIF' : 'JEPIT VOLUME: MATI'}
        </button>
      </section>

      {/* Clean 7-Row Gesture Mapping Table */}
      <section className="brutal-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#272723]">
          <p className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">
            PEMETAAN TOMBOL GESTUR (TERMASUK 1-4 JARI)
          </p>
          <button
            type="button"
            onClick={onResetBindings}
            className="brutal-btn min-h-[34px] px-3 py-1 rounded-[4px] bg-[var(--surface-subtle)] text-xs font-bold cursor-pointer shrink-0"
          >
            Reset Standar
          </button>
        </div>

        <div className="divide-y divide-[#272723]">
          {DAILY_GESTURES.map((g) => {
            const actionId = bindings[g.type];
            const actionMeta = DAILY_ACTIONS[actionId];
            return (
              <div
                key={g.type}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">{g.label}</p>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    {g.cue} · Aksi desktop: <span className="font-mono-num text-[var(--ink)]">{actionMeta.desktopHint}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Aksi untuk ${g.label}`}
                    value={actionId}
                    onChange={(e) => onUpdateBinding(g.type, e.target.value as DailyActionId)}
                    className="min-h-[38px] rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
                  >
                    {ACTION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={actionId === 'none'}
                    onClick={() => onSimulateGesture(g.type)}
                    className="brutal-btn min-h-[38px] px-3.5 py-1.5 rounded-[4px] bg-[var(--surface-subtle)] disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold cursor-pointer"
                  >
                    Uji
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
