import { useEffect, useMemo, useState } from 'react';
import type { ActionLogEntry, DailyLog } from '../core/types';

interface HistoryViewProps {
  todayLog: DailyLog;
  recentLogs: DailyLog[];
  onResetLogs: () => void;
}

type LogCategory = 'all' | 'gesture' | 'ai' | 'focus' | 'system';

const CATEGORY_TABS: { id: LogCategory; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'gesture', label: 'Gestur' },
  { id: 'ai', label: 'AI' },
  { id: 'focus', label: 'Fokus' },
  { id: 'system', label: 'Sistem' },
];

function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${totalSec} detik`;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hours === 0) return `${mins} menit`;
  return `${hours}j ${mins}m`;
}

function getYesterdayKey(): string {
  const now = new Date();
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
}

function formatDayPill(dateKey: string, todayKey: string, yesterdayKey: string): string {
  if (dateKey === todayKey) return 'Hari ini';
  if (dateKey === yesterdayKey) return 'Kemarin';
  const parts = dateKey.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return dateKey;
}

function classifyAction(entry: ActionLogEntry): Exclude<LogCategory, 'all'> {
  const text = `${entry.title} ${entry.detail}`.toLowerCase();
  if (
    text.includes('gestur') ||
    text.includes('swipe') ||
    text.includes('jari') ||
    text.includes('telapak')
  ) {
    return 'gesture';
  }
  if (text.includes('perintah ai') || text.includes('tanya ai') || /\bai\b/.test(text)) {
    return 'ai';
  }
  if (
    text.includes('fokus') ||
    text.includes('pengingat') ||
    text.includes('istirahat') ||
    text.includes('minum')
  ) {
    return 'focus';
  }
  return 'system';
}

export function HistoryView({ todayLog, recentLogs, onResetLogs }: HistoryViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState(todayLog.dateKey);
  const [category, setCategory] = useState<LogCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const availableLogs = useMemo(() => {
    const byDate = new Map<string, DailyLog>();
    for (const log of recentLogs) {
      byDate.set(log.dateKey, log);
    }
    byDate.set(todayLog.dateKey, todayLog);
    return Array.from(byDate.values())
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, 14);
  }, [recentLogs, todayLog]);

  useEffect(() => {
    if (!availableLogs.some((l) => l.dateKey === selectedDateKey)) {
      setSelectedDateKey(todayLog.dateKey);
    }
  }, [availableLogs, selectedDateKey, todayLog.dateKey]);

  const selectedLog =
    availableLogs.find((l) => l.dateKey === selectedDateKey) ?? todayLog;
  const yesterdayKey = getYesterdayKey();

  const filteredActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return selectedLog.recentActions.filter((entry) => {
      if (category !== 'all' && classifyAction(entry) !== category) {
        return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery, selectedLog.recentActions]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Riwayat Aktivitas</h1>
            <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[#2E2E29] bg-[#0B0B0A] text-[var(--accent)]">
              {selectedLog.dateKey}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Ringkasan sesi kamera, gestur, perintah AI, dan catatan aktivitas lokal hingga 14 hari.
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
                setSelectedDateKey(todayLog.dateKey);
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

      {availableLogs.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {availableLogs.map((log) => {
            const active = log.dateKey === selectedLog.dateKey;
            return (
              <button
                key={log.dateKey}
                type="button"
                onClick={() => setSelectedDateKey(log.dateKey)}
                className={`min-h-[28px] px-2.5 py-1 rounded-[5px] border font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                    : 'bg-[#0E0E0C] border-[#262622] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[#4A4940]'
                }`}
              >
                {formatDayPill(log.dateKey, todayLog.dateKey, yesterdayKey)}
              </button>
            );
          })}
        </div>
      )}

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Kamera aktif</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[var(--ink)]">
            {formatDuration(selectedLog.activeSeconds)}
          </p>
        </div>
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Gestur dijalankan</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[var(--accent)]">
            {selectedLog.gesturesTriggered} aksi
          </p>
        </div>
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Perintah AI</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[var(--good)]">
            {selectedLog.aiCommandsRun} kali
          </p>
        </div>
        <div className="brutal-panel p-4">
          <p className="text-[var(--ink-muted)]">Sesi Fokus / Peek</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[#FFB800]">
            {selectedLog.focusSessionsCompleted} fokus · {selectedLog.peekAlertsTriggered} intip
          </p>
        </div>
      </section>

      <section className="brutal-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold">
              {selectedLog.dateKey === todayLog.dateKey
                ? 'Aktivitas Hari Ini'
                : `Aktivitas ${selectedLog.dateKey}`}
            </h2>
            <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-[4px] border border-[#262622] bg-[#0B0B0A] text-[var(--ink-muted)]">
              {filteredActions.length} catatan
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-[6px] border border-[#2A2A25] bg-[#0B0B0A] p-0.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-2.5 py-1 rounded-[4px] text-[10px] font-bold cursor-pointer transition-colors ${
                  category === tab.id
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari aktivitas atau detail aksi..."
          className="w-full rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[#6D695F]"
        />

        {filteredActions.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-[#2A2A24] bg-[#0B0B0A] px-4 py-8 text-center">
            <p className="text-xs font-semibold text-[var(--ink)]">
              {selectedLog.recentActions.length === 0
                ? 'Belum ada aktivitas tercatat pada tanggal ini'
                : 'Tidak ada aktivitas yang cocok dengan filter'}
            </p>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              Gestur tangan, Quick Capture, Pin Jendela, Peek Guard, dan perintah AI akan muncul di sini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#22221E] max-h-[460px] overflow-y-auto pr-1">
            {filteredActions.slice(0, 20).map((entry) => (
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
