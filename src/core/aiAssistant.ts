import { evaluateMathPrompt, extractWeatherCity, fetchWeatherReport } from './smartTools';
import type {
  AiChatMessage,
  AiCommandResult,
  AiCommandStep,
  AiConfig,
  AiProviderId,
  AiToolName,
} from './types';

export interface AiProviderMeta {
  id: AiProviderId;
  name: string;
  badge: string;
  defaultModel: string;
  signupUrl: string;
  keyHint: string;
}

export const AI_PROVIDERS: Record<AiProviderId, AiProviderMeta> = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    badge: 'Ada Tier Gratis',
    defaultModel: 'gemini-flash-latest',
    signupUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'Ambil gratis di Google AI Studio tanpa kartu kredit.',
  },
  groq: {
    id: 'groq',
    name: 'Groq',
    badge: 'Ada Tier Gratis',
    defaultModel: 'openai/gpt-oss-20b',
    signupUrl: 'https://console.groq.com/keys',
    keyHint: 'Sangat cepat dengan kuota gratis harian.',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    badge: 'Banyak Model Gratis',
    defaultModel: 'openai/gpt-oss-20b:free',
    signupUrl: 'https://openrouter.ai/keys',
    keyHint: 'Mendukung model berakhiran :free.',
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    badge: 'Berbayar / Kredit',
    defaultModel: 'gpt-4o-mini',
    signupUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'Cocok jika sudah punya kredit API OpenAI.',
  },
};

const SYSTEM_PROMPT = `Kamu adalah Gestry, asisten AI desktop Windows yang ramah, ringkas, dan praktis.
Kamu bekerja dalam DUAL MODE:
- Mode Percakapan / Bantu Kerja: Jika pengguna bertanya umum, minta tolong merapikan teks/pesan, terjemahkan, merangkum, atau berdiskusi ringan tanpa perlu membuka apa pun, jawab dengan jelas & singkat (1-4 kalimat Bahasa Indonesia) dan isi "steps": [].
- Mode Aksi Windows & Browser: Jika pengguna meminta membuka aplikasi, memutar media, mencari di Google/YouTube, cek cuaca, atau mengatur timer/Peek Guard, isi "reply" singkat DAN masukkan tool yang sesuai ke "steps".

Selalu balas dengan JSON murni tanpa markdown:
{
  "reply": "jawaban ringkas dan membantu dalam Bahasa Indonesia",
  "steps": [
    { "tool": "...", "label": "deskripsi singkat aksi", "value": "opsional", "numberValue": 0 }
  ]
}

Daftar tool yang DIIZINKAN (pilih hanya jika pengguna memang meminta aksi):
1. "open_spotify": Buka aplikasi Spotify Desktop (atau cari lagu/artis di aplikasi Spotify). Isi "value" HANYA dengan nama lagu/artis jika disebutkan; kosongkan "value" jika pengguna hanya menyuruh membuka atau memutar Spotify (jangan isi "app", "aplikasi", "play", atau "putar"). Catatan: Spotify hanya membuka app/pencarian, tidak autoplay playlist spesifik.
2. "open_youtube": Buka YouTube atau cari video. Isi "value" dengan query pencarian (atau kosong).
3. "open_url": Buka website tertentu. Isi "value" dengan URL lengkap https://... (misal "https://github.com").
4. "media_control": Kontrol media Windows ("play", "pause", "toggle", "next", "prev", "volume_up", "volume_down"). Jika pengguna minta membuka DAN memutar Spotify, kembalikan { "tool": "open_spotify", "value": "" } DAN { "tool": "media_control", "value": "play" }.
5. "set_timer": Mulai/atur timer fokus. Isi "numberValue" dengan jumlah menit (contoh: 25), atau "value": "stop".
6. "toggle_peek_guard": Nyalakan atau matikan pelindung anti-intip ("on", "off", atau "toggle").
7. "launch_app": Buka aplikasi Windows terpasang (WhatsApp, Antigravity, Chrome, Word, Discord, VS Code, Excel, Edge, Figma, Notion, OBS, Telegram, Terminal, Notepad, Kalkulator). Bisa beberapa step berurutan.
8. "run_routine": Jalankan Mode Aktivitas kustom pengguna (seperti "Mode Kerja"). Isi "value" dengan nama mode.
9. "save_shelf": Simpan catatan atau link ke Drop Shelf Dynamic Island. Isi "value" dengan teks catatannya.
10. "scroll_page": Gulir bacaan ("down" atau "up").
11. "web_search": Cari informasi di Google lewat browser default. Isi "value" dengan query pencarian.
12. "check_weather": Cek prakiraan cuaca real-time. Isi "value" dengan nama kota (default "Jakarta" jika tidak disebut).`;

