import {
  DAILY_GESTURES,
  makeRoutineActionId,
  resolveActionMeta,
  SYSTEM_ACTION_OPTIONS,
} from '../core/actions';
import type { DailyActionId, GestureType, WorkspaceRoutine } from '../core/types';
import { CameraIcon, HandWaveIcon, VolumeIcon } from './Icons';
import { ToggleSwitch } from './ToggleSwitch';

interface GesturesViewProps {
  bindings: Record<GestureType, DailyActionId>;
  routines: WorkspaceRoutine[];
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

export function GesturesView({
  bindings,
  routines,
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Kontrol Gestur</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Atur kontrol volume jepit dan pasang aksi media, navigasi, atau Mode Aktivitas ke gestur tangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!cameraActive && (
            <button
              type="button"
              onClick={onStartCamera}
              className="brutal-btn-accent inline-flex items-center gap-1.5 min-h-[34px] px-3.5 py-1.5 rounded-[6px] text-xs font-extrabold cursor-pointer"
            >
              <CameraIcon className="w-3.5 h-3.5" />
              <span>Nyalakan Kamera</span>
            </button>
          )}

          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-[8px] border border-[#262622] bg-[#131311]">
            <HandWaveIcon className={`w-4 h-4 ${airGestureEnabled ? 'text-[var(--good)]' : 'text-[var(--ink-muted)]'}`} />
            <span className="text-xs font-semibold">
              Gestur Tangan: <span className={airGestureEnabled ? 'text-[var(--good)]' : 'text-[var(--ink-muted)]'}>{airGestureEnabled ? 'Aktif' : 'Mati'}</span>
            </span>
            <ToggleSwitch
              checked={airGestureEnabled}
              onChange={() => onToggleAirGesture()}
              ariaLabel="Aktifkan Kontrol Gestur Tangan"
              tone="good"
            />
          </div>
        </div>
      </header>

      {/* Dedicated Pinch-and-Drag Volume Card */}
      <section
        className={`brutal-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-opacity ${
          !airGestureEnabled ? 'opacity-65' : ''
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[8px] bg-[#1B1B18] border border-[#2C2C27] flex items-center justify-center text-[var(--accent)] shrink-0 mt-0.5">
            <VolumeIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold">Volume Jepit &amp; Geser (Pinch-Drag)</h2>
              {!airGestureEnabled && (
                <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--warn)]/40 bg-[var(--warn-soft)] text-[var(--warn)]">
                  Terkunci saat Kontrol Gestur mati
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Tempelkan ujung jempol dan telunjuk lalu gerakkan naik atau turun untuk mengatur volume Windows secara halus.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-xs font-semibold text-[var(--ink-muted)]">
            {airGestureEnabled && pinchVolumeEnabled ? 'Aktif' : 'Mati'}
          </span>
          <ToggleSwitch
            checked={airGestureEnabled && pinchVolumeEnabled}
            disabled={!airGestureEnabled}
            onChange={() => onTogglePinchVolume()}
            ariaLabel="Aktifkan Volume Jepit dan Geser"
          />
        </div>
      </section>

      {/* Gesture Mapping Table */}
      <section className="brutal-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#22221E]">
          <div>
            <h2 className="font-mono-num text-[11px] font-bold tracking-wider text-[var(--ink-muted)]">
              PEMETAAN AKSI GESTUR
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetBindings}
            className="brutal-btn min-h-[32px] px-3 py-1 rounded-[6px] text-xs font-semibold cursor-pointer shrink-0"
          >
            Reset Standar
          </button>
        </div>

        {!airGestureEnabled && (
          <div className="rounded-[8px] border border-[var(--warn)]/35 bg-[var(--warn-soft)]/60 px-3.5 py-2.5 text-xs text-[var(--warn)]">
            Kontrol gestur sedang mati — hanya gestur yang dipasang ke{' '}
            <strong className="font-bold">Nyalakan / Matikan Gestur</strong> yang tetap aktif untuk menghidupkan kembali.
          </div>
        )}

        <div className="divide-y divide-[#22221E]">
          {DAILY_GESTURES.map((g) => {
            const actionId = bindings[g.type];
            const actionMeta = resolveActionMeta(actionId, routines);
            const isWakeGesture = !airGestureEnabled && actionId === 'toggle_air_gesture';
            return (
              <div
                key={g.type}
                className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-opacity ${
                  isWakeGesture
                    ? 'bg-[#191F18]/50 -mx-3 px-3 rounded-[8px]'
                    : !airGestureEnabled
                      ? 'opacity-65'
                      : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{g.label}</p>
                    {isWakeGesture && (
                      <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)]">
                        Aktif untuk bangun
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    {g.cue} · Target:{' '}
                    <span className="font-mono-num text-[var(--ink)]">{actionMeta.desktopHint}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Aksi untuk ${g.label}`}
                    value={actionId}
                    onChange={(e) => onUpdateBinding(g.type, e.target.value as DailyActionId)}
                    className="min-h-[36px] min-w-[210px] rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
                  >
                    <optgroup label="Aksi Sistem & Media">
                      {SYSTEM_ACTION_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                    {routines.length > 0 && (
                      <optgroup label="Mode Aktivitas">
                        {routines.map((r) => {
                          const rid = makeRoutineActionId(r.id);
                          return (
                            <option key={rid} value={rid}>
                              Jalankan: {r.name.trim() || 'Mode Tanpa Nama'}
                            </option>
                          );
                        })}
                      </optgroup>
                    )}
                  </select>

                  <button
                    type="button"
                    disabled={actionId === 'none'}
                    onClick={() => onSimulateGesture(g.type)}
                    className="brutal-btn min-h-[36px] px-3.5 py-1.5 rounded-[6px] disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold cursor-pointer"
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
