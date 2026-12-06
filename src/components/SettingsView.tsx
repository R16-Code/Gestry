import { useEffect, useState } from 'react';
import type { CompanionState, DailyLog, IslandEvent, UserSettings } from '../core/types';
import {
  getWindowsAutostart,
  isTauriRuntime,
  setWindowsAutostart,
} from '../platform/tauriBridge';

interface SettingsViewProps {
  settings: UserSettings;
  todayLog: DailyLog;
  previewMood: CompanionState | null;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetLogs: () => void;
  onSimulatePeek: () => void;
  onPreviewMood: (mood: CompanionState | null) => void;
  onTriggerIslandEvent: (label: string, tone: IslandEvent['tone'], durationMs?: number) => void;
}

function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${totalSec} detik`;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hours === 0) return `${mins} menit`;
  return `${hours}j ${mins}m`;
}

export function SettingsView({
  settings,
  todayLog,
  previewMood,
  onUpdateSettings,
  onResetLogs,
  onSimulatePeek,
  onPreviewMood,
  onTriggerIslandEvent,
}: SettingsViewProps) {
  const inTauri = isTauriRuntime();
  const [confirmReset, setConfirmReset] = useState(false);
  const [autoStartEnabled, setAutoStartEnabled] = useState(false);
  const [autoStartBusy, setAutoStartBusy] = useState(false);

  useEffect(() => {
    if (!inTauri) return;
    getWindowsAutostart().then(setAutoStartEnabled);
  }, [inTauri]);

  const handleToggleAutoStart = async (checked: boolean) => {
    setAutoStartBusy(true);
    const actual = await setWindowsAutostart(checked);
    setAutoStartEnabled(actual);
    setAutoStartBusy(false);
    onTriggerIslandEvent(
      actual ? 'AUTO-START WINDOWS AKTIF' : 'AUTO-START WINDOWS MATI',
      actual ? 'good' : 'warn',
      2200
    );
  };

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-[#272723]">
        <h1 className="text-xl font-extrabold tracking-tight">PENGATURAN</h1>
        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
          Atur perilaku Dynamic Island, privasi kamera lokal, dan data sesi harianmu.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* Section 1: Dynamic Island & Kenyamanan */}
        <section className="brutal-panel p-5 space-y-4">
          <h2 className="text-sm font-extrabold tracking-tight">DYNAMIC ISLAND &amp; KENYAMANAN</h2>

          <label className="block text-xs">
            <div className="flex justify-between mb-1.5">
              <span className="font-semibold">Durasi default Timer Fokus</span>
              <span className="font-mono-num font-bold text-[var(--accent)]">
                {settings.focusMinutes} menit
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={settings.focusMinutes}
              onChange={(e) => onUpdateSettings({ focusMinutes: Number(e.target.value) })}
              className="w-full accent-[#D4FF00] cursor-pointer"
            />
          </label>

          <div className="space-y-3 pt-3 border-t border-[#272723] text-xs">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>Efek suara lembut saat gestur/timer</span>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#D4FF00]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>Mode mata kalem (kurangi lirikan spontan)</span>
              <input
                type="checkbox"
                checked={settings.calmEyesMode}
                onChange={(e) => onUpdateSettings({ calmEyesMode: e.target.checked })}
                className="w-4 h-4 accent-[#D4FF00]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>Mode Auto-Peek (menyusut tipis saat diam agar tidak menutup tab)</span>
              <input
                type="checkbox"
                checked={settings.autoHideIsland}
                onChange={(e) => onUpdateSettings({ autoHideIsland: e.target.checked })}
                className="w-4 h-4 accent-[#D4FF00]"
              />
            </label>

            {inTauri && (
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Jalankan otomatis saat Windows menyala</span>
                <input
                  type="checkbox"
                  disabled={autoStartBusy}
                  checked={autoStartEnabled}
                  onChange={(e) => handleToggleAutoStart(e.target.checked)}
                  className="w-4 h-4 accent-[#D4FF00] disabled:opacity-50"
                />
              </label>
            )}

            <div className="pt-2 border-t border-[#272723] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">Posisi Dynamic Island</span>
                <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">Alt+G sembunyikan</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'top_center', label: 'Tengah Atas' },
                    { id: 'top_right', label: 'Kanan Atas' },
                    { id: 'bottom_center', label: 'Bawah Layar' },
                  ] as const
                ).map((pos) => {
                  const selected = settings.islandPosition === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => onUpdateSettings({ islandPosition: pos.id })}
                      className={`min-h-[30px] px-2 py-1 rounded-[4px] border text-[11px] font-bold cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent)] text-[#0B0B0A] border-[var(--border)]'
                          : 'bg-[#0B0B0A] border-[#383732] hover:border-[var(--border)] text-[var(--ink)]'
                      }`}
                    >
                      {pos.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Privasi & Kamera */}
        <section className="brutal-panel p-5 space-y-4">
          <h2 className="text-sm font-extrabold tracking-tight">PRIVASI &amp; KAMERA</h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">Peek Guard Anti-Intip</p>
                <p className="text-[var(--ink-muted)] mt-0.5">
                  Tampilkan tirai pengaman saat terdeteksi 2+ wajah
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onSimulatePeek}
                  className="brutal-btn min-h-[30px] px-2.5 py-1 rounded-[4px] bg-[var(--surface-subtle)] text-[11px] font-bold cursor-pointer"
                >
                  Uji Tirai
                </button>
                <input
                  type="checkbox"
                  aria-label="Aktifkan Peek Guard Anti-Intip"
                  checked={settings.peekGuardEnabled}
                  onChange={(e) => onUpdateSettings({ peekGuardEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#D4FF00]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#272723]">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Jeda media otomatis saat pergi dari meja</span>
                <input
                  type="checkbox"
                  checked={settings.autoPauseOnAway}
                  onChange={(e) => onUpdateSettings({ autoPauseOnAway: e.target.checked })}
                  className="w-4 h-4 accent-[#D4FF00]"
                />
              </label>
            </div>

            <div className="pt-3 border-t border-[#272723] space-y-2.5">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <p className="font-semibold">Smart Focus Watchdog</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">
                    Tegur di Dynamic Island saat buka hiburan selama Timer Fokus
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.focusWatchdogEnabled}
                  onChange={(e) => onUpdateSettings({ focusWatchdogEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#D4FF00]"
                />
              </label>

              {settings.focusWatchdogEnabled && (
                <label className="block">
                  <span className="text-[11px] font-bold text-[var(--ink-muted)]">
                    Kata kunci jendela/tab distraksi (pisahkan koma)
                  </span>
                  <input
                    type="text"
                    value={settings.distractionKeywords.join(', ')}
                    onChange={(e) => {
                      const list = e.target.value
                        .split(',')
                        .map((k) => k.trim().toLowerCase())
                        .filter(Boolean);
                      onUpdateSettings({ distractionKeywords: list });
                    }}
                    placeholder="youtube, tiktok, instagram, netflix"
                    className="mt-1 w-full rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-2.5 py-1.5 font-mono-num text-[11px] text-[var(--ink)]"
                  />
                </label>
              )}
            </div>

            <div className="pt-3 border-t border-[#272723]">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Tampilkan video kamera mentah di Radar</span>
                <input
                  type="checkbox"
                  checked={settings.showRawCamera}
                  onChange={(e) => onUpdateSettings({ showRawCamera: e.target.checked })}
                  className="w-4 h-4 accent-[#D4FF00]"
                />
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* Section 3: Aktivitas Hari Ini & Diagnostik */}
      <section className="brutal-panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold tracking-tight">AKTIVITAS HARI INI</h2>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-bold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer"
            >
              Reset
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetLogs();
                  setConfirmReset(false);
                }}
                className="text-xs font-extrabold text-[var(--danger)] cursor-pointer"
              >
                Ya, Hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs text-[var(--ink-muted)] cursor-pointer"
              >
                Batal
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-[4px] bg-[#0B0B0A] border border-[#2E2E29] p-3">
            <p className="text-[var(--ink-muted)]">Kamera aktif</p>
            <p className="font-mono-num text-base font-bold mt-0.5">{formatDuration(todayLog.activeSeconds)}</p>
          </div>
          <div className="rounded-[4px] bg-[#0B0B0A] border border-[#2E2E29] p-3">
            <p className="text-[var(--ink-muted)]">Gestur dijalankan</p>
            <p className="font-mono-num text-base font-bold mt-0.5">{todayLog.gesturesTriggered} aksi</p>
          </div>
          <div className="rounded-[4px] bg-[#0B0B0A] border border-[#2E2E29] p-3">
            <p className="text-[var(--ink-muted)]">Perintah AI</p>
            <p className="font-mono-num text-base font-bold mt-0.5">{todayLog.aiCommandsRun} kali</p>
          </div>
          <div className="rounded-[4px] bg-[#0B0B0A] border border-[#2E2E29] p-3">
            <p className="text-[var(--ink-muted)]">Peek Guard</p>
            <p className="font-mono-num text-base font-bold mt-0.5">{todayLog.peekAlertsTriggered} kali</p>
          </div>
        </div>

        {todayLog.recentActions.length > 0 && (
          <ul className="divide-y divide-[#272723] max-h-36 overflow-y-auto pr-1">
            {todayLog.recentActions.slice(0, 5).map((entry) => (
              <li key={entry.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{entry.title}</p>
                  <p className="text-[var(--ink-muted)] truncate">{entry.detail}</p>
                </div>
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)] shrink-0">
                  {new Date(entry.timestamp).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}

        <details className="pt-3 border-t border-[#272723] text-xs">
          <summary className="cursor-pointer font-bold text-[var(--ink-muted)] hover:text-[var(--ink)] select-none">
            Diagnostik: Uji Ekspresi &amp; Notifikasi Dynamic Island
          </summary>

          <div className="mt-3 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'active', label: 'Aktif' },
                  { id: 'peek_alert', label: 'Ada Pengintip' },
                  { id: 'gesture', label: 'Gestur' },
                  { id: 'away', label: 'Tidur' },
                  { id: 'paused', label: 'Kacamata' },
                  { id: null, label: 'Reset' },
                ] as const
              ).map((item) => {
                const selected = item.id !== null && previewMood === item.id;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onPreviewMood(item.id)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-[4px] text-xs font-bold cursor-pointer border ${
                      selected
                        ? 'bg-[var(--accent)] text-[#0B0B0A] border-[var(--border)]'
                        : 'bg-[#0B0B0A] border-[#383732] hover:border-[var(--border)] text-[var(--ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('CHARGER TERSAMBUNG · 85%', 'good', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--accent)] bg-[#0B0B0A] text-[11px] font-bold text-[#D4FF00] cursor-pointer"
              >
                Uji Charger
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('MODE BATERAI · 78%', 'warn', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[#FFB800] bg-[#0B0B0A] text-[11px] font-bold text-[#FFB800] cursor-pointer"
              >
                Uji Cabut Cas
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('BATERAI RENDAH · 15%', 'danger', 3400)}
                className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--danger)] bg-[#0B0B0A] text-[11px] font-bold text-[#FF4D2E] cursor-pointer"
              >
                Uji Baterai Rendah
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('WI-FI · WIFI-KANTOR', 'good', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--good)] bg-[#0B0B0A] text-[11px] font-bold text-[#39FF88] cursor-pointer"
              >
                Uji Wi-Fi Konek
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('WI-FI TERPUTUS', 'danger', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--danger)] bg-[#0B0B0A] text-[11px] font-bold text-[#FF4D2E] cursor-pointer"
              >
                Uji Wi-Fi Putus
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('BLUETOOTH TERSAMBUNG · TWS', 'good', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--good)] bg-[#0B0B0A] text-[11px] font-bold text-[#39FF88] cursor-pointer"
              >
                Uji Bluetooth
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('MENDETEKSI GESTUR...', 'volt', 2600)}
                className="min-h-[30px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--accent)] bg-[#0B0B0A] text-[11px] font-bold text-[#D4FF00] cursor-pointer"
              >
                Uji Deteksi Tangan
              </button>
            </div>
          </div>
        </details>
      </section>
    </div>
  );
}
