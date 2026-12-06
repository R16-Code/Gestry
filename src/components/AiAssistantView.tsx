import { useEffect, useRef, useState } from 'react';
import { AI_PROVIDERS, fetchGeminiModels, testAiConnection } from '../core/aiAssistant';
import type { AiChatMessage, AiCommandResult, AiConfig, AiProviderId } from '../core/types';
import { openExternalTarget } from '../platform/tauriBridge';
import { CheckIcon, SlidersIcon, SparkIcon } from './Icons';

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
  const hasSavedKey = Boolean(aiConfig.apiKey.trim());
  const [promptInput, setPromptInput] = useState('');
  const [draftAi, setDraftAi] = useState<AiConfig>(aiConfig);
  const [showApiConfig, setShowApiConfig] = useState(() => !hasSavedKey);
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#22221E]">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Asisten AI</h1>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Tanya AI, hitung cepat, cek cuaca real-time, atau jalankan aplikasi dan Mode Aktivitas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-full border ${
              hasSavedKey
                ? 'border-[var(--good)]/50 bg-[var(--good-soft)] text-[var(--good)]'
                : 'border-[#2E2E29] bg-[#131311] text-[var(--accent)]'
            }`}
          >
            {hasSavedKey ? AI_PROVIDERS[aiConfig.provider].name.toUpperCase() : 'OFFLINE PINTAR'}
          </span>

          <button
            type="button"
            onClick={() => setShowApiConfig((v) => !v)}
            className={`brutal-btn inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-[6px] text-xs font-semibold cursor-pointer ${
              showApiConfig ? 'border-[var(--accent)] text-[var(--accent)]' : ''
            }`}
          >
            <SlidersIcon className="w-3.5 h-3.5" />
            <span>{showApiConfig ? 'Tutup API' : 'Pengaturan API'}</span>
          </button>
        </div>
      </header>

      {/* Panel 1: Chat Interaktif Utama */}
      <section aria-label="Chat dan perintah AI interaktif" className="brutal-panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SparkIcon className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="text-sm font-bold">Chat &amp; Perintah Cepat</h2>
          </div>
          {aiMessages.length > 0 && (
            <button
              type="button"
              onClick={onClearAiChat}
              className="brutal-btn min-h-[28px] px-2.5 py-1 rounded-[6px] text-[11px] font-semibold hover:text-[var(--danger)] cursor-pointer shrink-0"
            >
              Bersihkan Chat
            </button>
          )}
        </div>

        <div
          ref={chatBoxRef}
          className="min-h-[240px] max-h-[380px] overflow-y-auto rounded-[8px] border border-[#262622] bg-[#0B0B0A] p-4 space-y-3"
        >
          {aiMessages.length === 0 ? (
            <div className="h-[200px] flex flex-col items-center justify-center text-center gap-2 px-4">
              <div className="w-9 h-9 rounded-[8px] border border-[#2A2A25] bg-[#131311] flex items-center justify-center text-[var(--accent)]">
                <SparkIcon className="w-4 h-4" />
              </div>
              <p className="text-sm font-bold text-[var(--ink)]">
                Siap membantu tugas harianmu
              </p>
              <p className="text-xs text-[var(--ink-muted)] max-w-md">
                Kalkulator persentase, konversi unit, cuaca Open-Meteo, dan peluncur aplikasi Windows bekerja instan meski tanpa API Key.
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
                      className={`max-w-[86%] rounded-[8px] px-3.5 py-2.5 text-xs leading-relaxed ${
                        isUser
                          ? 'bg-[var(--accent)] text-[#0B0B0A] font-semibold'
                          : 'bg-[#141412] border border-[#282823] text-[var(--ink)]'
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
                              className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)]"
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
            placeholder="Tanya sesuatu, hitung '15% dari 480rb', 'cuaca Bandung', atau 'buka Chrome'..."
            className="flex-1 min-w-0 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[#6D695F]"
          />
          <button
            type="submit"
            disabled={aiBusy}
            className="brutal-btn-accent min-h-[40px] px-5 py-2 rounded-[6px] disabled:opacity-50 text-xs font-extrabold cursor-pointer shrink-0"
          >
            {aiBusy ? 'Memproses...' : 'Kirim'}
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_AI_PROMPTS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onRunAiPrompt(chip)}
              className="px-2.5 py-1 rounded-[6px] border border-[#2A2A25] hover:border-[var(--accent)] bg-[#0B0B0A] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        {aiError && (
          <div
            role="alert"
            className="rounded-[6px] px-3.5 py-2.5 text-xs bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/50 font-medium"
          >
            {aiError}
          </div>
        )}
      </section>

      {/* Panel 2: Collapsible BYOK API Configuration */}
      {showApiConfig && (
        <section aria-label="Konfigurasi API Key" className="brutal-panel p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">Konfigurasi API Key (BYOK Lokal)</h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Key tersimpan 100% lokal di perangkatmu. Google Gemini Flash atau Groq direkomendasikan untuk chat AI penuh.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openExternalTarget(providerMeta.signupUrl)}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
            >
              Buat Key {providerMeta.name}
            </button>
          </div>

          <form onSubmit={handleSaveOnly} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(AI_PROVIDERS) as AiProviderId[]).map((pid) => {
                const meta = AI_PROVIDERS[pid];
                const selected = draftAi.provider === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => handleProviderChange(pid)}
                    className={`p-3 rounded-[8px] border text-left cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[#0B0B0A]'
                        : 'bg-[#0B0B0A] border-[#2E2E29] hover:border-[#4A4940] text-[var(--ink)]'
                    }`}
                  >
                    <p className="text-xs font-extrabold">{meta.name}</p>
                    <p
                      className={`text-[10px] mt-0.5 ${
                        selected ? 'text-[#0B0B0A]/80 font-semibold' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {meta.badge}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="block text-xs">
                <label htmlFor="ai-model-id" className="font-mono-num text-[11px] font-bold text-[var(--ink-muted)]">
                  MODEL ID
                </label>
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    id="ai-model-id"
                    type="text"
                    value={draftAi.model}
                    onChange={(e) => setDraftAi((prev) => ({ ...prev, model: e.target.value }))}
                    placeholder={providerMeta.defaultModel}
                    className="flex-1 min-w-0 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[#6D695F]"
                  />
                  {draftAi.provider === 'gemini' && (
                    <button
                      type="button"
                      disabled={!draftAi.apiKey.trim() || detectingModels}
                      onClick={handleDetectGeminiModels}
                      className="brutal-btn min-h-[34px] px-3 rounded-[6px] disabled:opacity-45 text-[11px] font-semibold cursor-pointer shrink-0"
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
                          className={`px-2 py-0.5 rounded-[5px] border font-mono-num text-[10px] font-bold cursor-pointer ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[#0B0B0A]'
                              : 'border-[#2E2E29] bg-[#0B0B0A] text-[var(--ink-muted)] hover:text-[var(--ink)]'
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
                <span className="font-mono-num text-[11px] font-bold text-[var(--ink-muted)]">
                  API KEY ({providerMeta.keyHint})
                </span>
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={draftAi.apiKey}
                    onChange={(e) => setDraftAi((prev) => ({ ...prev, apiKey: e.target.value }))}
                    placeholder="Tempel API Key Anda..."
                    className="flex-1 min-w-0 rounded-[6px] border border-[#32322C] focus:border-[var(--accent)] bg-[#0B0B0A] px-3 py-2 font-mono-num text-xs text-[var(--ink)] placeholder:text-[#6D695F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="brutal-btn min-h-[34px] px-3 rounded-[6px] text-[11px] font-semibold cursor-pointer shrink-0"
                  >
                    {showKey ? 'Tutup' : 'Intip'}
                  </button>
                </div>
              </label>
            </div>

            {statusMsg && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-[6px] px-3.5 py-2.5 text-xs bg-[var(--good-soft)] text-[var(--good)] border border-[var(--good)]/50 font-semibold"
              >
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {configError && (
              <div
                role="alert"
                className="rounded-[6px] px-3.5 py-2.5 text-xs bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/50 font-semibold"
              >
                {configError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                className="brutal-btn min-h-[36px] px-4 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                disabled={testing || !draftAi.apiKey.trim()}
                onClick={handleSaveAndTest}
                className="brutal-btn-accent min-h-[36px] px-4 py-1.5 rounded-[6px] disabled:opacity-45 text-xs font-extrabold cursor-pointer"
              >
                {testing ? 'Menguji...' : 'Simpan & Tes Koneksi'}
              </button>
              {draftAi.apiKey.trim() && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="min-h-[36px] px-3 py-1.5 rounded-[6px] text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--danger)] cursor-pointer"
                >
                  Hapus Key
                </button>
              )}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
