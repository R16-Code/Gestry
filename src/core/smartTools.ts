export interface SmartToolMatch {
  reply: string;
  copyValue: string;
}

const ID_NUM_FMT = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 });

function formatIdNumber(val: number): string {
  if (!Number.isFinite(val)) return String(val);
  const rounded = Math.abs(val) < 1e-12 ? 0 : Number(val.toPrecision(12));
  return ID_NUM_FMT.format(rounded);
}

function formatCopyNumber(val: number): string {
  if (!Number.isFinite(val)) return String(val);
  const rounded = Math.abs(val) < 1e-12 ? 0 : Number(val.toPrecision(12));
  return String(rounded);
}

function parseLocaleNumber(raw: string): number | null {
  let clean = raw.trim().toLowerCase();
  let multiplier = 1;
  if (/(?:jt|juta)$/.test(clean)) {
    multiplier = 1_000_000;
    clean = clean.replace(/(?:jt|juta)$/, '').trim();
  } else if (/(?:rb|ribu|k)$/.test(clean)) {
    multiplier = 1_000;
    clean = clean.replace(/(?:rb|ribu|k)$/, '').trim();
  }

  // Handle Indonesian thousand dots like 480.000
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(clean)) {
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else if (clean.includes(',') && !clean.includes('.')) {
    clean = clean.replace(',', '.');
  }

  const num = Number(clean);
  return Number.isFinite(num) ? num * multiplier : null;
}

function tryUnitConversion(input: string): SmartToolMatch | null {
  const m = input
    .trim()
    .match(
      /^(?:konversi|ubah|berapa)?\s*(-?[\d.,]+(?:\s*(?:rb|ribu|jt|juta|k))?)\s*°?\s*(km|m|cm|mm|mil|mile|inch|inci|ft|kaki|kg|g|gram|lb|lbs|pon|jam|menit|mnt|detik|dtk|tb|gb|mb|kb|c|celcius|celsius|f|fahrenheit|k|kelvin)\s+(?:ke|to|jadi|dalam|->|=)\s+°?\s*(km|m|cm|mm|mil|mile|inch|inci|ft|kaki|kg|g|gram|lb|lbs|pon|jam|menit|mnt|detik|dtk|tb|gb|mb|kb|c|celcius|celsius|f|fahrenheit|k|kelvin)\s*\??$/i
    );
  if (!m) return null;

  const val = parseLocaleNumber(m[1]);
  if (val === null) return null;

  const normUnit = (u: string): string => {
    const l = u.toLowerCase();
    if (l === 'celcius' || l === 'celsius') return 'c';
    if (l === 'fahrenheit') return 'f';
    if (l === 'kelvin') return 'k';
    if (l === 'mile') return 'mil';
    if (l === 'inci') return 'inch';
    if (l === 'kaki') return 'ft';
    if (l === 'gram') return 'g';
    if (l === 'lbs' || l === 'pon') return 'lb';
    if (l === 'mnt') return 'menit';
    if (l === 'dtk') return 'detik';
    return l;
  };

  const from = normUnit(m[2]);
  const to = normUnit(m[3]);
  if (from === to) {
    return { reply: `${formatIdNumber(val)} ${to.toUpperCase()}`, copyValue: formatCopyNumber(val) };
  }

  // Temperature
  const tempUnits = new Set(['c', 'f', 'k']);
  if (tempUnits.has(from) && tempUnits.has(to)) {
    const celsius = from === 'c' ? val : from === 'f' ? ((val - 32) * 5) / 9 : val - 273.15;
    const result = to === 'c' ? celsius : to === 'f' ? (celsius * 9) / 5 + 32 : celsius + 273.15;
    return {
      reply: `${formatIdNumber(val)}°${from.toUpperCase()} = ${formatIdNumber(result)}°${to.toUpperCase()}`,
      copyValue: formatCopyNumber(result),
    };
  }

  const FACTOR_TABLE: Record<string, { group: string; base: number; label: string }> = {
    mm: { group: 'len', base: 0.001, label: 'mm' },
    cm: { group: 'len', base: 0.01, label: 'cm' },
    m: { group: 'len', base: 1, label: 'm' },
    km: { group: 'len', base: 1000, label: 'km' },
    inch: { group: 'len', base: 0.0254, label: 'inch' },
    ft: { group: 'len', base: 0.3048, label: 'ft' },
    mil: { group: 'len', base: 1609.344, label: 'mil' },
    g: { group: 'wt', base: 0.001, label: 'g' },
    kg: { group: 'wt', base: 1, label: 'kg' },
    lb: { group: 'wt', base: 0.45359237, label: 'lb' },
    detik: { group: 'time', base: 1, label: 'detik' },
    menit: { group: 'time', base: 60, label: 'menit' },
    jam: { group: 'time', base: 3600, label: 'jam' },
    kb: { group: 'data', base: 1, label: 'KB' },
    mb: { group: 'data', base: 1024, label: 'MB' },
    gb: { group: 'data', base: 1024 * 1024, label: 'GB' },
    tb: { group: 'data', base: 1024 * 1024 * 1024, label: 'TB' },
  };

  const fMeta = FACTOR_TABLE[from];
  const tMeta = FACTOR_TABLE[to];
  if (!fMeta || !tMeta || fMeta.group !== tMeta.group) return null;

  const result = (val * fMeta.base) / tMeta.base;
  return {
    reply: `${formatIdNumber(val)} ${fMeta.label} = ${formatIdNumber(result)} ${tMeta.label}`,
    copyValue: formatCopyNumber(result),
  };
}

