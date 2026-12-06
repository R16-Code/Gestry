import { useEffect, useState } from 'react';
import type { WorkspaceRoutine } from '../core/types';
import type { InstalledApp } from '../platform/tauriBridge';
import { ClockIcon, LayersIcon, PlayIcon, ShieldIcon, TrashIcon } from './Icons';
import { ToggleSwitch } from './ToggleSwitch';

interface RoutinesViewProps {
  routines: WorkspaceRoutine[];
  installedApps: InstalledApp[];
  onSaveRoutines: (routines: WorkspaceRoutine[]) => void;
  onRunRoutine: (routineId: string) => void;
}

export function RoutinesView({
  routines,
  installedApps,
  onSaveRoutines,
  onRunRoutine,
}: RoutinesViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(() => routines[0]?.id ?? null);
  const [appQuery, setAppQuery] = useState('');
  const [customAppDraft, setCustomAppDraft] = useState('');

  useEffect(() => {
    if (routines.length === 0) {
      if (selectedId !== null) setSelectedId(null);
      return;
    }
    if (!selectedId || !routines.some((r) => r.id === selectedId)) {
      setSelectedId(routines[0].id);
    }
  }, [routines, selectedId]);

  const selectedRoutine = routines.find((r) => r.id === selectedId) ?? null;
  const selectedIndex = selectedRoutine ? routines.findIndex((r) => r.id === selectedRoutine.id) : -1;

  const patchRoutine = (id: string, updater: (r: WorkspaceRoutine) => WorkspaceRoutine) => {
    onSaveRoutines(routines.map((r) => (r.id === id ? updater(r) : r)));
  };

  const handleCreateRoutine = () => {
    const newId = `mode-${Date.now().toString(36)}`;
    const next: WorkspaceRoutine = {
      id: newId,
      name: `Mode ${routines.length + 1}`,
      apps: [],
      startFocusMinutes: 0,
      enablePeekGuard: false,
      pinToQuickControls: true,
    };
    onSaveRoutines([...routines, next]);
    setSelectedId(newId);
  };

  const handleDeleteRoutine = (id: string) => {
    const nextList = routines.filter((r) => r.id !== id);
    onSaveRoutines(nextList);
    if (selectedId === id) {
      setSelectedId(nextList[0]?.id ?? null);
    }
  };

  const handleMakePrimaryNotch = (id: string) => {
    const target = routines.find((r) => r.id === id);
    if (!target) return;
    onSaveRoutines([target, ...routines.filter((r) => r.id !== id)]);
  };

  const filteredApps = installedApps
    .filter((a) => !appQuery.trim() || a.name.toLowerCase().includes(appQuery.trim().toLowerCase()))
    .slice(0, 18);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Mode Aktivitas</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Buat paket aplikasi, timer fokus, dan privasi kustom yang bisa dijalankan lewat 1 klik, AI, atau gestur tangan.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateRoutine}
          className="brutal-btn-accent inline-flex items-center gap-1.5 min-h-[36px] px-4 py-1.5 rounded-[6px] text-xs font-extrabold cursor-pointer shrink-0"
        >
          <LayersIcon className="w-3.5 h-3.5" />
          <span>+ Mode Baru</span>
        </button>
      </header>

      {routines.length === 0 ? (
        <section className="brutal-panel p-8 text-center space-y-3">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] border border-[#2C2C27] bg-[#0B0B0A] text-[var(--accent)] mx-auto">
            <LayersIcon className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold">Belum Ada Mode Aktivitas</h2>
          <p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto">
            Buat mode seperti Mode Kerja, Mode Kuliah, atau Mode Desain untuk membuka banyak aplikasi sekaligus dan mengaktifkan setelan otomatis.
          </p>
          <button
            type="button"
            onClick={handleCreateRoutine}
            className="brutal-btn-accent inline-flex items-center gap-1.5 min-h-[36px] px-4 py-1.5 rounded-[6px] text-xs font-extrabold cursor-pointer"
          >
            + Buat Mode Pertama
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Left Column: Compact Master List */}
          <section aria-label="Daftar Mode Aktivitas" className="md:col-span-4 brutal-panel p-4 space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="font-mono-num text-[11px] font-bold tracking-wider text-[var(--ink-muted)]">
                DAFTAR MODE ({routines.length})
              </h2>
            </div>

            <div className="space-y-2">
              {routines.map((r, idx) => {
                const selected = r.id === selectedRoutine?.id;
                const timerMins = r.startFocusMinutes ?? 0;
                return (
                  <div
                    key={r.id}
                    className={`rounded-[8px] border p-3 transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[#1A1A15]'
                        : 'border-[#262622] bg-[#0B0B0A] hover:border-[#3A3932]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="text-sm font-bold truncate">{r.name || 'Mode Tanpa Nama'}</p>
                        <p className="font-mono-num text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                          {r.apps.length} app{timerMins > 0 ? ` · ${timerMins}m` : ''}
                          {r.enablePeekGuard ? ' · Guard' : ''}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRunRoutine(r.id)}
                        aria-label={`Jalankan ${r.name}`}
                        title="Jalankan mode"
                        className="brutal-btn-accent inline-flex items-center justify-center w-8 h-8 rounded-[6px] cursor-pointer shrink-0"
                      >
                        <PlayIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {(r.pinToQuickControls || idx === 0) && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {r.pinToQuickControls && (
                          <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#2C2C27] bg-[#131311] text-[var(--good)]">
                            Ringkasan
                          </span>
                        )}
                        {idx === 0 && (
                          <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#2C2C27] bg-[#131311] text-[var(--accent)]">
                            Utama Island
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Column: Spacious Editor */}
          {selectedRoutine && (
            <section aria-label="Editor Mode Aktivitas" className="md:col-span-8 brutal-panel p-5 space-y-5">
              {/* 1. Name */}
              <div className="space-y-1.5">
                <label htmlFor="routine-name-input" className="block font-mono-num text-[11px] font-bold text-[var(--ink-muted)]">
                  NAMA MODE
                </label>
                <input
                  id="routine-name-input"
                  type="text"
                  value={selectedRoutine.name}
                  onChange={(e) =>
                    patchRoutine(selectedRoutine.id, (r) => ({ ...r, name: e.target.value }))
                  }
                  placeholder="Misal: Mode Kerja, Mode Kuliah, Mode Desain..."
                  className="w-full rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3.5 py-2 text-sm font-bold text-[var(--ink)]"
                />
              </div>

              {/* 2. Apps & URLs */}
              <div className="pt-4 border-t border-[#22221E] space-y-3">
                <span className="block font-mono-num text-[11px] font-bold text-[var(--ink-muted)]">
                  APLIKASI &amp; URL ({selectedRoutine.apps.length})
                </span>

                {selectedRoutine.apps.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRoutine.apps.map((appItem, idx) => (
                      <button
                        key={`${appItem.target}-${idx}`}
                        type="button"
                        onClick={() =>
                          patchRoutine(selectedRoutine.id, (r) => ({
                            ...r,
                            apps: r.apps.filter((_, i) => i !== idx),
                          }))
                        }
                        title="Klik untuk hapus dari mode"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#32322C] hover:border-[var(--danger)] bg-[#0B0B0A] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <span>{appItem.name}</span>
                        <span className="text-[var(--ink-muted)] hover:text-[var(--danger)] font-bold">×</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {installedApps.length > 0
                      ? 'Belum ada aplikasi dipilih. Ketik manual atau pilih dari katalog Windows di bawah.'
                      : 'Belum ada aplikasi dipilih. Ketik nama app, path .exe, atau URL di bawah.'}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const val = customAppDraft.trim();
                    if (!val) return;
                    patchRoutine(selectedRoutine.id, (r) => ({
                      ...r,
                      apps: [...r.apps, { name: val, target: val }],
                    }));
                    setCustomAppDraft('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={customAppDraft}
                    onChange={(e) => setCustomAppDraft(e.target.value)}
                    placeholder="Ketik nama app, path .exe, atau https://..."
                    className="flex-1 min-w-0 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 text-xs text-[var(--ink)]"
                  />
                  <button
                    type="submit"
                    className="brutal-btn min-h-[34px] px-3.5 py-1.5 rounded-[6px] text-xs font-bold cursor-pointer shrink-0"
                  >
                    + Tambah
                  </button>
                </form>

                {installedApps.length > 0 && (
                  <div className="rounded-[8px] border border-[#262622] bg-[#0B0B0A] p-3 space-y-2.5">
                    <input
                      type="text"
                      value={appQuery}
                      onChange={(e) => setAppQuery(e.target.value)}
                      placeholder={`Cari dari ${installedApps.length} aplikasi Windows...`}
                      className="w-full rounded-[6px] border border-[#2E2E29] focus:border-[var(--accent)] bg-[#131311] px-3 py-1.5 text-xs text-[var(--ink)]"
                    />
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                      {filteredApps.map((app) => {
                        const already = selectedRoutine.apps.some((a) => a.target === app.target);
                        return (
                          <button
                            key={app.target}
                            type="button"
                            disabled={already}
                            onClick={() =>
                              patchRoutine(selectedRoutine.id, (r) =>
                                already ? r : { ...r, apps: [...r.apps, { name: app.name, target: app.target }] }
                              )
                            }
                            className={`px-2.5 py-1 rounded-[5px] border text-[11px] font-medium transition-colors ${
                              already
                                ? 'border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)] cursor-default'
                                : 'border-[#2A2A25] hover:border-[var(--accent)] bg-[#131311] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer'
                            }`}
                          >
                            {already ? `✓ ${app.name}` : `+ ${app.name}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Behavior Switches */}
              <div className="pt-4 border-t border-[#22221E] divide-y divide-[#22221E] text-xs">
                <div className="pb-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <ClockIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <div>
                        <p className="font-semibold text-sm">Gunakan Timer Fokus otomatis</p>
                        <p className="text-[var(--ink-muted)]">Mulai hitung mundur saat mode dijalankan</p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={(selectedRoutine.startFocusMinutes ?? 0) > 0}
                      onChange={(checked) =>
                        patchRoutine(selectedRoutine.id, (r) => ({
                          ...r,
                          startFocusMinutes: checked ? 25 : 0,
                        }))
                      }
                      ariaLabel="Gunakan Timer Fokus otomatis"
                    />
                  </div>

                  {(selectedRoutine.startFocusMinutes ?? 0) > 0 && (
                    <div className="flex items-center gap-2 pl-6">
                      <span className="text-[var(--ink-muted)]">Durasi Timer:</span>
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={selectedRoutine.startFocusMinutes ?? 25}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(180, Math.round(Number(e.target.value) || 25)));
                          patchRoutine(selectedRoutine.id, (r) => ({ ...r, startFocusMinutes: val }));
                        }}
                        aria-label="Durasi Timer Mode Aktivitas (menit)"
                        className="w-16 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-2.5 py-1 font-mono-num text-xs"
                      />
                      <span className="text-[var(--ink-muted)]">menit</span>
                    </div>
                  )}
                </div>

                <div className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldIcon className="w-4 h-4 text-[var(--warn)] shrink-0" />
                    <div>
                      <p className="font-semibold text-sm">Aktifkan Peek Guard anti-intip</p>
                      <p className="text-[var(--ink-muted)]">Otomatis aktifkan pelindung layar saat mode berjalan</p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(selectedRoutine.enablePeekGuard)}
                    onChange={(checked) =>
                      patchRoutine(selectedRoutine.id, (r) => ({
                        ...r,
                        enablePeekGuard: checked,
                      }))
                    }
                    ariaLabel="Aktifkan Peek Guard anti-intip"
                    tone="warn"
                  />
                </div>

                <div className="pt-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm">Pin ke Kontrol Cepat (Ringkasan)</p>
                      <p className="text-[var(--ink-muted)]">Tampilkan tombol jalankan cepat di halaman Ringkasan</p>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(selectedRoutine.pinToQuickControls)}
                      onChange={(checked) =>
                        patchRoutine(selectedRoutine.id, (r) => ({
                          ...r,
                          pinToQuickControls: checked,
                        }))
                      }
                      ariaLabel="Pin ke Kontrol Cepat"
                      tone="good"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--ink-muted)]">Pintasan cepat Dynamic Island:</span>
                    {selectedIndex === 0 ? (
                      <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-full border border-[var(--accent)]/40 bg-[#1B1B15] text-[var(--accent)]">
                        Aktif sebagai Utama
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMakePrimaryNotch(selectedRoutine.id)}
                        className="brutal-btn min-h-[30px] px-3 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer"
                      >
                        Jadikan Utama di Island
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#22221E] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleDeleteRoutine(selectedRoutine.id)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-[6px] border border-transparent hover:border-[var(--danger)]/40 hover:bg-[var(--danger-soft)] text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer transition-colors"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                  <span>Hapus Mode</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRunRoutine(selectedRoutine.id)}
                  className="brutal-btn-accent inline-flex items-center gap-2 min-h-[38px] px-5 py-2 rounded-[6px] text-xs font-extrabold cursor-pointer"
                >
                  <PlayIcon className="w-3.5 h-3.5" />
                  <span>Jalankan Mode Sekarang</span>
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
