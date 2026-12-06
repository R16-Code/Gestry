import { useEffect, useState } from 'react';
import type { WorkspaceRoutine } from '../core/types';
import type { InstalledApp } from '../platform/tauriBridge';
import { ClockIcon, PlayIcon, ShieldIcon, SparkIcon, TrashIcon } from './Icons';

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#272723]">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">MODE AKTIVITAS</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Buat paket aplikasi, timer fokus, dan privasi kustom yang bisa dijalankan dalam 1 klik, perintah AI, atau gestur tangan.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateRoutine}
          className="brutal-btn-accent inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-[4px] text-xs font-extrabold cursor-pointer shrink-0"
        >
          <SparkIcon className="w-3.5 h-3.5" />
          <span>+ Buat Mode Baru</span>
        </button>
      </div>

      {routines.length === 0 ? (
        <section className="brutal-panel p-8 text-center space-y-3">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-[6px] border border-[#383732] bg-[#0B0B0A] text-[var(--accent)] mx-auto">
            <SparkIcon className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold">Belum Ada Mode Aktivitas</h2>
          <p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto">
            Kamu bisa membuat Mode seperti Mode Kerja, Mode Nugas, atau Mode Desain untuk membuka beberapa aplikasi sekaligus secara otomatis.
          </p>
          <button
            type="button"
            onClick={handleCreateRoutine}
            className="brutal-btn-accent inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-[4px] text-xs font-extrabold cursor-pointer"
          >
            + Buat Mode Pertama
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Left Column: Routine List */}
          <section aria-label="Daftar Mode Aktivitas" className="md:col-span-5 brutal-panel p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">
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
                    className={`rounded-[5px] border p-3 transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[#191914]'
                        : 'border-[#2C2C27] bg-[#0B0B0A] hover:border-[#383732]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="text-sm font-extrabold truncate">{r.name || 'Mode Tanpa Nama'}</p>
                        <p className="font-mono-num text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                          {r.apps.length} app{timerMins > 0 ? ` · Timer ${timerMins}m` : ''}
                          {r.enablePeekGuard ? ' · Peek Guard' : ''}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRunRoutine(r.id)}
                        className="inline-flex items-center gap-1 min-h-[28px] px-2.5 py-1 rounded-[4px] border border-[#D4FF00] bg-[#D4FF00] text-[#0B0B0A] text-[10px] font-extrabold cursor-pointer shrink-0"
                      >
                        <PlayIcon className="w-3 h-3" />
                        <span>Jalankan</span>
                      </button>
                    </div>

                    {(r.pinToQuickControls || idx === 0) && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {r.pinToQuickControls && (
                          <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] border border-[#383732] bg-[#141412] text-[var(--good)]">
                            Kontrol Cepat
                          </span>
                        )}
                        {idx === 0 && (
                          <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] border border-[#383732] bg-[#141412] text-[var(--accent)]">
                            Notch Utama
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Column: Detailed Routine Editor */}
          {selectedRoutine && (
            <section aria-label="Editor Mode Aktivitas" className="md:col-span-7 brutal-panel p-5 space-y-5">
              {/* 1. Name & Delete */}
              <div className="flex items-end justify-between gap-3">
                <label className="flex-1 min-w-0 block text-xs">
                  <span className="font-mono-num font-bold text-[var(--ink-muted)]">NAMA MODE</span>
                  <input
                    type="text"
                    value={selectedRoutine.name}
                    onChange={(e) =>
                      patchRoutine(selectedRoutine.id, (r) => ({ ...r, name: e.target.value }))
                    }
                    placeholder="Misal: Mode Kerja, Mode Nugas..."
                    className="mt-1.5 w-full rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 text-sm font-bold text-[var(--ink)]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleDeleteRoutine(selectedRoutine.id)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[4px] border border-[#383732] hover:border-[var(--danger)] bg-[#0B0B0A] text-xs font-bold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer shrink-0"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                  <span>Hapus Mode</span>
                </button>
              </div>

              {/* 2. Apps & URLs */}
              <div className="pt-4 border-t border-[#272723] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">
                    APLIKASI &amp; URL YANG DIBUKA ({selectedRoutine.apps.length})
                  </span>
                </div>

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
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--danger)] bg-[#0B0B0A] text-xs font-semibold cursor-pointer"
                      >
                        <span>{appItem.name}</span>
                        <span className="text-[var(--danger)] font-bold">×</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ink-muted)]">
                    Belum ada aplikasi dipilih. Tambahkan manual atau pilih dari daftar Windows di bawah.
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
                    className="flex-1 min-w-0 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 text-xs text-[var(--ink)]"
                  />
                  <button
                    type="submit"
                    className="brutal-btn min-h-[36px] px-3.5 py-1.5 rounded-[4px] bg-[var(--surface-subtle)] text-xs font-bold cursor-pointer shrink-0"
                  >
                    + Tambah
                  </button>
                </form>

                {installedApps.length > 0 && (
                  <div className="rounded-[5px] border border-[#272723] bg-[#0B0B0A] p-3 space-y-2">
                    <input
                      type="text"
                      value={appQuery}
                      onChange={(e) => setAppQuery(e.target.value)}
                      placeholder={`Cari dari ${installedApps.length} aplikasi terpasang di Windows...`}
                      className="w-full rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#141412] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                    />
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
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
                            className={`px-2 py-1 rounded-[3px] border text-[11px] font-medium cursor-pointer ${
                              already
                                ? 'border-[#39FF88]/40 bg-[#10291B] text-[#39FF88] cursor-default'
                                : 'border-[#2C2C27] hover:border-[var(--accent)] bg-[#141412] text-[var(--ink-muted)] hover:text-[var(--ink)]'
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

              {/* 3 & 4. Timer & Peek Guard Options */}
              <div className="pt-4 border-t border-[#272723] space-y-3 text-xs">
                <div className="space-y-2">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <ClockIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <div>
                        <p className="font-bold text-sm">Gunakan Timer Fokus otomatis</p>
                        <p className="text-[var(--ink-muted)]">Mulai hitung mundur saat mode ini dijalankan</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={(selectedRoutine.startFocusMinutes ?? 0) > 0}
                      onChange={(e) =>
                        patchRoutine(selectedRoutine.id, (r) => ({
                          ...r,
                          startFocusMinutes: e.target.checked ? 25 : 0,
                        }))
                      }
                      className="w-4 h-4 accent-[#D4FF00]"
                    />
                  </label>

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
                        className="w-16 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-2 py-1 font-mono-num text-xs"
                      />
                      <span className="text-[var(--ink-muted)]">menit</span>
                    </div>
                  )}
                </div>

                <label className="flex items-center justify-between gap-3 pt-3 border-t border-[#272723] cursor-pointer">
                  <div className="flex items-center gap-2">
                    <ShieldIcon className="w-4 h-4 text-[var(--warn)] shrink-0" />
                    <div>
                      <p className="font-bold text-sm">Aktifkan Peek Guard anti-intip</p>
                      <p className="text-[var(--ink-muted)]">Otomatis aktifkan pelindung layar saat mode berjalan</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedRoutine.enablePeekGuard)}
                    onChange={(e) =>
                      patchRoutine(selectedRoutine.id, (r) => ({
                        ...r,
                        enablePeekGuard: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#D4FF00]"
                  />
                </label>

                {/* 5. Pin to Quick Controls & Notch Primary */}
                <div className="pt-3 border-t border-[#272723] space-y-2.5">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <p className="font-bold text-sm">Tampilkan di Kontrol Cepat (Ringkasan)</p>
                      <p className="text-[var(--ink-muted)]">Pin tombol jalankan cepat ke halaman Ringkasan</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedRoutine.pinToQuickControls)}
                      onChange={(e) =>
                        patchRoutine(selectedRoutine.id, (r) => ({
                          ...r,
                          pinToQuickControls: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-[#D4FF00]"
                    />
                  </label>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--ink-muted)]">Pintasan cepat Dynamic Island:</span>
                    {selectedIndex === 0 ? (
                      <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-[4px] border border-[var(--accent)] bg-[#191914] text-[var(--accent)]">
                        Aktif di Dynamic Island
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMakePrimaryNotch(selectedRoutine.id)}
                        className="brutal-btn min-h-[30px] px-3 py-1 rounded-[4px] bg-[var(--surface-subtle)] text-[11px] font-bold cursor-pointer"
                      >
                        Jadikan Mode Utama Dynamic Island
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#272723] flex justify-end">
                <button
                  type="button"
                  onClick={() => onRunRoutine(selectedRoutine.id)}
                  className="brutal-btn-accent inline-flex items-center gap-2 min-h-[40px] px-5 py-2 rounded-[4px] text-xs font-extrabold cursor-pointer"
                >
                  <PlayIcon className="w-3.5 h-3.5" />
                  <span>Jalankan Mode Ini Sekarang</span>
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