function tryPercentPrompt(input: string): SmartToolMatch | null {
  const lower = input.trim().toLowerCase();

  // "diskon 15% dari 480rb" or "15% dari 480000" or "15% of 480000"
  const pctOf = lower.match(
    /^(?:hitung|berapa|diskon)?\s*(-?[\d.,]+)\s*%\s*(?:dari|of)\s+(-?[\d.,]+(?:\s*(?:rb|ribu|jt|juta|k))?)\s*\??$/i
  );
  if (pctOf) {
    const pct = parseLocaleNumber(pctOf[1]);
    const base = parseLocaleNumber(pctOf[2]);
    if (pct === null || base === null) return null;
    const part = (pct / 100) * base;
    if (lower.includes('diskon')) {
      const after = base - part;
      return {
        reply: `Diskon ${formatIdNumber(pct)}% dari ${formatIdNumber(base)} = ${formatIdNumber(part)} → Harga akhir: ${formatIdNumber(after)}`,
        copyValue: formatCopyNumber(after),
      };
    }
    return {
      reply: `${formatIdNumber(pct)}% dari ${formatIdNumber(base)} = ${formatIdNumber(part)}`,
      copyValue: formatCopyNumber(part),
    };
  }

  // "480000 + 11%" or "500000 - 15%"
  const baseOpPct = lower.match(
    /^(?:berapa|hitung)?\s*(-?[\d.,]+(?:\s*(?:rb|ribu|jt|juta|k))?)\s*([+-])\s*([\d.,]+)\s*%\s*\??$/i
  );
  if (baseOpPct) {
    const base = parseLocaleNumber(baseOpPct[1]);
    const pct = parseLocaleNumber(baseOpPct[3]);
    if (base === null || pct === null) return null;
    const delta = (base * pct) / 100;
    const res = baseOpPct[2] === '+' ? base + delta : base - delta;
    return {
      reply: `${formatIdNumber(base)} ${baseOpPct[2]} ${formatIdNumber(pct)}% (${formatIdNumber(delta)}) = ${formatIdNumber(res)}`,
      copyValue: formatCopyNumber(res),
    };
  }

  return null;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'sqrt' };

