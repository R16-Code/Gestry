import { useState } from 'react';
import type { IslandEvent, ToolsWorkspaceState } from '../core/types';
import { ClipboardIcon, NoteIcon, PipetteIcon, SunIcon, TrashIcon } from './Icons';
import { ToggleSwitch } from './ToggleSwitch';

interface ToolsViewProps {
  toolsState: ToolsWorkspaceState;
  keepAwakeEnabled: boolean;
  livePickingColor: string | null;
  onUpdateToolsState: (next: ToolsWorkspaceState) => void;
  onToggleKeepAwake: () => void;
  onPickScreenColor: () => Promise<string | null>;
  onNotifyIsland: (label: string, tone?: IslandEvent['tone']) => void;
}

function hexToRgbString(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 'rgb(0, 0, 0)';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

export function ToolsView({
  toolsState,
  keepAwakeEnabled,
  livePickingColor,
  onUpdateToolsState,
  onToggleKeepAwake,
  onPickScreenColor,
  onNotifyIsland,
}: ToolsViewProps) {
  const [checkDraft, setCheckDraft] = useState('');
  const [snipLabel, setSnipLabel] = useState('');
  const [snipContent, setSnipContent] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeColor, setActiveColor] = useState<string>(toolsState.recentColors[0] ?? '#D4FF00');

  const displayColor = livePickingColor ?? activeColor;

  const flashCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1300);
  };

  const handleStartPickColor = async () => {
    const picked = await onPickScreenColor();
    if (picked) {
      setActiveColor(picked);
      setCopiedId('color-hex');
      window.setTimeout(() => setCopiedId((cur) => (cur === 'color-hex' ? null : cur)), 1300);
    }
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = checkDraft.trim();
    if (!txt) return;
    onUpdateToolsState({
      ...toolsState,
      checklist: [
        ...toolsState.checklist,
        { id: `chk-${Date.now().toString(36)}`, text: txt, done: false },
      ].slice(0, 20),
    });
    setCheckDraft('');
  };

  const handleAddSnippet = (e: React.FormEvent) => {
    e.preventDefault();
    const label = snipLabel.trim();
    const content = snipContent.trim();
    if (!content) return;
    onUpdateToolsState({
      ...toolsState,
      snippets: [
        {
          id: `snp-${Date.now().toString(36)}`,
          label: label || content.slice(0, 24),
          content,
        },
        ...toolsState.snippets,
      ].slice(0, 20),
    });
    setSnipLabel('');
    setSnipContent('');
  };

  return (
    <div className="space-y-6">
      <header className="pb-4 border-b border-[#22221E]">
        <h1 className="text-xl font-bold tracking-tight">Tools Harian</h1>
        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
          Utilitas cepat yang tersimpan otomatis dan terhubung langsung ke Dynamic Island.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* 1. Catatan Kilat & Quick Checklist */}
        <section className="brutal-panel p-5 flex flex-col gap-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[6px] bg-[#1B1B18] border border-[#2C2C27] flex items-center justify-center text-[var(--accent)] shrink-0">
                <NoteIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold tracking-tight">Catatan Kilat &amp; Checklist</h2>
                <p className="text-xs text-[var(--ink-muted)]">Auto-save untuk catatan singkat harian</p>
              </div>
            </div>
            {toolsState.checklist.some((c) => c.done) && (
              <button
                type="button"
                onClick={() =>
                  onUpdateToolsState({
                    ...toolsState,
                    checklist: toolsState.checklist.filter((c) => !c.done),
                  })
                }
                className="text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer"
              >
                Hapus Selesai
              </button>
            )}
          </div>

          <textarea
            rows={4}
            value={toolsState.scratchpad}
            onChange={(e) => onUpdateToolsState({ ...toolsState, scratchpad: e.target.value })}
            placeholder="Tulis catatan sementara di sini..."
            className="w-full rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] p-3 text-xs text-[var(--ink)] placeholder:text-[#6D695F] resize-y"
          />

          <form onSubmit={handleAddChecklist} className="flex gap-2">
            <input
              type="text"
              value={checkDraft}
              onChange={(e) => setCheckDraft(e.target.value)}
              placeholder="Tambah item checklist..."
              className="flex-1 min-w-0 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[#6D695F]"
            />
            <button
              type="submit"
              className="brutal-btn-accent min-h-[34px] px-3.5 rounded-[6px] text-xs font-extrabold cursor-pointer shrink-0"
            >
              + Item
            </button>
          </form>

          {toolsState.checklist.length > 0 && (
            <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {toolsState.checklist.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[6px] border border-[#262622] bg-[#0B0B0A] text-xs"
                >
                  <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        onUpdateToolsState({
                          ...toolsState,
                          checklist: toolsState.checklist.map((c) =>
                            c.id === item.id ? { ...c, done: !c.done } : c
                          ),
                        })
                      }
                      className="w-3.5 h-3.5 accent-[#D4FF00] shrink-0"
                    />
                    <span className={`truncate ${item.done ? 'line-through text-[#6D695F]' : ''}`}>
                      {item.text}
                    </span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Hapus ${item.text}`}
                    onClick={() =>
                      onUpdateToolsState({
                        ...toolsState,
                        checklist: toolsState.checklist.filter((c) => c.id !== item.id),
                      })
                    }
                    className="text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer p-1 shrink-0"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 2. Quick Snippets */}
        <section className="brutal-panel p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#1B1B18] border border-[#2C2C27] flex items-center justify-center text-[var(--good)] shrink-0">
              <ClipboardIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">Quick Snippets</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Simpan teks yang sering disalin untuk akses 1 klik
              </p>
            </div>
          </div>

          <form onSubmit={handleAddSnippet} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={snipLabel}
              onChange={(e) => setSnipLabel(e.target.value)}
              placeholder="Label (misal: Email)"
              className="sm:w-32 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[#6D695F]"
            />
            <input
              type="text"
              value={snipContent}
              onChange={(e) => setSnipContent(e.target.value)}
              placeholder="Isi teks yang ingin disalin..."
              className="flex-1 min-w-0 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[#6D695F]"
            />
            <button
              type="submit"
              className="brutal-btn-accent min-h-[34px] px-3.5 rounded-[6px] text-xs font-extrabold cursor-pointer shrink-0"
            >
              + Pin
            </button>
          </form>

          {toolsState.snippets.length > 0 ? (
            <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {toolsState.snippets.map((snp) => {
                const copied = copiedId === snp.id;
                return (
                  <li
                    key={snp.id}
                    className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-[6px] border border-[#262622] bg-[#0B0B0A] text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[var(--accent)] truncate">{snp.label}</p>
                      <p className="font-mono-num text-[11px] text-[var(--ink-muted)] truncate">
                        {snp.content}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          flashCopy(snp.id, snp.content);
                          onNotifyIsland(`SNIPPET DISALIN · ${snp.label.toUpperCase()}`, 'good');
                        }}
                        className="brutal-btn min-h-[28px] px-2.5 rounded-[5px] text-[11px] font-semibold cursor-pointer"
                      >
                        {copied ? '✓ Tersalin' : 'Salin'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus snippet ${snp.label}`}
                        onClick={() =>
                          onUpdateToolsState({
                            ...toolsState,
                            snippets: toolsState.snippets.filter((s) => s.id !== snp.id),
                          })
                        }
                        className="text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer p-1"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex-1 flex items-center justify-center rounded-[8px] border border-dashed border-[#2A2A25] bg-[#0B0B0A]/60 p-6 text-center">
              <p className="text-xs text-[var(--ink-muted)]">
                Belum ada snippet tersemat. Tambahkan di atas untuk akses cepat dari tab Tools di Dynamic Island.
              </p>
            </div>
          )}
        </section>

        {/* 3. Native Win32 Screen Color Picker */}
        <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[6px] bg-[#1B1B18] border border-[#2C2C27] flex items-center justify-center text-[var(--accent)] shrink-0">
                <PipetteIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold tracking-tight">Screen Color Picker</h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Klik Kiri di mana saja pada layar untuk salin HEX (Esc batal)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleStartPickColor}
              disabled={Boolean(livePickingColor)}
              className="brutal-btn-accent min-h-[34px] px-3.5 rounded-[6px] disabled:opacity-60 text-xs font-extrabold cursor-pointer shrink-0"
            >
              {livePickingColor ? 'Picking...' : 'Ambil Warna'}
            </button>
          </div>

          <div className="flex items-center gap-3.5 p-3 rounded-[8px] border border-[#262622] bg-[#0B0B0A]">
            <div
              className="w-12 h-12 rounded-[6px] border border-[#F2EFE9]/50 shrink-0"
              style={{ backgroundColor: displayColor }}
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-sm font-bold">{displayColor}</span>
                {livePickingColor ? (
                  <span className="font-mono-num text-[10px] font-bold text-[#D4FF00]">
                    LIVE PREVIEW · KLIK KIRI
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => flashCopy('color-hex', displayColor)}
                    className="px-2 py-0.5 rounded-[5px] border border-[#32322C] hover:border-[var(--accent)] text-[10px] font-semibold cursor-pointer"
                  >
                    {copiedId === 'color-hex' ? '✓ HEX' : 'Copy HEX'}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  {hexToRgbString(displayColor)}
                </span>
                {!livePickingColor && (
                  <button
                    type="button"
                    onClick={() => flashCopy('color-rgb', hexToRgbString(displayColor))}
                    className="px-2 py-0.5 rounded-[5px] border border-[#32322C] hover:border-[var(--accent)] text-[10px] font-semibold cursor-pointer"
                  >
                    {copiedId === 'color-rgb' ? '✓ RGB' : 'Copy RGB'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {toolsState.recentColors.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-num text-[10px] text-[var(--ink-muted)] mr-1">Riwayat:</span>
              {toolsState.recentColors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    setActiveColor(hex);
                    flashCopy('color-hex', hex);
                  }}
                  title={`Klik untuk salin ${hex}`}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[5px] border border-[#2E2E29] hover:border-[var(--accent)] bg-[#0B0B0A] font-mono-num text-[10px] font-bold cursor-pointer"
                >
                  <span
                    className="w-3 h-3 rounded-[2px] border border-[#F2EFE9]/40"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{hex}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 4. Keep Awake (Cegah Layar Tidur) */}
        <section className="brutal-panel p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[6px] bg-[#1B1B18] border border-[#2C2C27] flex items-center justify-center text-[var(--warn)] shrink-0">
                <SunIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold tracking-tight">Keep Awake</h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Cegah layar dan Windows masuk mode sleep sementara
                </p>
              </div>
            </div>
            <span
              className={`font-mono-num text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                keepAwakeEnabled
                  ? 'border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)]'
                  : 'border-[#2E2E29] bg-[#0B0B0A] text-[var(--ink-muted)]'
              }`}
            >
              {keepAwakeEnabled ? 'AKTIF' : 'MATI'}
            </span>
          </div>

          <div className="rounded-[8px] border border-[#262622] bg-[#0B0B0A] p-3.5 flex items-center justify-between gap-3">
            <div className="text-xs min-w-0">
              <p className="font-semibold">
                {keepAwakeEnabled ? 'Layar & Sleep Ditahan Aktif' : 'Mengikuti Jadwal Sleep Windows'}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                {keepAwakeEnabled
                  ? 'Cocok saat presentasi, unduh file besar, atau render.'
                  : 'Aktifkan tanpa mengubah pengaturan Windows permanen.'}
              </p>
            </div>
            <ToggleSwitch
              checked={keepAwakeEnabled}
              onChange={() => onToggleKeepAwake()}
              ariaLabel="Toggle Keep Awake"
              tone="good"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
