import { useEffect, useState } from 'react';
import type { IslandPosition } from '../core/types';
import {
  getWindowsAutostart,
  isTauriRuntime,
  setWindowsAutostart,
} from '../platform/tauriBridge';
import { GestryEyes } from './GestryEyes';
import {
  HandWaveIcon,
  LayersIcon,
  ShieldIcon,
  SparkIcon,
  WrenchIcon,
} from './Icons';
import { ToggleSwitch } from './ToggleSwitch';

interface OnboardingModalProps {
  open: boolean;
  islandPosition: IslandPosition;
  airGestureEnabled: boolean;
  peekGuardEnabled: boolean;
  onChangeIslandPosition: (pos: IslandPosition) => void;
  onToggleAirGesture: () => void;
  onTogglePeekGuard: () => void;
  onClose: () => void;
  onOpenRoutines: () => void;
}

export function OnboardingModal({
  open,
  islandPosition,
  airGestureEnabled,
  peekGuardEnabled,
  onChangeIslandPosition,
  onToggleAirGesture,
  onTogglePeekGuard,
  onClose,
  onOpenRoutines,
}: OnboardingModalProps) {
  const inTauri = isTauriRuntime();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [autoStartEnabled, setAutoStartEnabled] = useState(false);
  const [autoStartBusy, setAutoStartBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    if (inTauri) {
      getWindowsAutostart().then(setAutoStartEnabled);
    }
  }, [open, inTauri]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleToggleAutoStart = async (checked: boolean) => {
    setAutoStartBusy(true);
    const actual = await setWindowsAutostart(checked);
    setAutoStartEnabled(actual);
    setAutoStartBusy(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="max-w-lg w-full brutal-panel bg-[#131311] border-[#2E2E29] p-6 space-y-5 shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-full border border-[#2E2E29] bg-[#0B0B0A] text-[var(--accent)]">
              Langkah {step + 1} / 3
            </span>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === step
                      ? 'w-6 bg-[var(--accent)]'
                      : idx < step
                        ? 'w-3 bg-[var(--good)]'
                        : 'w-3 bg-[#2C2C27]'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            Lewati
          </button>
        </div>

        {/* Step Content */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="rounded-[10px] border border-[#262622] bg-[#0B0B0A] p-4 flex flex-col items-center text-center gap-2.5">
              <GestryEyes mood="active" size="md" />
              <div>
                <h2 id="onboarding-title" className="text-lg font-bold tracking-tight">
                  Selamat Datang di Gestry
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Dynamic Island always-on-top dan pendamping produktivitas harian di Windows.
                </p>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-[var(--ink-muted)]">
              <li className="flex items-start gap-2.5 rounded-[8px] border border-[#22221E] bg-[#0B0B0A]/60 px-3 py-2.5">
                <span className="font-mono-num font-bold text-[var(--accent)] shrink-0">01</span>
                <span>
                  Arahkan kursor (<strong className="text-[var(--ink)]">hover</strong>) ke Dynamic Island untuk melihat <strong className="text-[var(--ink)]">Album Art &amp; judul lagu penuh</strong> beserta kontrol cepat.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-[8px] border border-[#22221E] bg-[#0B0B0A]/60 px-3 py-2.5">
                <span className="font-mono-num font-bold text-[var(--accent)] shrink-0">02</span>
                <span>
                  Klik kapsul untuk membuka 5 tab ringkas (<strong className="text-[var(--ink)]">Utama, Timer, AI, Shelf, Tools</strong>).
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-[8px] border border-[#22221E] bg-[#0B0B0A]/60 px-3 py-2.5">
                <span className="font-mono-num font-bold text-[var(--accent)] shrink-0">03</span>
                <span>
                  Tekan <kbd className="font-mono-num px-1.5 py-0.5 rounded bg-[#1B1B18] border border-[#32322C] text-[var(--ink)]">Alt + G</kbd> kapan saja untuk sembunyikan atau tampilkan kapsul saat presentasi, nonton layar penuh, atau main game.
                </span>
              </li>
            </ul>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold">Pilih Posisi Dynamic Island</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'top_center', label: 'Tengah Atas' },
                    { id: 'top_right', label: 'Kanan Atas' },
                    { id: 'bottom_center', label: 'Bawah Layar' },
                  ] as const
                ).map((pos) => {
                  const selected = islandPosition === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => onChangeIslandPosition(pos.id)}
                      className={`min-h-[34px] px-2.5 py-1.5 rounded-[6px] border text-xs font-bold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                          : 'bg-[#0B0B0A] border-[#2E2E29] hover:border-[#4A4940] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {pos.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 id="onboarding-title" className="text-lg font-bold tracking-tight">
                100% Lokal &amp; Bebas Pilih Fitur
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-1 leading-relaxed">
                Kamera bersifat opsional dan seluruh deteksi MediaPipe berjalan <strong className="text-[var(--ink)]">100% offline di perangkat</strong>. Tidak ada video yang direkam atau diunggah ke server.
              </p>
            </div>

            <div className="divide-y divide-[#22221E] rounded-[8px] border border-[#262622] bg-[#0B0B0A] px-4 text-xs">
              <div className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-[6px] bg-[#131311] border border-[#2C2C27] flex items-center justify-center text-[var(--good)] shrink-0">
                    <HandWaveIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">Kontrol Gestur Tangan</p>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Volume jepit + gestur 1–4 jari ke media atau Mode Aktivitas
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={airGestureEnabled}
                  onChange={() => onToggleAirGesture()}
                  ariaLabel="Kontrol Gestur Tangan"
                  tone="good"
                />
              </div>

              <div className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-[6px] bg-[#131311] border border-[#2C2C27] flex items-center justify-center text-[var(--warn)] shrink-0">
                    <ShieldIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">Peek Guard Anti-Intip</p>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Tirai pengaman otomatis saat terdeteksi 2+ wajah di layar
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={peekGuardEnabled}
                  onChange={() => onTogglePeekGuard()}
                  ariaLabel="Peek Guard Anti-Intip"
                  tone="warn"
                />
              </div>

              {inTauri && (
                <div className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">Jalankan saat Windows menyala</p>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Buka Dynamic Island otomatis di latar belakang setiap startup
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={autoStartEnabled}
                    disabled={autoStartBusy}
                    onChange={handleToggleAutoStart}
                    ariaLabel="Jalankan saat Windows menyala"
                    tone="good"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 id="onboarding-title" className="text-lg font-bold tracking-tight">
                Pintasan untuk Aktivitas Harianmu
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Semua fitur utama siap dipakai dari Dynamic Island maupun dashboard ini.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-3 rounded-[8px] border border-[#262622] bg-[#0B0B0A] p-3.5">
                <div className="w-8 h-8 rounded-[6px] bg-[#131311] border border-[#2C2C27] flex items-center justify-center text-[var(--accent)] shrink-0">
                  <LayersIcon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-sm">Mode Aktivitas</p>
                  <p className="text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                    Buka paket aplikasi kerja dalam 1 klik, perintah AI, atau gestur tangan.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[8px] border border-[#262622] bg-[#0B0B0A] p-3.5">
                <div className="w-8 h-8 rounded-[6px] bg-[#131311] border border-[#2C2C27] flex items-center justify-center text-[var(--good)] shrink-0">
                  <SparkIcon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-sm">Asisten AI, Monitor &amp; Tools Harian</p>
                  <p className="text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                    Monitor RAM/CPU &amp; audio, Riwayat Clipboard, Quick Capture ke Shelf, Color Picker, Keep Awake, serta pilihan tema aksen.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[8px] border border-[#262622] bg-[#0B0B0A] p-3.5">
                <div className="w-8 h-8 rounded-[6px] bg-[#131311] border border-[#2C2C27] flex items-center justify-center text-[var(--ink)] shrink-0">
                  <WrenchIcon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-sm">Berjalan Tenang di System Tray</p>
                  <p className="text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                    Menutup jendela ini hanya menyembunyikan dashboard ke System Tray agar Dynamic Island tetap aktif.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[#22221E] flex items-center justify-between gap-2">
          <div>
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 2 ? 1 : 0))}
                className="brutal-btn min-h-[36px] px-4 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer"
              >
                Kembali
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 0 ? 1 : 2))}
                className="brutal-btn-accent min-h-[36px] px-5 py-1.5 rounded-[6px] text-xs font-extrabold cursor-pointer"
              >
                Lanjut
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRoutines();
                  }}
                  className="brutal-btn min-h-[36px] px-4 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer"
                >
                  Atur Mode
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="brutal-btn-accent min-h-[36px] px-5 py-1.5 rounded-[6px] text-xs font-extrabold cursor-pointer"
                >
                  Mulai Pakai Gestry
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