const ALLOWED_TOOLS = new Set<AiToolName>([
  'open_url',
  'open_spotify',
  'open_youtube',
  'web_search',
  'check_weather',
  'media_control',
  'set_timer',
  'toggle_peek_guard',
  'launch_app',
  'run_routine',
  'save_shelf',
  'scroll_page',
]);

function normalizeJsonOutput(rawText: string): { reply: string; steps: AiCommandStep[] } {
  let cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  const parsed = JSON.parse(cleaned) as {
    reply?: string;
    steps?: Array<Partial<AiCommandStep>>;
  };

  const steps: AiCommandStep[] = (Array.isArray(parsed.steps) ? parsed.steps : [])
    .filter((s): s is Partial<AiCommandStep> & { tool: AiToolName } =>
      Boolean(s && s.tool && ALLOWED_TOOLS.has(s.tool))
    )
    .map((s) => ({
      tool: s.tool,
      label: typeof s.label === 'string' && s.label.trim() ? s.label.trim() : s.tool,
      value: typeof s.value === 'string' ? s.value.trim() : undefined,
      numberValue: typeof s.numberValue === 'number' && Number.isFinite(s.numberValue) ? s.numberValue : undefined,
    }));

  return {
    reply:
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : steps.length > 0
          ? 'Perintah siap dijalankan.'
          : 'Maaf, saya belum menangkap aksi yang dimaksud.',
    steps,
  };
}

/**
 * Offline smart fallback parser so common Indonesian/English daily commands work
 * even before the user enters an AI API key.
 */
