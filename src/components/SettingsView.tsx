import { useEffect, useState } from 'react';
import type {
  AccentThemeId,
  CompanionState,
  DailyLog,
  HoverSensitivity,
  IslandEvent,
  MonitorInfo,
  UserSettings,
} from '../core/types';
import { APP_VERSION, type UpdateCheckResult } from '../core/updater';
import {
  getWindowsAutostart,
  isTauriRuntime,
  setWindowsAutostart,
} from '../platform/tauriBridge';
import { ToggleSwitch } from './ToggleSwitch';

interface SettingsViewProps {
  settings: UserSettings;
  todayLog: DailyLog;
  previewMood: CompanionState | null;
  monitors?: MonitorInfo[];
  updateInfo?: UpdateCheckResult | null;
  checkingUpdate?: boolean;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetLogs: () => void;
  onSimulatePeek: () => void;
  onPreviewMood: (mood: CompanionState | null) => void;
  onTriggerIslandEvent: (label: string, tone: IslandEvent['tone'], durationMs?: number) => void;
  onRefreshMonitors?: () => void;
  onCheckUpdate?: () => void;
  onOpenDownloadUrl?: (url: string) => void;
  onOpenOnboarding?: () => void;
}

const ACCENT_THEMES: { id: AccentThemeId; label: string; color: string }[] = [
  { id: 'lime', label: 'Acid Lime', color: '#D4FF00' },
  { id: 'cyan', label: 'Electric Cyan', color: '#00E5FF' },
  { id: 'amber', label: 'Solar Amber', color: '#FFB800' },
  { id: 'rose', label: 'Neon Coral', color: '#FF4D79' },
  { id: 'white', label: 'Pure Mono', color: '#F5F2EB' },
];

