import { useEffect, useRef, useState } from 'react';
import { DEFAULT_GLOBAL_SHORTCUTS } from '../core/storage';
import type {
  AccentThemeId,
  CompanionState,
  EyeStyleId,
  GlobalShortcutsConfig,
  HoverSensitivity,
  IslandEvent,
  MonitorInfo,
  UserSettings,
} from '../core/types';
import { APP_VERSION, compareSemver, type UpdateCheckResult } from '../core/updater';
import {
  getWindowsAutostart,
  isTauriRuntime,
  setWindowsAutostart,
} from '../platform/tauriBridge';
import { GestryEyes } from './GestryEyes';
import { ToggleSwitch } from './ToggleSwitch';

interface SettingsViewProps {
  settings: UserSettings;
  previewMood: CompanionState | null;
  monitors?: MonitorInfo[];
  updateInfo?: UpdateCheckResult | null;
  checkingUpdate?: boolean;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSimulatePeek: () => void;
  onPreviewMood: (mood: CompanionState | null) => void;
  onTriggerIslandEvent: (label: string, tone: IslandEvent['tone'], durationMs?: number) => void;
  onRefreshMonitors?: () => void;
  onTriggerEyeBreakNow?: () => void;
  onTriggerHydrationNow?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => boolean;
  onCheckUpdate?: () => void;
  onOpenDownloadUrl?: (url: string) => void;
  onOpenOnboarding?: () => void;
}

type SettingsTab = 'island' | 'wellness' | 'privacy' | 'system';

const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'island', label: 'Tampilan & Island' },
  { id: 'wellness', label: 'Fokus & Kesehatan' },
  { id: 'privacy', label: 'Kamera & Privasi' },
  { id: 'system', label: 'Sistem & Data' },
];

const EYE_STYLES: { id: EyeStyleId; label: string; hint: string }[] = [
  { id: 'neo', label: 'Neo Block', hint: 'Kotak tegas' },
  { id: 'pill', label: 'Soft Pill', hint: 'Kapsul lembut' },
  { id: 'visor', label: 'Cyber Visor', hint: 'Visor neon' },
];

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

const SHORTCUT_ITEMS: {
  key: keyof GlobalShortcutsConfig;
  label: string;
  desc: string;
}[] = [
  {
    key: 'toggleIsland',
    label: 'Tampilkan / Sembunyikan Island',
    desc: 'Cocok saat presentasi, nonton layar penuh, atau gaming',
  },
  {
    key: 'captureRegion',
    label: 'Capture Area ke Shelf',
    desc: 'Pilih area layar bebas dan langsung masuk Clipboard',
  },
  {
    key: 'ocrRegion',
    label: 'OCR Teks Layar',
    desc: 'Salin teks dari gambar atau aplikasi ke Clipboard secara offline',
  },
  {
    key: 'quickAi',
    label: 'Quick AI (Gaya Spotlight)',
    desc: 'Buka tab AI Dynamic Island dan langsung fokus mengetik',
  },
  {
    key: 'pinWindow',
    label: 'Pin Jendela Always-on-Top',
    desc: 'Kunci atau lepas jendela Windows aktif agar selalu di paling atas',
  },
];

function formatRecordedShortcut(e: KeyboardEvent): string | null {
  if (e.key === 'Escape') return 'ESCAPE';
  if (
    e.key === 'Control' ||
    e.key === 'Alt' ||
    e.key === 'Shift' ||
    e.key === 'Meta'
  ) {
    return null;
  }
  const mods: string[] = [];
  if (e.ctrlKey) mods.push('Ctrl');
  if (e.altKey) mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');
  if (mods.length === 0) return null;

  let mainKey = '';
  if (e.code === 'Space' || e.key === ' ') mainKey = 'Space';
  else if (e.key === 'Tab') mainKey = 'Tab';
  else if (e.key === 'Enter') mainKey = 'Enter';
  else if (e.key === '`' || e.code === 'Backquote') mainKey = '`';
  else if (e.key === '/' || e.code === 'Slash') mainKey = '/';
  else if (/^F([1-9]|1[0-2])$/i.test(e.key)) mainKey = e.key.toUpperCase();
  else if (/^Key([A-Z])$/.test(e.code)) mainKey = e.code.slice(3);
  else if (/^Digit([0-9])$/.test(e.code)) mainKey = e.code.slice(5);
  else if (/^[a-zA-Z0-9]$/.test(e.key)) mainKey = e.key.toUpperCase();

  if (!mainKey) return null;
  return [...mods, mainKey].join('+');
}

