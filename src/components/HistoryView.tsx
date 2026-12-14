import { useMemo, useState } from 'react';
import type { DailyLog } from '../core/types';

interface HistoryViewProps {
  todayLog: DailyLog;
  recentLogs: DailyLog[];
  onResetLogs: () => void;
}

type ChartMetric = 'active' | 'focus' | 'gestures' | 'ai';

const WEEKDAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${totalSec} detik`;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hours === 0) return `${mins} menit`;
  return `${hours}j ${mins}m`;
}

export function HistoryView({ todayLog, recentLogs, onResetLogs }: HistoryViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [metric, setMetric] = useState<ChartMetric>('focus');

  const { last7Days, focusStreak, activeStreak, totals } = useMemo(() => {
    const byDate = new Map<string, DailyLog>();
    for (const log of recentLogs) {
      byDate.set(log.dateKey, log);
    }
    byDate.set(todayLog.dateKey, todayLog);

    const days: {
      dateKey: string;
      dayLabel: string;
      dateShort: string;
      isToday: boolean;
      activeMin: number;
      focus: number;
      gestures: number;
      ai: number;
    }[] = [];

    const now = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const key = toLocalDateKey(d);
      const entry = byDate.get(key);
      days.push({
        dateKey: key,
        dayLabel: WEEKDAY_SHORT[d.getDay()],
        dateShort: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        isToday: key === todayLog.dateKey,
        activeMin: Math.round((entry?.activeSeconds ?? 0) / 60),
        focus: entry?.focusSessionsCompleted ?? 0,
        gestures: entry?.gesturesTriggered ?? 0,
        ai: entry?.aiCommandsRun ?? 0,
      });
    }

    const computeStreak = (pred: (log: DailyLog) => boolean): number => {
      let streak = 0;
      for (let offset = 0; offset < 14; offset += 1) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
        const entry = byDate.get(toLocalDateKey(d));
        if (entry && pred(entry)) {
          streak += 1;
        } else if (offset === 0) {
          // Allow streak from yesterday if today hasn't recorded yet
          continue;
        } else {
          break;
        }
      }
      return streak;
    };

    const fStreak = computeStreak((l) => l.focusSessionsCompleted > 0);
    const aStreak = computeStreak(
      (l) =>
        l.activeSeconds >= 60 ||
        l.focusSessionsCompleted > 0 ||
        l.gesturesTriggered > 0 ||
        l.aiCommandsRun > 0
    );

    const sum = days.reduce(
      (acc, d) => ({
        activeMin: acc.activeMin + d.activeMin,
        focus: acc.focus + d.focus,
        gestures: acc.gestures + d.gestures,
        ai: acc.ai + d.ai,
      }),
      { activeMin: 0, focus: 0, gestures: 0, ai: 0 }
    );

    return {
      last7Days: days,
      focusStreak: fStreak,
      activeStreak: aStreak,
      totals: sum,
    };
  }, [recentLogs, todayLog]);

  const metricValues = last7Days.map((d) =>
    metric === 'active'
      ? d.activeMin
      : metric === 'focus'
        ? d.focus
        : metric === 'gestures'
          ? d.gestures
          : d.ai
  );
  const maxVal = Math.max(1, ...metricValues);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Riwayat &amp; Statistik</h1>
            <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[#2E2E29] bg-[#0B0B0A] text-[var(--accent)]">
              {todayLog.dateKey}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Ringkasan sesi kamera, tren 7 hari terakhir, streak fokus, dan catatan aktivitas lokal.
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
          <p className="text-[var(--ink-muted)]">Sesi Fokus / Peek</p>
          <p className="font-mono-num text-lg font-bold mt-1 text-[#FFB800]">
            {todayLog.focusSessionsCompleted} fokus · {todayLog.peekAlertsTriggered} intip
          </p>
        </div>
      </section>

      {/* 7-Day Activity Bar Chart & Focus Streak */}
      <section className="brutal-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold">Tren Aktivitas 7 Hari</h2>
              <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)]">
                Streak Fokus: {focusStreak} hari
              </span>
              <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[#2E2E29] bg-[#0B0B0A] text-[var(--ink-muted)]">
                Aktif: {activeStreak} hari
              </span>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono-num">
              Total 7 hari: {totals.focus} sesi fokus · {totals.activeMin} mnt kamera ·{' '}
              {totals.gestures} gestur · {totals.ai} perintah AI
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-[6px] border border-[#2A2A25] bg-[#0B0B0A] p-0.5">
            {(
              [
                { id: 'focus', label: 'Fokus' },
                { id: 'active', label: 'Kamera (m)' },
                { id: 'gestures', label: 'Gestur' },
                { id: 'ai', label: 'AI' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMetric(tab.id)}
                className={`px-2.5 py-1 rounded-[4px] text-[10px] font-bold cursor-pointer transition-colors ${
                  metric === tab.id
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 pt-2 items-end h-36 rounded-[8px] border border-[#22221E] bg-[#0B0B0A] px-3 pb-3">
          {last7Days.map((day, idx) => {
            const val = metricValues[idx];
            const pct = val === 0 ? 6 : Math.max(12, Math.round((val / maxVal) * 100));
            return (
              <div
                key={day.dateKey}
                className="h-full flex flex-col items-center justify-end gap-1.5"
                title={`${day.dayLabel} ${day.dateShort}: ${val}`}
              >
                <span className="font-mono-num text-[10px] font-bold text-[var(--ink-muted)]">
                  {val}
                </span>
                <div className="w-full max-w-[34px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-[4px] transition-[height] duration-300 ${
                      day.isToday
                        ? 'bg-[var(--accent)]'
                        : val > 0
                          ? 'bg-[#39FF88]/75'
                          : 'bg-[#22221E]'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <div className="text-center leading-tight">
                  <span
                    className={`block font-mono-num text-[10px] font-bold ${
                      day.isToday ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                    }`}
                  >
                    {day.isToday ? 'Hari ini' : day.dayLabel}
                  </span>
                  <span className="block font-mono-num text-[9px] text-[#7F7B71]">
                    {day.dateShort}
                  </span>
                </div>
              </div>
            );
          })}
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