const HOVER_SENSITIVITIES: { id: HoverSensitivity; label: string }[] = [
  { id: 'fast', label: 'Cepat' },
  { id: 'normal', label: 'Normal' },
  { id: 'relaxed', label: 'Santai' },
];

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
  monitors = [],
  updateInfo = null,
  checkingUpdate = false,
  onUpdateSettings,
  onResetLogs,
  onSimulatePeek,
  onPreviewMood,
  onTriggerIslandEvent,
  onRefreshMonitors,
  onCheckUpdate,
  onOpenDownloadUrl,
  onOpenOnboarding,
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Pengaturan</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Atur perilaku Dynamic Island, privasi kamera lokal, dan ringkasan sesi harianmu.
          </p>
        </div>
        {onOpenOnboarding && (
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="brutal-btn min-h-[34px] px-3.5 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer shrink-0"
          >
            Buka Panduan Awal
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {/* Section 1: Dynamic Island & Umum */}
        <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="text-sm font-bold">Dynamic Island &amp; Umum</h2>

            <label className="block text-xs">
              <div className="flex justify-between mb-2">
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
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </label>

            <div className="divide-y divide-[#22221E] pt-1 border-t border-[#22221E] text-xs">
              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Efek suara lembut</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">Bunyi halus saat gestur atau timer selesai</p>
                </div>
                <ToggleSwitch
                  checked={settings.soundEnabled}
                  onChange={(checked) => onUpdateSettings({ soundEnabled: checked })}
                  ariaLabel="Efek suara lembut saat gestur atau timer"
                />
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Mode mata kalem</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">Kurangi lirikan spontan di Dynamic Island</p>
                </div>
                <ToggleSwitch
                  checked={settings.calmEyesMode}
                  onChange={(checked) => onUpdateSettings({ calmEyesMode: checked })}
                  ariaLabel="Mode mata kalem"
                />
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Mode Auto-Peek</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">Menyusut tipis saat diam agar tidak menutup tab</p>
                </div>
                <ToggleSwitch
                  checked={settings.autoHideIsland}
                  onChange={(checked) => onUpdateSettings({ autoHideIsland: checked })}
                  ariaLabel="Mode Auto-Peek Dynamic Island"
                />
              </div>

              {inTauri && (
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Sembunyikan saat Fullscreen</p>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Otomatis sembunyi saat menonton film, presentasi, atau bermain game
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.hideOnFullscreen}
                    onChange={(checked) => onUpdateSettings({ hideOnFullscreen: checked })}
                    ariaLabel="Sembunyikan Dynamic Island saat layar penuh"
                  />
                </div>
              )}

              {inTauri && (
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Jalankan saat Windows menyala</p>
                    <p className="text-[var(--ink-muted)] mt-0.5">Buka Gestry otomatis di System Tray saat boot</p>
                  </div>
                  <ToggleSwitch
                    checked={autoStartEnabled}
                    disabled={autoStartBusy}
                    onChange={handleToggleAutoStart}
                    ariaLabel="Jalankan otomatis saat Windows menyala"
                    tone="good"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#22221E] space-y-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold">Posisi Dynamic Island</span>
                <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">Alt+G sembunyikan</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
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
                      className={`min-h-[32px] px-2 py-1 rounded-[6px] border text-[11px] font-bold cursor-pointer transition-colors ${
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

            {inTauri && monitors.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">Monitor Dynamic Island</span>
                  {onRefreshMonitors && (
                    <button
                      type="button"
                      onClick={onRefreshMonitors}
                      className="font-mono-num text-[10px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Segarkan
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ islandMonitorIndex: null })}
                    className={`min-h-[30px] px-2.5 py-1 rounded-[6px] border text-[11px] font-bold cursor-pointer transition-colors ${
                      settings.islandMonitorIndex === null
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                        : 'bg-[#0B0B0A] border-[#2E2E29] hover:border-[#4A4940] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Utama (Otomatis)
                  </button>
                  {monitors.map((m) => {
                    const selected = settings.islandMonitorIndex === m.index;
                    return (
                      <button
                        key={m.index}
                        type="button"
                        onClick={() => onUpdateSettings({ islandMonitorIndex: m.index })}
                        className={`min-h-[30px] px-2.5 py-1 rounded-[6px] border font-mono-num text-[10px] font-bold cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                            : 'bg-[#0B0B0A] border-[#2E2E29] hover:border-[#4A4940] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        Layar {m.index + 1} · {m.width}×{m.height}
                        {m.isPrimary ? ' ★' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold">Sensitivitas Hover Island</span>
                <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                  Saat mode Auto-Peek
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {HOVER_SENSITIVITIES.map((item) => {
                  const selected = settings.hoverSensitivity === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdateSettings({ hoverSensitivity: item.id })}
                      className={`min-h-[30px] px-2 py-1 rounded-[6px] border text-[11px] font-bold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                          : 'bg-[#0B0B0A] border-[#2E2E29] hover:border-[#4A4940] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold">Tema Aksen Warna</span>
              <div className="flex flex-wrap gap-1.5">
                {ACCENT_THEMES.map((theme) => {
                  const selected = settings.accentTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onUpdateSettings({ accentTheme: theme.id })}
                      className={`inline-flex items-center gap-1.5 min-h-[30px] px-2.5 py-1 rounded-[6px] border text-[11px] font-bold cursor-pointer transition-colors ${
                        selected
                          ? 'border-[var(--accent)] bg-[#1A1A16] text-[var(--ink)]'
                          : 'border-[#2E2E29] bg-[#0B0B0A] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[#4A4940]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full border border-black/40 shrink-0"
                        style={{ backgroundColor: theme.color }}
                      />
                      <span>{theme.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Privasi & Kamera */}
        <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="text-sm font-bold">Privasi &amp; Kamera</h2>

            <div className="divide-y divide-[#22221E] text-xs">
              <div className="pb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Peek Guard Anti-Intip</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">
                    Tampilkan tirai pengaman saat terdeteksi 2+ wajah
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={onSimulatePeek}
                    className="brutal-btn min-h-[28px] px-2.5 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer"
                  >
                    Uji Tirai
                  </button>
                  <ToggleSwitch
                    checked={settings.peekGuardEnabled}
                    onChange={(checked) => onUpdateSettings({ peekGuardEnabled: checked })}
                    ariaLabel="Aktifkan Peek Guard Anti-Intip"
                    tone="warn"
                  />
                </div>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Jeda media saat pergi</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">
                    Jeda pemutar media otomatis saat meninggalkan meja
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.autoPauseOnAway}
                  onChange={(checked) => onUpdateSettings({ autoPauseOnAway: checked })}
                  ariaLabel="Jeda media otomatis saat pergi dari meja"
                />
              </div>

              <div className="py-3 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Smart Focus Watchdog</p>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Tegur di Dynamic Island saat buka hiburan selama Timer Fokus
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.focusWatchdogEnabled}
                    onChange={(checked) => onUpdateSettings({ focusWatchdogEnabled: checked })}
                    ariaLabel="Smart Focus Watchdog"
                  />
                </div>

                {settings.focusWatchdogEnabled && (
                  <label className="block pt-1">
                    <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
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
                      className="mt-1.5 w-full rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 font-mono-num text-[11px] text-[var(--ink)]"
                    />
                  </label>
                )}
              </div>

              <div className="pt-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Tampilkan video di Radar</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">
                    Perlihatkan preview kamera mentah di panel Ringkasan
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.showRawCamera}
                  onChange={(checked) => onUpdateSettings({ showRawCamera: checked })}
                  ariaLabel="Tampilkan video kamera mentah di Radar"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Section 3: Aktivitas Hari Ini & Diagnostik */}
      <section className="brutal-panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Aktivitas Hari Ini</h2>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer"
            >
              Reset Log
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetLogs();
                  setConfirmReset(false);
                }}
                className="text-xs font-bold text-[var(--danger)] cursor-pointer"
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-[8px] bg-[#0B0B0A] border border-[#262622] p-3.5">
            <p className="text-[var(--ink-muted)]">Kamera aktif</p>
            <p className="font-mono-num text-lg font-bold mt-1">{formatDuration(todayLog.activeSeconds)}</p>
          </div>
          <div className="rounded-[8px] bg-[#0B0B0A] border border-[#262622] p-3.5">
            <p className="text-[var(--ink-muted)]">Gestur dijalankan</p>
            <p className="font-mono-num text-lg font-bold mt-1">{todayLog.gesturesTriggered} aksi</p>
          </div>
          <div className="rounded-[8px] bg-[#0B0B0A] border border-[#262622] p-3.5">
            <p className="text-[var(--ink-muted)]">Perintah AI</p>
            <p className="font-mono-num text-lg font-bold mt-1">{todayLog.aiCommandsRun} kali</p>
          </div>
          <div className="rounded-[8px] bg-[#0B0B0A] border border-[#262622] p-3.5">
            <p className="text-[var(--ink-muted)]">Peek Guard</p>
            <p className="font-mono-num text-lg font-bold mt-1">{todayLog.peekAlertsTriggered} kali</p>
          </div>
        </div>

        {todayLog.recentActions.length > 0 && (
          <ul className="divide-y divide-[#22221E] max-h-36 overflow-y-auto pr-1">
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

        <details className="pt-3 border-t border-[#22221E] text-xs">
          <summary className="cursor-pointer font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] select-none">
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
                    className={`min-h-[30px] px-2.5 py-1 rounded-[6px] text-xs font-bold cursor-pointer border transition-colors ${
                      selected
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                        : 'bg-[#0B0B0A] border-[#2E2E29] hover:border-[#4A4940] text-[var(--ink)]'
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
                className="min-h-[30px] px-2.5 py-1 rounded-[6px] border border-[#2E2E29] hover:border-[var(--accent)] bg-[#0B0B0A] text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
              >
                Uji Charger
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('MODE BATERAI · 78%', 'warn', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[6px] border border-[#2E2E29] hover:border-[#FFB800] bg-[#0B0B0A] text-[11px] font-semibold text-[#FFB800] cursor-pointer"
              >
                Uji Cabut Cas
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('BATERAI RENDAH · 15%', 'danger', 3400)}
                className="min-h-[30px] px-2.5 py-1 rounded-[6px] border border-[#2E2E29] hover:border-[var(--danger)] bg-[#0B0B0A] text-[11px] font-semibold text-[#FF4D2E] cursor-pointer"
              >
                Uji Baterai Rendah
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('WI-FI · WIFI-KANTOR', 'good', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[6px] border border-[#2E2E29] hover:border-[var(--good)] bg-[#0B0B0A] text-[11px] font-semibold text-[#39FF88] cursor-pointer"
              >
                Uji Wi-Fi Konek
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('WI-FI TERPUTUS', 'danger', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[6px] border border-[#2E2E29] hover:border-[var(--danger)] bg-[#0B0B0A] text-[11px] font-semibold text-[#FF4D2E] cursor-pointer"
              >
                Uji Wi-Fi Putus
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('BLUETOOTH TERSAMBUNG · TWS', 'good', 3200)}
                className="min-h-[30px] px-2.5 py-1 rounded-[6px] border border-[#2E2E29] hover:border-[var(--good)] bg-[#0B0B0A] text-[11px] font-semibold text-[#39FF88] cursor-pointer"
              >
                Uji Bluetooth
              </button>
              <button
                type="button"
                onClick={() => onTriggerIslandEvent('MENDETEKSI GESTUR...', 'volt', 2600)}
                className="min-h-[30px] px-2.5 py-1 rounded-[6px] border border-[#2E2E29] hover:border-[var(--accent)] bg-[#0B0B0A] text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
              >
                Uji Deteksi Tangan
              </button>
            </div>
          </div>
        </details>
      </section>

      {/* Section 4: Versi & Pembaruan (GitHub Releases) */}
      <section className="brutal-panel p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold">Versi &amp; Pembaruan</h2>
              <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[#2E2E29] bg-[#0B0B0A] text-[var(--accent)]">
                v{APP_VERSION}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Cek rilis minor dan major terbaru langsung dari GitHub Releases Gestry.
            </p>
          </div>

          {onCheckUpdate && (
            <button
              type="button"
              disabled={checkingUpdate}
              onClick={onCheckUpdate}
              className="brutal-btn min-h-[34px] px-3.5 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
            >
              {checkingUpdate ? 'Memeriksa...' : 'Cek Pembaruan'}
            </button>
          )}
        </div>

        {updateInfo && (
          <div
            className={`rounded-[8px] border p-3.5 text-xs space-y-2 ${
              updateInfo.status === 'update_available'
                ? 'border-[var(--accent)] bg-[#141410]'
                : updateInfo.status === 'error'
                  ? 'border-[#2E2E29] bg-[#0B0B0A]'
                  : 'border-[var(--good)]/40 bg-[var(--good-soft)]/40'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`font-semibold ${
                  updateInfo.status === 'update_available'
                    ? 'text-[var(--accent)]'
                    : updateInfo.status === 'up_to_date'
                      ? 'text-[var(--good)]'
                      : 'text-[var(--ink-muted)]'
                }`}
              >
                {updateInfo.status === 'update_available'
                  ? `Pembaruan tersedia: v${updateInfo.latestVersion} (${updateInfo.releaseName})`
                  : updateInfo.status === 'up_to_date'
                    ? `Sudah menggunakan versi terbaru (v${updateInfo.latestVersion ?? APP_VERSION})`
                    : updateInfo.errorMessage ?? 'Gagal memeriksa pembaruan'}
              </span>
              <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                Dicek {new Date(updateInfo.checkedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {updateInfo.status === 'update_available' && (
              <div className="space-y-2.5 pt-1">
                {updateInfo.releaseNotes && (
                  <p className="text-[11px] text-[var(--ink-muted)] whitespace-pre-line line-clamp-3">
                    {updateInfo.releaseNotes}
                  </p>
                )}
                {onOpenDownloadUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenDownloadUrl(
                        updateInfo.downloadUrl ?? updateInfo.releaseUrl ?? 'https://github.com/R16-Code/Gestry/releases/latest'
                      )
                    }
                    className="brutal-btn-accent min-h-[32px] px-3.5 py-1 rounded-[6px] text-xs font-extrabold cursor-pointer"
                  >
                    Unduh Installer v{updateInfo.latestVersion}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