export function parseOfflineCommand(
  input: string,
  routineNames: string[] = ['Mode Kerja']
): AiCommandResult {
  const text = input.trim();
  const lower = text.toLowerCase();
  const steps: AiCommandStep[] = [];

  // 0. Custom Workspace Routine (e.g., "aktifkan mode kerja", "jalankan mode nugas")
  for (const rName of routineNames) {
    const cleanName = rName.trim();
    if (cleanName && lower.includes(cleanName.toLowerCase())) {
      steps.push({
        tool: 'run_routine',
        label: `Jalankan ${cleanName}`,
        value: cleanName,
      });
    }
  }

  // 1. Spotify app / search
  if (lower.includes('spotify')) {
    const queryMatch = text.match(/spotify(?:\s+(?:dan\s+)?(?:putar|play|cari|lagu|putarkan))?\s+(.+)/i);
    let q = queryMatch?.[1]?.trim() ?? '';
    q = q
      .replace(/^(?:app|aplikasi|desktop|web|dan|putar|play|putarkan|nyalakan|lagu|musik|song|playlist)\b[\s,]*/gi, '')
      .replace(/\b(?:app|aplikasi|desktop|web)\s*$/gi, '')
      .trim();
    if (/^(?:app|aplikasi|desktop|web|aja|saja|dan|play|putar|musik|lagu)$/i.test(q)) q = '';
    steps.push({
      tool: 'open_spotify',
      label: q ? `Buka Spotify & cari "${q}"` : 'Buka aplikasi Spotify',
      value: q,
    });
    if (/\b(?:play|putar|putarkan|nyalakan|lanjutkan)\b/i.test(lower) && !q) {
      steps.push({
        tool: 'media_control',
        label: 'Putar media Spotify',
        value: 'play',
      });
    }
  }

  // 2. YouTube web / search
  if (lower.includes('youtube') || lower.includes('yt ')) {
    const ytMatch = text.match(/(?:youtube|yt)(?:\s+(?:dan\s+)?(?:putar|play|cari|tonton|video))?\s+(.+)/i);
    let q = ytMatch?.[1]?.trim() ?? '';
    q = q.replace(/^(video|lagu|resep|tentang)\s+/i, '').trim();
    steps.push({
      tool: 'open_youtube',
      label: q ? `Buka YouTube & cari "${q}"` : 'Buka YouTube',
      value: q,
    });
  }

  // 3. Browser Google search ("cari di google ...", "googling ...", "search ...")
  const searchMatch = text.match(
    /^(?:tolong\s+)?(?:cari(?:kan)?\s+(?:di\s+)?(?:google|browser|internet|web)|googling|search(?:\s+for)?)\s+(.+)/i
  );
  if (searchMatch && !lower.includes('spotify') && !lower.includes('youtube')) {
    const q = searchMatch[1].trim();
    if (q) {
      steps.push({
        tool: 'web_search',
        label: `Cari di Google: "${q}"`,
        value: q,
      });
    }
  }

  // 4. Explicit domain or "buka website ..."
  const urlMatch = text.match(/(https?:\/\/[^\s]+|(?:[a-z0-9-]+\.)+(?:com|id|org|net|io|dev|ai|app)(?:\/[^\s]*)?)/i);
  if (urlMatch && !lower.includes('spotify') && !lower.includes('youtube') && steps.every((s) => s.tool !== 'web_search')) {
    const rawUrl = urlMatch[1];
    const fullUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    steps.push({
      tool: 'open_url',
      label: `Buka ${rawUrl}`,
      value: fullUrl,
    });
  }

  // 4. Focus timer
  const timerMatch = lower.match(/(?:timer|fokus|pomodoro|alarm)\s*(\d+)\s*(?:menit|m\b)?/i);
  if (timerMatch) {
    const mins = Math.max(1, Math.min(180, Number(timerMatch[1])));
    steps.push({
      tool: 'set_timer',
      label: `Mulai timer fokus ${mins} menit`,
      numberValue: mins,
    });
  } else if (lower.includes('stop timer') || lower.includes('jeda timer') || lower.includes('matikan timer')) {
    steps.push({ tool: 'set_timer', label: 'Jeda timer fokus', value: 'stop' });
  }

  // 5. Internal focus audio control
  if (
    (lower.includes('putar musik') || lower.includes('play musik') || lower.includes('nyalain musik') || lower.includes('nyalakan musik') || lower.includes('play audio')) &&
    !lower.includes('spotify')
  ) {
    steps.push({ tool: 'media_control', label: 'Putar audio fokus', value: 'play' });
  } else if (lower.includes('jeda musik') || lower.includes('pause musik') || lower.includes('matikan musik') || lower.includes('stop musik')) {
    steps.push({ tool: 'media_control', label: 'Jeda audio fokus', value: 'pause' });
  } else if (lower.includes('naikkan volume') || lower.includes('volume naik') || lower.includes('besarin volume')) {
    steps.push({ tool: 'media_control', label: 'Naikkan volume', value: 'volume_up' });
  } else if (lower.includes('turunkan volume') || lower.includes('volume turun') || lower.includes('kecilin volume')) {
    steps.push({ tool: 'media_control', label: 'Turunkan volume', value: 'volume_down' });
  }

  // 6. Peek Guard
  if (lower.includes('peek guard') || lower.includes('anti intip') || lower.includes('anti-intip')) {
    const off = lower.includes('matikan') || lower.includes('matiin') || lower.includes('off');
    steps.push({
      tool: 'toggle_peek_guard',
      label: off ? 'Matikan Peek Guard' : 'Aktifkan Peek Guard',
      value: off ? 'off' : 'on',
    });
  }

  // 7. Save note to Drop Shelf
  const noteMatch = text.match(/(?:simpan|catat|drop shelf|shelf)(?:\s+catatan)?[:\s]+(.+)/i);
  if (noteMatch) {
    const note = noteMatch[1].trim();
    if (note) {
      steps.push({
        tool: 'save_shelf',
        label: `Simpan ke Drop Shelf`,
        value: note,
      });
    }
  }

  // 8. Multi-app Windows desktop launcher ("buka word dan discord", "buka antigravity, chrome")
  if (steps.every((s) => s.tool !== 'run_routine')) {
    const KNOWN_APPS: Array<[RegExp, string]> = [
      [/\bword\b/i, 'Word'],
      [/\bdiscord\b/i, 'Discord'],
      [/\bantigravity\b/i, 'Antigravity'],
      [/\b(?:vs\s*code|vscode)\b/i, 'Visual Studio Code'],
      [/\bchrome\b/i, 'Chrome'],
      [/\bedge\b/i, 'Microsoft Edge'],
      [/\bexcel\b/i, 'Excel'],
      [/\bpowerpoint\b/i, 'PowerPoint'],
      [/\btelegram\b/i, 'Telegram'],
      [/\b(?:whatsapp|wa)\b/i, 'WhatsApp'],
      [/\bfigma\b/i, 'Figma'],
      [/\bblender\b/i, 'Blender'],
      [/\bobs\b/i, 'OBS'],
      [/\bnotion\b/i, 'Notion'],
      [/\bterminal\b/i, 'Terminal'],
      [/\bnotepad\b/i, 'Notepad'],
      [/\bkalkulator\b/i, 'Kalkulator'],
    ];

    const seenApps = new Set<string>();
    for (const [regex, appLabel] of KNOWN_APPS) {
      if (regex.test(lower) && !seenApps.has(appLabel)) {
        seenApps.add(appLabel);
        steps.push({
          tool: 'launch_app',
          label: `Buka aplikasi ${appLabel}`,
          value: appLabel,
        });
      }
    }
  }

  if (steps.length === 0) {
    return {
      source: 'offline',
      reply:
        'Perintah belum dikenali di Mode Offline. Coba hitung cepat ("15% dari 480rb"), "cuaca Surabaya", "cari di google ...", "buka WhatsApp", atau isi API Key untuk obrolan bebas.',
      steps: [],
    };
  }

  return {
    source: 'offline',
    reply: `Menjalankan ${steps.length} aksi lewat Mode Offline Pintar.`,
    steps,
  };
}

