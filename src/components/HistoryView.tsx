import { useState } from 'react';
import type { DailyLog } from '../core/types';

interface HistoryViewProps {
  todayLog: DailyLog;
  onResetLogs: () => void;
}

function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${totalSec} detik`;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hours === 0) return `${mins} menit`;
  return `${hours}j ${mins}m`;
}

export function HistoryView({ todayLog, onResetLogs }: HistoryViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Riwayat Aktivitas</h1>
            <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[#2E2E29] bg-[#0B0B0A] text-[var(--accent)]">
              {todayLog.dateKey}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Ringkasan sesi kamera, gestur, perintah AI, dan catatan aktivitas lokal hari ini.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="brutal-btn min-h-[34px] px-3.5 py-1.5 rounded-[6px] text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer shrink-0"
          >
            Reset Log
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onResetLogs();
                setConfirmReset(false);
              }}
              className="min-h-[34px] px-3.5 py-1.5 rounded-[6px] border border-[var(--danger)] bg-[#23100C] text-xs font-bold text-[var(--danger)] cursor-pointer"
            >
              Ya, Hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="brutal-btn min-h-[34px] px-3 py-1.5 rounded-[6px] text-xs text-[var(--ink-muted)] cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Kamera aktif</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[var(--ink)]">
            {formatDuration(todayLog.activeSeconds)}
          </p>
        </div>
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Gestur dijalankan</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[var(--accent)]">
            {todayLog.gesturesTriggered} aksi
          </p>
        </div>
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Perintah AI</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[var(--good)]">
            {todayLog.aiCommandsRun} kali
          </p>
        </div>
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Peek Guard</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[#FFB800]">
            {todayLog.peekAlertsTriggered} kali
          </p>
        </div>
      </section>

      <section className="brutal-panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Aktivitas Hari Ini</h2>
          <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-[4px] border border-[#262622] bg-[#0B0B0A] text-[var(--ink-muted)]">
            {todayLog.recentActions.length} catatan
          </span>
        </div>

        {todayLog.recentActions.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-[#2A2A24] bg-[#0B0B0A] px-4 py-8 text-center">
            <p className="text-xs font-semibold text-[var(--ink)]">Belum ada aktivitas tercatat hari ini</p>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              Gestur tangan, Quick Capture, Peek Guard, dan perintah AI akan muncul di sini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#22221E] max-h-[460px] overflow-y-auto pr-1">
            {todayLog.recentActions.slice(0, 20).map((entry) => (
              <li key={entry.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--ink)] truncate">{entry.title}</p>
                  <p className="text-[var(--ink-muted)] truncate mt-0.5">{entry.detail}</p>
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
      </section>
    </div>
  );
}
