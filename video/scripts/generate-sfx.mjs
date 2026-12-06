import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const DURATION_SEC = 32.0;
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SEC);
const left = new Float32Array(TOTAL_SAMPLES);
const right = new Float32Array(TOTAL_SAMPLES);

function addTone({
  startSec,
  durationSec,
  freqStart,
  freqEnd = freqStart,
  gain = 0.14,
  type = 'sine',
  pan = 0,
}) {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const len = Math.floor(durationSec * SAMPLE_RATE);
  const attackSamples = Math.max(1, Math.floor(0.012 * SAMPLE_RATE));
  const gainL = gain * Math.min(1, 1 - pan * 0.35);
  const gainR = gain * Math.min(1, 1 + pan * 0.35);

  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= TOTAL_SAMPLES) break;

    const tNorm = i / len;
    const freq = freqStart + (freqEnd - freqStart) * tNorm;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;

    let osc = 0;
    if (type === 'triangle') {
      const p = (phase / (2 * Math.PI)) % 1;
      osc = 4 * Math.abs(p - 0.5) - 1;
    } else {
      osc = Math.sin(phase);
    }

    const attack = i < attackSamples ? i / attackSamples : 1;
    const decay = Math.exp(-5.2 * tNorm);
    const env = attack * decay * (1 - Math.pow(tNorm, 6));
    const sample = osc * env;

    left[idx] += sample * gainL;
    right[idx] += sample * gainR;
  }
}

function addTick(startSec, freq = 820, gain = 0.09) {
  addTone({
    startSec,
    durationSec: 0.045,
    freqStart: freq,
    freqEnd: freq * 0.88,
    gain,
    type: 'sine',
  });
}

function addChime(startSec, notes, gain = 0.12, stepSec = 0.075, durSec = 0.19) {
  notes.forEach((f, idx) => {
    addTone({
      startSec: startSec + idx * stepSec,
      durationSec: durSec,
      freqStart: f,
      gain,
      type: 'sine',
      pan: idx % 2 === 0 ? -0.15 : 0.15,
    });
  });
}

// 0.15s: intro logo pop chime (523 Hz -> 659 Hz)
addChime(0.15, [523.25, 659.25], 0.14, 0.08, 0.24);
// 1.30s: notch lock click (880 Hz soft tick)
addTick(1.30, 880, 0.10);

// 4.10s: media active chime (587 Hz -> 784 Hz)
addChime(4.10, [587.33, 783.99], 0.13, 0.08, 0.22);
// 6.20s: source switch tick (740 Hz)
addTick(6.20, 740, 0.11);
// 7.80s: notch drawer expand click (660 Hz -> 880 Hz)
addChime(7.80, [659.25, 880.0], 0.12, 0.06, 0.18);
// 9.60s: notch drawer fold tick (520 Hz)
addTick(9.60, 520, 0.09);

// 10.10s: hand detect visor chime (698 Hz -> 880 Hz)
addChime(10.10, [698.46, 880.0], 0.13, 0.07, 0.20);
// 11.20s..12.80s: 5 gentle ascending micro-ticks during volume sweep (42% -> 78%)
[11.20, 11.60, 12.00, 12.40, 12.80].forEach((t, i) => {
  addTick(t, 640 + i * 75, 0.075);
});
// 13.40s: gesture list confirm chime (784 Hz)
addChime(13.40, [783.99, 987.77], 0.11, 0.07, 0.20);

// 16.50s & 17.20s: timer preset 15m & Mulai soft UI clicks
addTick(16.50, 780, 0.10);
addTick(17.20, 880, 0.10);
// 17.45s: timer start chime (659 Hz -> 880 Hz)
addChime(17.45, [659.25, 880.0], 0.13, 0.07, 0.22);

// 19.10s: drag-hover rise tone (LEPAS UNTUK SIMPAN, 520 Hz -> 680 Hz)
addTone({
  startSec: 19.10,
  durationSec: 0.24,
  freqStart: 520,
  freqEnd: 680,
  gain: 0.13,
  type: 'sine',
});
// 19.75s: drop-shelf save chime (698 Hz -> 1046 Hz)
addChime(19.75, [698.46, 1046.5], 0.14, 0.07, 0.25);

// 21.40s: Peek Guard double-tone alert (587 Hz -> 440 Hz triangle, gentle)
addTone({
  startSec: 21.40,
  durationSec: 0.14,
  freqStart: 587.33,
  gain: 0.11,
  type: 'triangle',
});
addTone({
  startSec: 21.52,
  durationSec: 0.24,
  freqStart: 440.0,
  gain: 0.11,
  type: 'triangle',
});

// 24.00s: Lampu Layar warm shimmer triad (392 Hz + 494 Hz + 587 Hz soft swell)
[392.0, 493.88, 587.33].forEach((f, idx) => {
  addTone({
    startSec: 24.00 + idx * 0.03,
    durationSec: 0.55,
    freqStart: f,
    gain: 0.085,
    type: 'sine',
    pan: (idx - 1) * 0.25,
  });
});

// 26.30s, 26.60s, 26.90s: 3 subtle staggered pill ticks
addTick(26.30, 720, 0.085);
addTick(26.60, 820, 0.085);
addTick(26.90, 920, 0.085);

// 27.80s: final closing resolve chord (523 Hz -> 659 Hz -> 784 Hz -> 1046 Hz)
addChime(27.80, [523.25, 659.25, 783.99, 1046.5], 0.11, 0.09, 0.45);

// Soft limiter + encode 16-bit PCM WAV
const numChannels = 2;
const bitsPerSample = 16;
const byteRate = (SAMPLE_RATE * numChannels * bitsPerSample) / 8;
const blockAlign = (numChannels * bitsPerSample) / 8;
const dataSize = TOTAL_SAMPLES * blockAlign;
const buffer = Buffer.alloc(44 + dataSize);

buffer.write('RIFF', 0);
buffer.writeUInt32LE(36 + dataSize, 4);
buffer.write('WAVE', 8);
buffer.write('fmt ', 12);
buffer.writeUInt32LE(16, 16);
buffer.writeUInt16LE(1, 20);
buffer.writeUInt16LE(numChannels, 22);
buffer.writeUInt32LE(SAMPLE_RATE, 24);
buffer.writeUInt32LE(byteRate, 28);
buffer.writeUInt16LE(blockAlign, 32);
buffer.writeUInt16LE(bitsPerSample, 34);
buffer.write('data', 36);
buffer.writeUInt32LE(dataSize, 40);

let offset = 44;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const l = Math.max(-0.92, Math.min(0.92, left[i]));
  const r = Math.max(-0.92, Math.min(0.92, right[i]));
  buffer.writeInt16LE(Math.round(l * 32767), offset);
  buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
  offset += 4;
}

const outPath = path.resolve('D:/Gestry/video/public/sfx-track.wav');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, buffer);
console.log(`Generated ${outPath} (${(buffer.length / (1024 * 1024)).toFixed(2)} MB)`);