export function SettingsView({
  settings,
  previewMood,
  monitors = [],
  updateInfo = null,
  checkingUpdate = false,
  onUpdateSettings,
  onSimulatePeek,
  onPreviewMood,
  onTriggerIslandEvent,
  onRefreshMonitors,
  onTriggerEyeBreakNow,
  onTriggerHydrationNow,
  onExportBackup,
  onImportBackup,
  onCheckUpdate,
  onOpenDownloadUrl,
  onOpenOnboarding,
}: SettingsViewProps) {
  const inTauri = isTauriRuntime();
  const [activeTab, setActiveTab] = useState<SettingsTab>('island');
  const [recordingShortcut, setRecordingShortcut] =
    useState<keyof GlobalShortcutsConfig | null>(null);
  const [shortcutHint, setShortcutHint] = useState<string | null>(null);
  const [autoStartEnabled, setAutoStartEnabled] = useState(false);
  const [autoStartBusy, setAutoStartBusy] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!inTauri) return;
    getWindowsAutostart().then(setAutoStartEnabled);
  }, [inTauri]);

  useEffect(() => {
    if (!recordingShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const combo = formatRecordedShortcut(e);
      if (combo === 'ESCAPE') {
        setRecordingShortcut(null);
        setShortcutHint(null);
        return;
      }
      if (!combo) {
        setShortcutHint('Gunakan minimal 1 modifier (Alt / Ctrl / Shift) + huruf, angka, atau Space.');
        return;
      }
      onUpdateSettings({
        globalShortcuts: {
          ...settings.globalShortcuts,
          [recordingShortcut]: combo,
        },
      });
      setRecordingShortcut(null);
      setShortcutHint(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onUpdateSettings, recordingShortcut, settings.globalShortcuts]);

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
            Kelola tampilan Dynamic Island, jadwal fokus &amp; kesehatan, privasi kamera, dan data lokal.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full lg:w-auto">
          {SETTINGS_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[34px] px-3 py-1.5 rounded-[6px] border text-xs font-bold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                    : 'bg-[#0E0E0C] border-[#262622] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[#4A4940]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: Tampilan & Island */}
      {activeTab === 'island' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {/* Left Card: Gaya & Visual */}
          <section className="brutal-panel p-5 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-bold">Gaya &amp; Visual</h2>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                  Pilih karakter mata dan warna aksen utama untuk Island serta Dashboard.
                </p>
              </div>

              <div className="space-y-2.5">
                <span className="block text-xs font-semibold">Gaya Mata Dynamic Island</span>
                <div className="grid grid-cols-3 gap-2.5">
                  {EYE_STYLES.map((style) => {
                    const selected = settings.eyeStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => onUpdateSettings({ eyeStyle: style.id })}
                        className={`p-2.5 rounded-[8px] border text-left cursor-pointer transition-colors space-y-2 ${
                          selected
                            ? 'border-[var(--accent)] bg-[#171713]'
                            : 'border-[#2E2E29] bg-[#0B0B0A] hover:border-[#4A4940]'
                        }`}
                      >
                        <div className="w-full rounded-full bg-[#090908] border border-[#262622] py-2 flex items-center justify-center">
                          <GestryEyes mood="idle" eyeStyle={style.id} size="xs" calmMode={true} />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-[11px] font-bold truncate ${
                              selected ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                            }`}
                          >
                            {style.label}
                          </p>
                          <p className="text-[10px] text-[var(--ink-muted)] truncate">{style.hint}</p>
                        </div>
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

            <div className="pt-3 border-t border-[#22221E] flex items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold">Shortcut Global Cepat</p>
                <p className="text-[var(--ink-muted)] mt-0.5">
                  Atur hotkey Toggle Island, Capture Area, OCR, dan Quick AI di panel bawah
                </p>
              </div>
              <kbd className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-[5px] border border-[#32322C] bg-[#0B0B0A] text-[var(--accent)] shrink-0">
                {settings.globalShortcuts.toggleIsland || 'Nonaktif'}
              </kbd>
            </div>
          </section>

          {/* Right Card: Posisi & Perilaku Island */}
          <section className="brutal-panel p-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-bold">Posisi &amp; Perilaku Island</h2>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                  Atur lokasi pill di layar, respons hover, dan ketenangan animasi mata.
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold">Posisi Dynamic Island</span>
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
                  {monitors.length === 1 ? (
                    <div className="rounded-[6px] border border-[#262622] bg-[#0B0B0A] px-3 py-2 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono-num font-bold text-[var(--ink)]">
                          1 layar aktif · Layar {monitors[0].index + 1} ({monitors[0].width}×
                          {monitors[0].height})
                        </span>
                        <span className="font-mono-num text-[10px] font-bold text-[var(--good)]">
                          Terhubung
                        </span>
                      </div>
                      <p className="text-[10px] text-[var(--ink-muted)]">
                        Sambungkan monitor kedua jika ingin memindahkan Island ke layar lain.
                      </p>
                    </div>
                  ) : (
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
                  )}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">Sensitivitas Hover Island</span>
                  <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">Saat Auto-Peek</span>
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
            </div>

            <div className="divide-y divide-[#22221E] pt-3 border-t border-[#22221E] text-xs">
              <div className="pb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Mode Auto-Peek</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">
                    Menyusut tipis saat diam agar tidak menutup tab
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.autoHideIsland}
                  onChange={(checked) => onUpdateSettings({ autoHideIsland: checked })}
                  ariaLabel="Mode Auto-Peek Dynamic Island"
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

              <div className="pt-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Mode Auto-Senyap Fullscreen</p>
                  <p className="text-[var(--ink-muted)] mt-0.5">
                    Sembunyikan Island &amp; tunda pengingat suara saat game/video layar penuh
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.autoSilenceFullscreen}
                  onChange={(checked) => onUpdateSettings({ autoSilenceFullscreen: checked })}
                  ariaLabel="Mode Auto-Senyap saat Fullscreen"
                />
              </div>
            </div>
          </section>
          </div>

          {/* Shortcut Global Cepat (Kustom) */}
          <section className="brutal-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Shortcut Global Cepat (Gaya Spotlight)</h2>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                  Tekan dari aplikasi mana saja di Windows. Klik <strong className="text-[var(--ink)]">Ubah</strong> lalu tekan kombinasi (misalnya <span className="font-mono-num">Alt+Shift+Q</span>), atau <span className="font-mono-num">Esc</span> untuk batal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRecordingShortcut(null);
                  setShortcutHint(null);
                  onUpdateSettings({ globalShortcuts: { ...DEFAULT_GLOBAL_SHORTCUTS } });
                }}
                className="brutal-btn min-h-[30px] px-3 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer shrink-0"
              >
                Reset Default
              </button>
            </div>

            {shortcutHint && (
              <p className="text-[11px] font-medium text-[#FFB800]">{shortcutHint}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {SHORTCUT_ITEMS.map((item) => {
                const value = settings.globalShortcuts[item.key];
                const isRecording = recordingShortcut === item.key;
                return (
                  <div
                    key={item.key}
                    className={`rounded-[8px] border p-3.5 flex items-center justify-between gap-3 ${
                      isRecording
                        ? 'border-[var(--accent)] bg-[#171712]'
                        : 'border-[#262622] bg-[#0B0B0A]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{item.label}</p>
                      <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">{item.desc}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShortcutHint(null);
                          setRecordingShortcut(isRecording ? null : item.key);
                        }}
                        className={`min-h-[30px] px-2.5 py-1 rounded-[5px] border font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                          isRecording
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] animate-pulse'
                            : value
                              ? 'bg-[#131311] border-[#32322C] text-[var(--accent)] hover:border-[var(--accent)]'
                              : 'bg-[#131311] border-[#262622] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {isRecording ? 'Tekan tombol...' : value || 'Nonaktif'}
                      </button>

                      {value && !isRecording && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              globalShortcuts: {
                                ...settings.globalShortcuts,
                                [item.key]: '',
                              },
                            })
                          }
                          title="Nonaktifkan shortcut ini"
                          aria-label={`Nonaktifkan ${item.label}`}
                          className="min-h-[30px] px-2 py-1 rounded-[5px] border border-[#262622] bg-[#131311] text-[10px] font-bold text-[var(--ink-muted)] hover:text-[var(--danger)] hover:border-[var(--danger)]/50 cursor-pointer"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Fokus & Kesehatan */}
      {activeTab === 'wellness' && (
        <div className="space-y-5">
          {/* Top Full-Width Compact Card: Default Focus Timer */}
          <section className="brutal-panel p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Durasi Default Timer Fokus</h2>
                <p className="text-[var(--ink-muted)] mt-0.5">
                  Dipakai sebagai waktu awal saat menyalakan sesi Pomodoro dari Dynamic Island atau Dashboard.
                </p>
              </div>
              <span className="font-mono-num text-sm font-extrabold text-[var(--accent)]">
                {settings.focusMinutes} menit
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={settings.focusMinutes}
                onChange={(e) => onUpdateSettings({ focusMinutes: Number(e.target.value) })}
                className="flex-1 accent-[var(--accent)] cursor-pointer"
                aria-label="Durasi default Timer Fokus"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                {[15, 25, 45, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateSettings({ focusMinutes: m })}
                    className={`px-2.5 py-1 rounded-[5px] border font-mono-num text-[11px] font-bold cursor-pointer ${
                      settings.focusMinutes === m
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                        : 'bg-[#0B0B0A] border-[#2E2E29] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Bottom 2-Column Equal-Height Cards: 20-20-20 & Hydration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch text-xs">
            {/* Eye Break (20-20-20 Custom) */}
            <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-sm">Istirahat Mata (20-20-20)</h2>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Pandang objek jauh tiap {settings.eyeBreakIntervalMinutes} menit selama{' '}
                      {settings.eyeBreakDurationSeconds} detik
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.eyeBreakEnabled}
                    onChange={(checked) => onUpdateSettings({ eyeBreakEnabled: checked })}
                    ariaLabel="Aktifkan pengingat istirahat mata 20-20-20"
                    tone="good"
                  />
                </div>

                <div className="space-y-2 pt-3 border-t border-[#22221E]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink-muted)]">Interval menatap layar</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={settings.eyeBreakIntervalMinutes}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            onUpdateSettings({
                              eyeBreakIntervalMinutes: Math.max(5, Math.min(120, Math.round(v))),
                            });
                          }
                        }}
                        className="w-16 rounded-[5px] border border-[#32322C] bg-[#0B0B0A] px-2 py-1 font-mono-num text-[11px] font-bold text-[var(--accent)]"
                      />
                      <span className="text-[11px] text-[var(--ink-muted)]">mnt</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[15, 20, 30, 45, 60].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdateSettings({ eyeBreakIntervalMinutes: m })}
                        className={`px-2 py-1 rounded-[5px] border font-mono-num text-[10px] font-bold cursor-pointer ${
                          settings.eyeBreakIntervalMinutes === m
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                            : 'bg-[#0B0B0A] border-[#2E2E29] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#22221E]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink-muted)]">Durasi istirahat mata</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={10}
                        max={120}
                        value={settings.eyeBreakDurationSeconds}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            onUpdateSettings({
                              eyeBreakDurationSeconds: Math.max(10, Math.min(120, Math.round(v))),
                            });
                          }
                        }}
                        className="w-16 rounded-[5px] border border-[#32322C] bg-[#0B0B0A] px-2 py-1 font-mono-num text-[11px] font-bold text-[var(--good)]"
                      />
                      <span className="text-[11px] text-[var(--ink-muted)]">dtk</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[15, 20, 30, 60].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onUpdateSettings({ eyeBreakDurationSeconds: s })}
                        className={`px-2 py-1 rounded-[5px] border font-mono-num text-[10px] font-bold cursor-pointer ${
                          settings.eyeBreakDurationSeconds === s
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                            : 'bg-[#0B0B0A] border-[#2E2E29] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {s}d
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {onTriggerEyeBreakNow && (
                <div className="pt-3 border-t border-[#22221E] flex justify-end">
                  <button
                    type="button"
                    onClick={onTriggerEyeBreakNow}
                    className="brutal-btn min-h-[30px] px-3 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer"
                  >
                    Uji Istirahat
                  </button>
                </div>
              )}
            </section>

            {/* Hydration Reminder */}
            <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-sm">Pengingat Minum Air</h2>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Tampilkan pengingat minum setiap {settings.hydrationIntervalMinutes} menit
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.hydrationEnabled}
                    onChange={(checked) => onUpdateSettings({ hydrationEnabled: checked })}
                    ariaLabel="Aktifkan pengingat minum air"
                    tone="good"
                  />
                </div>

                <div className="space-y-2 pt-3 border-t border-[#22221E]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink-muted)]">Interval pengingat</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={15}
                        max={180}
                        value={settings.hydrationIntervalMinutes}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            onUpdateSettings({
                              hydrationIntervalMinutes: Math.max(15, Math.min(180, Math.round(v))),
                            });
                          }
                        }}
                        className="w-16 rounded-[5px] border border-[#32322C] bg-[#0B0B0A] px-2 py-1 font-mono-num text-[11px] font-bold text-[var(--accent)]"
                      />
                      <span className="text-[11px] text-[var(--ink-muted)]">mnt</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[30, 45, 60, 90, 120].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdateSettings({ hydrationIntervalMinutes: m })}
                        className={`px-2 py-1 rounded-[5px] border font-mono-num text-[10px] font-bold cursor-pointer ${
                          settings.hydrationIntervalMinutes === m
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                            : 'bg-[#0B0B0A] border-[#2E2E29] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-[8px] border border-[#22221E] bg-[#0B0B0A] p-3 text-[11px] text-[var(--ink-muted)] leading-relaxed">
                  Timer kesehatan berjalan ringan di latar belakang dan otomatis menjeda hitungan saat
                  kamera mendeteksi kamu sedang pergi dari meja. Kamu juga bisa toggle cepat lewat
                  Dynamic Island → Tab <span className="font-semibold text-[var(--ink)]">Timer → Sehat</span>.
                </div>
              </div>

              {onTriggerHydrationNow && (
                <div className="pt-3 border-t border-[#22221E] flex justify-end">
                  <button
                    type="button"
                    onClick={onTriggerHydrationNow}
                    className="brutal-btn min-h-[30px] px-3 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer"
                  >
                    Uji Minum
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: Kamera & Privasi */}
      {activeTab === 'privacy' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch text-xs">
            {/* Left Card: Perlindungan Kamera */}
            <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div>
                  <h2 className="text-sm font-bold">Perlindungan Kamera</h2>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                    Semua deteksi wajah dan gestur diproses lokal tanpa mengunggah frame kamera.
                  </p>
                </div>

                <div className="divide-y divide-[#22221E] pt-1 border-t border-[#22221E]">
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Peek Guard Anti-Intip</p>
                      <p className="text-[var(--ink-muted)] mt-0.5">
                        Tampilkan tirai pengaman saat terdeteksi 2+ wajah
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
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

                  <div className="py-3 flex items-center justify-between gap-3">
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

                  <div className="pt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Auto-Yield Kamera saat Rapat</p>
                      <p className="text-[var(--ink-muted)] mt-0.5">
                        Lepas kamera otomatis saat Zoom, Meet, Teams, OBS, atau app lain memakai webcam
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.autoYieldCameraOnMeeting}
                      onChange={(checked) => onUpdateSettings({ autoYieldCameraOnMeeting: checked })}
                      ariaLabel="Auto-Yield Kamera saat Rapat"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Right Card: Smart Focus Watchdog */}
            <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold">Smart Focus Watchdog</h2>
                    <p className="text-[var(--ink-muted)] mt-0.5">
                      Tegur di Dynamic Island saat membuka tab hiburan ketika Timer Fokus berjalan.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.focusWatchdogEnabled}
                    onChange={(checked) => onUpdateSettings({ focusWatchdogEnabled: checked })}
                    ariaLabel="Smart Focus Watchdog"
                  />
                </div>

                <label
                  className={`block pt-3 border-t border-[#22221E] transition-opacity ${
                    settings.focusWatchdogEnabled ? 'opacity-100' : 'opacity-50'
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                    Kata kunci jendela/tab distraksi (pisahkan koma)
                  </span>
                  <textarea
                    rows={3}
                    disabled={!settings.focusWatchdogEnabled}
                    value={settings.distractionKeywords.join(', ')}
                    onChange={(e) => {
                      const list = e.target.value
                        .split(',')
                        .map((k) => k.trim().toLowerCase())
                        .filter(Boolean);
                      onUpdateSettings({ distractionKeywords: list });
                    }}
                    placeholder="youtube, tiktok, instagram, netflix"
                    className="mt-2 w-full rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 font-mono-num text-[11px] text-[var(--ink)] resize-none disabled:cursor-not-allowed"
                  />
                </label>
              </div>

              <p className="text-[11px] text-[var(--ink-muted)] pt-2 border-t border-[#22221E]">
                Saat distraksi terdeteksi, Gestry hanya membaca judul jendela aktif Windows — tidak mencatat riwayat situs.
              </p>
            </section>
          </div>

          {/* Bottom Card: Diagnostik */}
          <details className="brutal-panel p-5 text-xs">
            <summary className="cursor-pointer font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] select-none">
              Diagnostik: Uji Ekspresi &amp; Notifikasi Dynamic Island
            </summary>

            <div className="mt-4 space-y-2.5 pt-3 border-t border-[#22221E]">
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
        </div>
      )}

      {/* TAB 4: Sistem & Data */}
      {activeTab === 'system' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch text-xs">
            {/* Left Card: Sistem & Audio */}
            <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div>
                  <h2 className="text-sm font-bold">Sistem &amp; Audio</h2>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                    Suara umpan balik, autostart Windows, dan panduan pengenalan.
                  </p>
                </div>

                <div className="divide-y divide-[#22221E] pt-1 border-t border-[#22221E]">
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Efek suara lembut</p>
                      <p className="text-[var(--ink-muted)] mt-0.5">
                        Bunyi halus saat gestur atau timer selesai
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.soundEnabled}
                      onChange={(checked) => onUpdateSettings({ soundEnabled: checked })}
                      ariaLabel="Efek suara lembut saat gestur atau timer"
                    />
                  </div>

                  {inTauri && (
                    <div className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">Jalankan saat Windows menyala</p>
                        <p className="text-[var(--ink-muted)] mt-0.5">
                          Buka Gestry otomatis di System Tray saat boot
                        </p>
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

                  {onOpenOnboarding && (
                    <div className="pt-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">Panduan Awal Gestry</p>
                        <p className="text-[var(--ink-muted)] mt-0.5">
                          Lihat kembali langkah izin kamera dan gestur dasar
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenOnboarding}
                        className="brutal-btn min-h-[30px] px-3 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        Buka Panduan
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Right Card: Backup & Restore (.json) */}
            <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div>
                  <h2 className="text-sm font-bold">Backup &amp; Restore Pengaturan</h2>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                    Simpan atau pulihkan Mode Aktivitas, Quick Snippets, mapping gestur, dan preferensi ke file{' '}
                    <span className="font-mono-num text-[var(--ink)]">.json</span>.
                  </p>
                </div>

                {backupNotice && (
                  <div
                    className={`rounded-[6px] border px-3 py-2 text-[11px] font-semibold ${
                      backupNotice.ok
                        ? 'border-[var(--good)]/40 bg-[#0F1A12] text-[var(--good)]'
                        : 'border-[var(--danger)]/40 bg-[#1D0E0B] text-[var(--danger)]'
                    }`}
                  >
                    {backupNotice.text}
                  </div>
                )}
              </div>

              {(onExportBackup || onImportBackup) && (
                <div className="pt-3 border-t border-[#22221E] flex flex-wrap items-center gap-2">
                  {onExportBackup && (
                    <button
                      type="button"
                      onClick={() => {
                        onExportBackup();
                        setBackupNotice({ ok: true, text: 'File backup .json berhasil dibuat.' });
                      }}
                      className="brutal-btn min-h-[34px] px-3.5 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer"
                    >
                      Export (.json)
                    </button>
                  )}
                  {onImportBackup && (
                    <>
                      <input
                        ref={backupFileInputRef}
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          const raw = await file.text();
                          const ok = onImportBackup(raw);
                          setBackupNotice(
                            ok
                              ? { ok: true, text: 'Pengaturan dan tools berhasil dipulihkan!' }
                              : { ok: false, text: 'Format file backup JSON tidak valid.' }
                          );
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => backupFileInputRef.current?.click()}
                        className="brutal-btn min-h-[34px] px-3.5 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer"
                      >
                        Import (.json)
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Bottom Full-Width Card: Versi & Pembaruan */}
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
                        ? updateInfo.latestVersion &&
                          compareSemver(updateInfo.latestVersion, APP_VERSION) < 0
                          ? `Versi terpasang v${APP_VERSION} lebih baru dari rilis publik (v${updateInfo.latestVersion})`
                          : `Sudah menggunakan versi terbaru (v${APP_VERSION})`
                        : updateInfo.errorMessage ?? 'Gagal memeriksa pembaruan'}
                  </span>
                  <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                    Dicek{' '}
                    {new Date(updateInfo.checkedAt).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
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
                            updateInfo.downloadUrl ??
                              updateInfo.releaseUrl ??
                              'https://github.com/R16-Code/Gestry/releases/latest'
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
      )}
    </div>
  );
}