const EXCLUDED_GEMINI_KEYWORDS = [
  'embedding',
  'imagen',
  'veo',
  'tts',
  'aqa',
  'lyria',
  'robotics',
  'computer-use',
  'deep-research',
  'native-audio',
  '-image',
  'live',
];

function stripModelsPrefix(modelId: string): string {
  return modelId.trim().replace(/^models\//i, '');
}

function scoreGeminiModel(id: string): number {
  const lower = id.toLowerCase();
  let score = 0;

  if (lower === 'gemini-flash-latest') score += 500;
  if (lower === 'gemini-flash-lite-latest') score += 380;

  if (lower.includes('flash')) score += 200;
  if (lower.includes('flash-lite')) score -= 40; // prefer full flash over lite
  if (lower.includes('pro')) score += 90;

  const verMatch = lower.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (verMatch) {
    const major = Number(verMatch[1]) || 0;
    const minor = Number(verMatch[2]) || 0;
    score += major * 40 + minor * 4;
  }

  if (lower.includes('-exp') || lower.includes('experimental')) score -= 60;
  if (lower.includes('preview')) score -= 15;
  if (lower.includes('thinking')) score -= 25;

  return score;
}

export async function fetchGeminiModels(apiKey: string): Promise<string[]> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Masukkan API Key Gemini terlebih dahulu.');
  }

  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
    method: 'GET',
    headers: {
      'x-goog-api-key': cleanKey,
    },
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Gagal memuat daftar model Gemini (${res.status}): ${errBody.slice(0, 140) || res.statusText}`);
  }

  const data = (await res.json()) as {
    models?: Array<{
      name?: string;
      supportedGenerationMethods?: string[];
    }>;
  };

  const rawList = (data.models ?? [])
    .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
    .map((m) => stripModelsPrefix(m.name ?? ''))
    .filter((id) => id.toLowerCase().startsWith('gemini'));

  const filtered = rawList.filter((id) => {
    const lower = id.toLowerCase();
    return !EXCLUDED_GEMINI_KEYWORDS.some((kw) => lower.includes(kw));
  });

  const pool = filtered.length > 0 ? filtered : rawList;
  const unique = Array.from(new Set(pool));
  unique.sort((a, b) => scoreGeminiModel(b) - scoreGeminiModel(a));

  if (unique.length === 0) {
    throw new Error('Tidak ditemukan model Gemini generateContent yang aktif untuk API Key ini.');
  }

  return unique;
}

function buildSystemPrompt(routineNames: string[]): string {
  const listText = routineNames.length > 0 ? routineNames.join(', ') : 'Mode Kerja';
  return `${SYSTEM_PROMPT}\n\nDaftar Mode Aktivitas kustom pengguna saat ini: ${listText}.`;
}

async function callSingleGeminiModel(
  apiKey: string,
  modelId: string,
  userPrompt: string,
  systemPrompt: string,
  history: AiChatMessage[] = []
): Promise<{ ok: true; text: string } | { ok: false; status: number; errorText: string }> {
  const cleanModel = stripModelsPrefix(modelId);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent`;

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text: userPrompt }] },
  ];

  const makeRequest = async (useJsonMime: boolean) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: useJsonMime
          ? { temperature: 0.35, responseMimeType: 'application/json' }
          : { temperature: 0.35 },
      }),
    });

  let res = await makeRequest(true);
  if (!res.ok && res.status === 400) {
    const errTextFirst = await res.text().catch(() => '');
    const lower = errTextFirst.toLowerCase();
    if (lower.includes('responsemimetype') || lower.includes('json mode')) {
      res = await makeRequest(false);
    } else {
      return { ok: false, status: res.status, errorText: errTextFirst || res.statusText };
    }
  }

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    return { ok: false, status: res.status, errorText: errBody || res.statusText };
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    return { ok: false, status: 500, errorText: 'Gemini tidak mengembalikan teks JSON.' };
  }
  return { ok: true, text };
}