function preprocessMathExpression(raw: string): string {
  let expr = raw.trim();
  expr = expr.replace(/^(?:hitung|kalkulasi|berapa(?:\s+hasil)?)\s+/i, '');
  expr = expr.replace(/[=?]+$/g, '').trim();
  expr = expr.replace(/[×]/g, '*').replace(/[÷]/g, '/').replace(/[−]/g, '-');
  expr = expr.replace(/(?<=[\d\s)])[xX](?=[\s(\d])/g, '*');
  expr = expr.replace(/\b(\d+(?:[.,]\d+)?)\s*(jt|juta)\b/gi, (_, n) => {
    const parsed = parseLocaleNumber(`${n}jt`);
    return parsed !== null ? String(parsed) : n;
  });
  expr = expr.replace(/\b(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)\b/gi, (_, n) => {
    const parsed = parseLocaleNumber(`${n}rb`);
    return parsed !== null ? String(parsed) : n;
  });
  expr = expr.replace(/\b(\d{1,3}(?:\.\d{3})+)(,\d+)?\b/g, (_, intPart, decPart) =>
    `${intPart.replace(/\./g, '')}${decPart ? decPart.replace(',', '.') : ''}`
  );
  expr = expr.replace(/(\d),(\d)/g, '$1.$2');
  return expr.trim();
}

function tokenizeMath(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        numStr += expr[i];
        i += 1;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      if (expr[i] === '%') {
        i += 1;
        tokens.push({ type: 'num', value: val / 100 });
      } else {
        tokens.push({ type: 'num', value: val });
      }
      continue;
    }
    if (expr.slice(i, i + 4).toLowerCase() === 'sqrt') {
      tokens.push({ type: 'sqrt' });
      i += 4;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    return null;
  }

  return tokens;
}

function evaluateTokens(tokens: Token[]): number | null {
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parsePower();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: '*' | '/' }).value;
      const right = parsePower();
      if (right === null) return null;
      if (op === '/' && right === 0) return null;
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const parsePower = (): number | null => {
    const base = parseUnary();
    if (base === null) return null;
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number | null => {
    const tok = peek();
    if (tok?.type === 'op' && (tok.value === '-' || tok.value === '+')) {
      consume();
      const inner = parseUnary();
      if (inner === null) return null;
      return tok.value === '-' ? -inner : inner;
    }
    if (tok?.type === 'sqrt') {
      consume();
      const inner = parsePrimary();
      if (inner === null || inner < 0) return null;
      return Math.sqrt(inner);
    }
    return parsePrimary();
  };

  const parsePrimary = (): number | null => {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'lparen') {
      consume();
      const inner = parseExpr();
      if (inner === null || peek()?.type !== 'rparen') return null;
      consume();
      return inner;
    }
    return null;
  };

  const result = parseExpr();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
}

export function evaluateMathPrompt(input: string): SmartToolMatch | null {
  const clean = input.trim();
  if (!clean || clean.length > 100) return null;

  const pctMatch = tryPercentPrompt(clean);
  if (pctMatch) return pctMatch;

  const unitMatch = tryUnitConversion(clean);
  if (unitMatch) return unitMatch;

  // Guard: must look like an arithmetic calculation, not natural conversation
  if (!/\d/.test(clean) || !/[+\-*/^x×÷]|sqrt/i.test(clean)) {
    return null;
  }

  const expr = preprocessMathExpression(clean);
  if (!expr) return null;
  const tokens = tokenizeMath(expr);
  if (!tokens || tokens.length < 2) return null;

  const hasOperatorOrSqrt = tokens.some((t) => t.type === 'op' || t.type === 'sqrt');
  if (!hasOperatorOrSqrt) return null;

  const result = evaluateTokens(tokens);
  if (result === null) return null;

  const formatted = formatIdNumber(result);
  return {
    reply: `Hasil: ${formatted}`,
    copyValue: formatCopyNumber(result),
  };
}

