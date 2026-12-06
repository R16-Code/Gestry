import { useEffect, useRef, useState } from 'react';
import { AI_PROVIDERS, fetchGeminiModels, testAiConnection } from '../core/aiAssistant';
import type { AiChatMessage, AiCommandResult, AiConfig, AiProviderId } from '../core/types';
import { openExternalTarget } from '../platform/tauriBridge';
import { CheckIcon } from './Icons';

const QUICK_AI_PROMPTS = [
  'Cuaca Jakarta hari ini',
  '15% dari 480000',
  'Cari di Google berita teknologi',
  'Buka WhatsApp dan Chrome',
  'Aktifkan Mode Kerja',
  'Buatkan balasan singkat izin rapat',
];

interface AiAssistantViewProps {
  aiConfig: AiConfig;
  aiBusy: boolean;
  aiMessages: AiChatMessage[];
  lastAiResult: AiCommandResult | null;
  aiError: string | null;
  onRunAiPrompt: (prompt: string) => Promise<void>;
  onClearAiChat: () => void;
  onUpdateAiConfig: (config: AiConfig) => void;
}

export function AiAssistantView({
  aiConfig,
  aiBusy,
  aiMessages,
  lastAiResult: _lastAiResult,
  aiError,
  onRunAiPrompt,
  onClearAiChat,
  onUpdateAiConfig,
}: AiAssistantViewProps) {
  const [promptInput, setPromptInput] = useState('');
  const [draftAi, setDraftAi] = useState<AiConfig>(aiConfig);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [detectingModels, setDetectingModels] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [aiMessages.length, aiBusy]);

  useEffect(() => {
    setDraftAi(aiConfig);
  }, [aiConfig]);

  const hasSavedKey = Boolean(aiConfig.apiKey.trim());
  const providerMeta = AI_PROVIDERS[draftAi.provider];

  const handleRunSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promptInput.trim();
    if (!clean || aiBusy) return;
    setPromptInput('');
    await onRunAiPrompt(clean);
  };

  const handleProviderChange = (provider: AiProviderId) => {
    setDraftAi((prev) => ({
      ...prev,
      provider,
      model: AI_PROVIDERS[provider].defaultModel,
    }));
    setAvailableModels([]);
    setStatusMsg(null);
    setConfigError(null);
  };

  const handleDetectGeminiModels = async () => {
    setDetectingModels(true);
    setStatusMsg(null);
    setConfigError(null);
    try {
      const models = await fetchGeminiModels(draftAi.apiKey);
      setAvailableModels(models);
      const nextModel = models[0] ?? draftAi.model;
      const updated = { ...draftAi, model: nextModel };
      setDraftAi(updated);
      onUpdateAiConfig(updated);
      setStatusMsg(`Ditemukan ${models.length} model aktif di akunmu. Dipilih: ${nextModel}`);
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : 'Gagal mendeteksi model Gemini.');
    } finally {
      setDetectingModels(false);
    }
  };

  const handleSaveOnly = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAiConfig(draftAi);
    setConfigError(null);
    setStatusMsg('Pengaturan AI disimpan secara lokal.');
  };

  const handleSaveAndTest = async () => {
    onUpdateAiConfig(draftAi);
    setTesting(true);
    setStatusMsg(null);
    setConfigError(null);
    try {
      const { reply, resolvedModel } = await testAiConnection(draftAi);
      const activeModel = resolvedModel ?? (draftAi.model.trim() || providerMeta.defaultModel);
      if (resolvedModel && resolvedModel !== draftAi.model) {
        const updated = { ...draftAi, model: resolvedModel };
        setDraftAi(updated);
        onUpdateAiConfig(updated);
      }
      setStatusMsg(`Tersambung (${activeModel})! Balasan model: "${reply}"`);
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : 'Gagal menghubungi API provider.');
    } finally {
      setTesting(false);
    }
  };

  const handleClearKey = () => {
    const cleared: AiConfig = { ...draftAi, apiKey: '' };
    setDraftAi(cleared);
    onUpdateAiConfig(cleared);
    setConfigError(null);
    setStatusMsg('API Key dihapus. Kembali ke Mode Offline Pintar.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#272723]">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">ASISTEN AI</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Jalankan perintah harian lewat bahasa natural dan kelola API Key lokalmu (BYOK).
          </p>
        </div>

        <span
          className={`font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-[4px] border ${
            hasSavedKey
              ? 'border-[var(--good)] bg-[var(--good-soft)] text-[var(--good)]'
              : 'border-[#383732] bg-[#0B0B0A] text-[var(--accent)]'
          }`}
        >
          {hasSavedKey ? AI_PROVIDERS[aiConfig.provider].name.toUpperCase() : 'OFFLINE PINTAR'}
        </span>
      </div>

      {/* Panel 1: Chat & Perintah AI Interaktif */}
      <section aria-label="Chat dan perintah AI interaktif" className="brutal-panel p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight">CHAT &amp; PERINTAH AI INTERAKTIF</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Tanya AI, hitung persentase/unit presisi, cek cuaca real-time, cari di Google, atau buka aplikasi Windows.
            </p>
          </div>
          {aiMessages.length > 0 && (
            <button
              type="button"
              onClick={onClearAiChat}
              className="brutal-btn min-h-[30px] px-2.5 py-1 rounded-[4px] bg-[var(--surface-subtle)] text-[11px] font-bold hover:text-[var(--danger)] cursor-pointer shrink-0"
            >
              Bersihkan Chat
            </button>
          )}
        </div>

        <div
          ref={chatBoxRef}
          className="min-h-[180px] max-h-[340px] overflow-y-auto rounded-[5px] border border-[#2A2A26] bg-[#0B0B0A] p-3.5 space-y-2.5"
        >
          {aiMessages.length === 0 ? (
            <div className="h-[150px] flex flex-col items-center justify-center text-center gap-2 px-4">
              <p className="text-xs font-bold text-[var(--ink)]">
                Siap diajak ngobrol atau disuruh eksekusi tugas harian.
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] max-w-md">
                Kalkulator presisi, konversi satuan, cuaca Open-Meteo, dan pencari Google/App bekerja langsung bahkan tanpa API Key.
              </p>
            </div>
          ) : (
            <>
              {aiMessages.map((msg) => {
                const isUser = msg.role === 'user';
                const copied = copiedId === msg.id;
                const badgeText =
                  msg.source === 'ai'
                    ? AI_PROVIDERS[aiConfig.provider].name.toUpperCase()
                    : msg.source === 'tool'
                      ? 'TOOL'
                      : 'OFFLINE';
                return (
                  <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[88%] rounded-[5px] px-3 py-2 text-xs leading-relaxed ${
                        isUser
                          ? 'bg-[var(--accent)] text-[#0B0B0A] font-semibold'
                          : 'bg-[#141412] border border-[#2C2C27] text-[var(--ink)]'
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center justify-between gap-3 mb-1">
                          <span className="font-mono-num text-[10px] font-bold text-[var(--accent)]">
                            {badgeText}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard
                                ?.writeText(msg.copyValue ?? msg.text)
                                .catch(() => {});
                              setCopiedId(msg.id);
                              window.setTimeout(
                                () => setCopiedId((cur) => (cur === msg.id ? null : cur)),
                                1300
                              );
                            }}
                            className="font-mono-num text-[10px] font-bold text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            {copied ? '✓ Tersalin' : 'Salin'}
                          </button>
                        </div>
                      )}
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      {!isUser && msg.steps && msg.steps.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {msg.steps.map((step, idx) => (
                            <span
                              key={`${step.tool}-${idx}`}
                              className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[3px] border border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)]"
                            >
                              ✓ {step.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {aiBusy && (
                <p className="font-mono-num text-[11px] font-bold text-[var(--accent)] animate-pulse">
                  Gestry sedang memproses...
                </p>
              )}
            </>
          )}
        </div>

        <form onSubmit={handleRunSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Tanya sesuatu, hitung '15% dari 480rb', 'cuaca Bandung', 'buka Chrome'..."
            className="flex-1 min-w-0 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[#7F7B71]"
          />
          <button
            type="submit"
            disabled={aiBusy}
            className="brutal-btn-accent min-h-[42px] px-5 py-2 rounded-[4px] disabled:opacity-50 text-xs font-extrabold cursor-pointer shrink-0"
          >
            {aiBusy ? 'MEMPROSES...' : 'KIRIM'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {QUICK_AI_PROMPTS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onRunAiPrompt(chip)}
              className="min-h-[32px] px-2.5 py-1 rounded-[4px] border border-[#383732] hover:border-[var(--accent)] bg-[#0B0B0A] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        <p className="text-[11px] text-[var(--ink-muted)]">
          Catatan: Perintah Spotify hanya membuka aplikasi / halaman pencarian (tidak autoplay playlist spesifik). Peluncuran aplikasi membaca katalog Windows AppsFolder &amp; Mode Aktivitas.
        </p>

        {aiError && (
          <div
            role="alert"
            className="rounded-[4px] px-3.5 py-2.5 text-xs bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)] font-medium"
          >
            {aiError}
          </div>
        )}
      </section>

      {/* Panel 2: Konfigurasi API Key (BYOK Lokal) */}
      <section aria-label="Konfigurasi API Key" className="brutal-panel p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight">KONFIGURASI API KEY (BYOK LOKAL)</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Key disimpan 100% di penyimpanan lokal perangkat. Model gratis seperti Google Gemini Flash atau Groq sudah mencukupi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openExternalTarget(providerMeta.signupUrl)}
            className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
          >
            Buat Key {providerMeta.name}
          </button>
        </div>

        <ol className="rounded-[4px] bg-[#0B0B0A] border border-[#2A2A26] px-3.5 py-2.5 text-xs text-[var(--ink-muted)] space-y-1 list-decimal list-inside">
          <li>Pilih penyedia AI (<strong className="text-[var(--ink)]">Google Gemini</strong> atau <strong className="text-[var(--ink)]">Groq</strong> disarankan).</li>
          <li>Buat API Key gratis ({providerMeta.keyHint}).</li>
          <li>Tempel Key lalu klik <strong className="text-[var(--ink)]">Simpan &amp; Tes Koneksi</strong>.</li>
        </ol>

        <form onSubmit={handleSaveOnly} className="space-y-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(Object.keys(AI_PROVIDERS) as AiProviderId[]).map((pid) => {
              const meta = AI_PROVIDERS[pid];
              const selected = draftAi.provider === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => handleProviderChange(pid)}
                  className={`p-2.5 rounded-[4px] border text-left cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[var(--accent)] border-[var(--border)] text-[#0B0B0A]'
                      : 'bg-[#0B0B0A] border-[#383732] hover:border-[var(--border)] text-[var(--ink)]'
                  }`}
                >
                  <p className="text-xs font-extrabold">{meta.name}</p>
                  <p className={`text-[10px] mt-0.5 ${selected ? 'text-[#0B0B0A]/80 font-semibold' : 'text-[var(--ink-muted)]'}`}>
                    {meta.badge}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="block text-xs">
              <label htmlFor="ai-model-id" className="font-bold text-[var(--ink-muted)]">
                MODEL ID
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  id="ai-model-id"
                  type="text"
                  value={draftAi.model}
                  onChange={(e) => setDraftAi((prev) => ({ ...prev, model: e.target.value }))}
                  placeholder={providerMeta.defaultModel}
                  className="flex-1 min-w-0 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[#7F7B71]"
                />
                {draftAi.provider === 'gemini' && (
                  <button
                    type="button"
                    disabled={!draftAi.apiKey.trim() || detectingModels}
                    onClick={handleDetectGeminiModels}
                    className="brutal-btn min-h-[34px] px-2.5 rounded-[4px] bg-[var(--surface-subtle)] disabled:opacity-45 text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    {detectingModels ? 'Cek...' : 'Deteksi Model'}
                  </button>
                )}
              </div>
              {draftAi.provider === 'gemini' && availableModels.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {availableModels.slice(0, 6).map((m) => {
                    const selected = draftAi.model === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          const updated = { ...draftAi, model: m };
                          setDraftAi(updated);
                          onUpdateAiConfig(updated);
                        }}
                        className={`px-2 py-0.5 rounded-[3px] border font-mono-num text-[10px] font-bold cursor-pointer ${
                          selected
                            ? 'border-[#D4FF00] bg-[#D4FF00] text-[#0B0B0A]'
                            : 'border-[#383732] bg-[#0B0B0A] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <label className="block text-xs">
              <span className="font-bold text-[var(--ink-muted)]">API KEY</span>
              <div className="mt-1 flex gap-1.5">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={draftAi.apiKey}
                  onChange={(e) => setDraftAi((prev) => ({ ...prev, apiKey: e.target.value }))}
                  placeholder="Tempel API Key Anda..."
                  className="flex-1 min-w-0 rounded-[4px] border border-[#383732] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[#7F7B71]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="brutal-btn min-h-[34px] px-2.5 rounded-[4px] bg-[var(--surface-subtle)] text-[11px] font-bold cursor-pointer shrink-0"
                >
                  {showKey ? 'Tutup' : 'Intip'}
                </button>
              </div>
            </label>
          </div>

          {statusMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[4px] px-3.5 py-2.5 text-xs bg-[var(--good-soft)] text-[var(--good)] border border-[var(--good)] font-semibold"
            >
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {configError && (
            <div
              role="alert"
              className="rounded-[4px] px-3.5 py-2.5 text-xs bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)] font-semibold"
            >
              {configError}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="brutal-btn min-h-[38px] px-4 py-1.5 rounded-[4px] bg-[var(--surface-subtle)] text-xs font-bold cursor-pointer"
            >
              Simpan
            </button>
            <button
              type="button"
              disabled={testing || !draftAi.apiKey.trim()}
              onClick={handleSaveAndTest}
              className="brutal-btn-accent min-h-[38px] px-4 py-1.5 rounded-[4px] disabled:opacity-45 text-xs font-extrabold cursor-pointer"
            >
              {testing ? 'MENGUJI...' : 'Simpan & Tes Koneksi'}
            </button>
            {draftAi.apiKey.trim() && (
              <button
                type="button"
                onClick={handleClearKey}
                className="min-h-[38px] px-3 py-1.5 rounded-[4px] text-xs font-bold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer"
              >
                Hapus Key
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