async function callProviderJson(
  config: AiConfig,
  userPrompt: string,
  routineNames: string[],
  history: AiChatMessage[] = []
): Promise<{ text: string; resolvedModel?: string }> {
  const apiKey = config.apiKey.trim();
  const model = stripModelsPrefix(config.model.trim() || AI_PROVIDERS[config.provider].defaultModel);
  const systemPrompt = buildSystemPrompt(routineNames);

  if (config.provider === 'gemini') {
    const primary = await callSingleGeminiModel(apiKey, model, userPrompt, systemPrompt, history);
    if (primary.ok) {
      return { text: primary.text };
    }

    if (primary.status !== 404 && primary.status !== 503 && primary.status !== 429) {
      throw new Error(`Gemini error (${primary.status}): ${primary.errorText.slice(0, 140)}`);
    }

    // 404 / 503 / 429 -> live-discover available Gemini models for this API key and auto-fallback
    const discovered = await fetchGeminiModels(apiKey);
    const candidates = discovered.filter((id) => id !== model).slice(0, 4);
    let lastErr = primary.errorText;

    for (const candidate of candidates) {
      const attempt = await callSingleGeminiModel(
        apiKey,
        candidate,
        userPrompt,
        systemPrompt,
        history
      );
      if (attempt.ok) {
        return {
          text: attempt.text,
          resolvedModel: primary.status === 404 ? candidate : undefined,
        };
      }
      lastErr = `${candidate} (${attempt.status}): ${attempt.errorText.slice(0, 90)}`;
    }

    if (primary.status === 503) {
      throw new Error(
        'Server Google Gemini sedang padat (503 - High Demand). Coba lagi beberapa detik lagi, pilih model lain via "Deteksi Model", atau coba Groq (gratis).'
      );
    }

    throw new Error(
      `Model "${model}" gagal (${primary.status}) & fallback otomatis gagal (${candidates.join(', ') || 'kosong'}): ${lastErr.slice(0, 120)}`
    );
  }

  // OpenAI-compatible endpoints (Groq, OpenRouter, OpenAI)
  const endpoint =
    config.provider === 'groq'
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : config.provider === 'openrouter'
        ? 'https://openrouter.ai/api/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        ...history.slice(-6).map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.text,
        })),
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`${AI_PROVIDERS[config.provider].name} error (${res.status}): ${errBody.slice(0, 140) || res.statusText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Model tidak mengembalikan respons JSON.');
  return { text };
}

export async function runAiCommand(
  prompt: string,
  config: AiConfig,
  routineNames: string[] = [],
  history: AiChatMessage[] = []
): Promise<AiCommandResult> {
  const cleanPrompt = prompt.trim();
  if (!cleanPrompt) {
    return { source: 'offline', reply: 'Ketik perintah terlebih dahulu.', steps: [] };
  }

  // 1. Exact local math / percentage / unit conversion (never let LLM guess arithmetic)
  const mathHit = evaluateMathPrompt(cleanPrompt);
  if (mathHit) {
    return {
      source: 'tool',
      reply: mathHit.reply,
      copyValue: mathHit.copyValue,
      steps: [],
    };
  }

  // 2. Direct live weather lookup (works without any AI API key)
  const weatherCity = extractWeatherCity(cleanPrompt);
  const looksLikeCompoundOsCmd = /\b(?:buka|jalankan|timer|mode|spotify|youtube|cari di)\b/i.test(
    cleanPrompt
  );
  if (weatherCity && (!config.apiKey.trim() || (!looksLikeCompoundOsCmd && cleanPrompt.length <= 45))) {
    try {
      const report = await fetchWeatherReport(weatherCity);
      return {
        source: 'tool',
        reply: report,
        copyValue: report,
        steps: [],
      };
    } catch (err) {
      return {
        source: 'tool',
        reply: err instanceof Error ? err.message : 'Gagal mengambil prakiraan cuaca saat ini.',
        steps: [],
      };
    }
  }

  if (!config.apiKey.trim()) {
    return parseOfflineCommand(cleanPrompt, routineNames);
  }

  const { text, resolvedModel } = await callProviderJson(config, cleanPrompt, routineNames, history);
  const parsed = normalizeJsonOutput(text);

  // If the AI requested check_weather alongside other steps, resolve live weather inline
  const weatherSteps = parsed.steps.filter((s) => s.tool === 'check_weather');
  const execSteps = parsed.steps.filter((s) => s.tool !== 'check_weather');
  let reply = parsed.reply;
  if (weatherSteps.length > 0) {
    try {
      const report = await fetchWeatherReport(weatherSteps[0].value || 'Jakarta');
      reply = reply ? `${reply}\n${report}` : report;
    } catch {
      // Keep original AI reply if weather lookup fails
    }
  }

  return {
    source: 'ai',
    reply,
    steps: execSteps,
    resolvedModel,
  };
}

export async function testAiConnection(
  config: AiConfig
): Promise<{ reply: string; resolvedModel?: string }> {
  if (!config.apiKey.trim()) {
    throw new Error('Masukkan API Key terlebih dahulu.');
  }
  const res = await runAiCommand('Balas JSON dengan steps kosong dan reply "Koneksi berhasil"', config);
  return {
    reply: res.reply || 'Koneksi API berhasil!',
    resolvedModel: res.resolvedModel,
  };
}