export function extractWeatherCity(input: string): string | null {
  const clean = input.trim();
  const hasExplicitWeatherKeyword = /\b(?:cuaca|weather|suhu|temperatur|prakiraan)\b/i.test(clean);
  const hasRainForecastQuestion =
    /\b(?:apakah|apa|bakal|akan|peluang|kemungkinan|ramalan)\b.*\bhujan\b|\bhujan\b.*\b(?:gak|nggak|tidak|kah|besok|nanti)\b|\bhujan\s*\?/i.test(
      clean
    );

  if (!hasExplicitWeatherKeyword && !hasRainForecastQuestion) {
    return null;
  }

  const stripped = clean
    .replace(
      /\b(?:cek|lihat|tolong|bagaimana|gimana|apa|apakah|bakal|akan|peluang|kemungkinan|ramalan|info|prakiraan|cuaca|weather|suhu|temperatur|udara|hujan|di|kota|daerah|hari ini|besok|nanti|sekarang|saat ini|dong|ya|kah|gak|nggak|tidak)\b/gi,
      ' '
    )
    .replace(/[?!.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped) {
    return hasExplicitWeatherKeyword ? 'Jakarta' : null;
  }

  const words = stripped.split(/\s+/).filter(Boolean);
  if (
    words.length > 3 ||
    /\b(?:wow|wah|waduh|memang|emg|disini|sini|sana|aku|saya|gue|gw|kamu|lu|lagi|sedang|tadi|banget|bgt|nih|sih|kok|deh|yaudah|kayaknya|enak|dingin|panas)\b/i.test(
      stripped
    )
  ) {
    return null;
  }

  return stripped;
}

function wmoWeatherLabel(code: number): string {
  if (code === 0) return 'Cerah';
  if (code === 1 || code === 2) return 'Cerah Berawan';
  if (code === 3) return 'Berawan';
  if (code === 45 || code === 48) return 'Berkabut';
  if (code >= 51 && code <= 57) return 'Gerimis';
  if (code >= 61 && code <= 67) return 'Hujan';
  if (code >= 80 && code <= 82) return 'Hujan Deras';
  if (code >= 95) return 'Badai Petir';
  return 'Berawan';
}

export async function fetchWeatherReport(city: string): Promise<string> {
  const cleanCity = city.trim() || 'Jakarta';
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=id&format=json`
  );
  if (!geoRes.ok) {
    throw new Error(`Gagal mencari lokasi "${cleanCity}".`);
  }
  const geo = (await geoRes.json()) as {
    results?: Array<{
      name?: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  };
  const place = geo.results?.[0];
  if (!place) {
    return `Lokasi "${cleanCity}" tidak ditemukan. Coba nama kota yang lebih spesifik.`;
  }

  const wxRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`
  );
  if (!wxRes.ok) {
    throw new Error('Gagal mengambil data cuaca Open-Meteo.');
  }
  const wx = (await wxRes.json()) as {
    current?: {
      temperature_2m?: number;
      apparent_temperature?: number;
      relative_humidity_2m?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
    daily?: {
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_probability_max?: number[];
    };
  };

  const c = wx.current;
  const d = wx.daily;
  if (!c || typeof c.temperature_2m !== 'number') {
    throw new Error('Data cuaca tidak lengkap.');
  }

  const label = wmoWeatherLabel(c.weather_code ?? 3);
  const location = [place.name, place.admin1].filter(Boolean).join(', ');
  const temp = Math.round(c.temperature_2m);
  const feels = typeof c.apparent_temperature === 'number' ? Math.round(c.apparent_temperature) : temp;
  const hum = typeof c.relative_humidity_2m === 'number' ? Math.round(c.relative_humidity_2m) : null;
  const wind = typeof c.wind_speed_10m === 'number' ? Math.round(c.wind_speed_10m) : null;
  const minT = typeof d?.temperature_2m_min?.[0] === 'number' ? Math.round(d.temperature_2m_min[0]) : null;
  const maxT = typeof d?.temperature_2m_max?.[0] === 'number' ? Math.round(d.temperature_2m_max[0]) : null;
  const rainPct =
    typeof d?.precipitation_probability_max?.[0] === 'number'
      ? Math.round(d.precipitation_probability_max[0])
      : null;

  const extras: string[] = [`Terasa ${feels}°C`];
  if (hum !== null) extras.push(`Kelembapan ${hum}%`);
  if (wind !== null) extras.push(`Angin ${wind} km/j`);
  if (minT !== null && maxT !== null) extras.push(`Rentang ${minT}–${maxT}°C`);
  if (rainPct !== null) extras.push(`Peluang hujan ${rainPct}%`);

  return `Cuaca ${location}: ${label}, ${temp}°C (${extras.join(' · ')}).`;
}
