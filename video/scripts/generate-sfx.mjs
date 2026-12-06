import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const DURATION_SEC = 65.0;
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

// Scene 1: Intro (0s - 5s)
addChime(0.15, [523.25, 659.25], 0.14, 0.08, 0.24);
addTick(1.30, 880, 0.10);

// Scene 2: Dynamic Island 2.0 (5s - 14s)
addChime(5.10, [587.33, 783.99], 0.12, 0.08, 0.22);
addChime(6.20, [659.25, 880.0], 0.11, 0.06, 0.18); // hover expand
addChime(8.87, [587.33, 783.99, 987.77], 0.12, 0.06, 0.20); // 5-tab open

// Scene 3: OS Eye Expressions Showcase (14s - 25s)
addChime(14.08, [587.33, 880.0], 0.13, 0.07, 0.22); // Charging
addTone({ startSec: 15.83, durationSec: 0.22, freqStart: 523.25, freqEnd: 392.0, gain: 0.11 }); // Battery unplug
addTone({ startSec: 17.67, durationSec: 0.14, freqStart: 440.0, gain: 0.10, type: 'triangle' }); // Battery low
addTone({ startSec: 17.85, durationSec: 0.22, freqStart: 349.23, gain: 0.10, type: 'triangle' });
addChime(19.50, [587.33, 783.99, 987.77], 0.12, 0.06, 0.18); // Wi-Fi On
addTone({ startSec: 21.33, durationSec: 0.14, freqStart: 493.88, gain: 0.11, type: 'triangle' }); // Wi-Fi Off
addTone({ startSec: 21.48, durationSec: 0.24, freqStart: 329.63, gain: 0.11, type: 'triangle' });
addChime(23.17, [659.25, 987.77], 0.12, 0.07, 0.20); // TWS Bluetooth
addTick(24.10, 820, 0.09); // Keyboard Volume

// Scene 4: Gestures + Mode Aktivitas (25s - 33s)
addChime(25.12, [698.46, 880.0], 0.12, 0.07, 0.20);
[25.95, 26.55, 27.15, 27.75, 28.35].forEach((t, i) => {
  addTick(t, 640 + i * 72, 0.075);
});
addChime(29.53, [659.25, 880.0, 1046.5], 0.12, 0.065, 0.22); // Mode Kuliah trigger

// Scene 5: Interactive AI Assistant (33s - 42s)
addTick(33.20, 760, 0.085);
addChime(34.00, [587.33, 783.99], 0.11, 0.07, 0.18);
addTick(36.07, 760, 0.085);
addChime(37.07, [659.25, 880.0], 0.11, 0.07, 0.18);
addTick(39.00, 760, 0.085);
addChime(40.00, [587.33, 783.99, 1046.5], 0.12, 0.07, 0.22);

// Scene 6: Drop Shelf 2.0 + 4 Daily Tools & Timer (42s - 51s)
addTone({ startSec: 42.35, durationSec: 0.24, freqStart: 520, freqEnd: 680, gain: 0.12 });
addChime(43.73, [698.46, 1046.5], 0.13, 0.07, 0.24); // Shelf saved
addTick(44.87, 920, 0.10); // Copy 1-klik
addTick(46.50, 780, 0.09); // Tools grid
addChime(47.67, [659.25, 987.77], 0.12, 0.06, 0.20); // Screen Color Picker copied
addChime(48.50, [783.99, 1046.5], 0.12, 0.08, 0.25); // Reminder alert

// Scene 7: Peek Guard + Local Privacy (51s - 59s)
addTone({ startSec: 52.13, durationSec: 0.14, freqStart: 587.33, gain: 0.11, type: 'triangle' });
addTone({ startSec: 52.27, durationSec: 0.24, freqStart: 440.0, gain: 0.11, type: 'triangle' });
[392.0, 493.88, 587.33].forEach((f, idx) => {
  addTone({
    startSec: 55.50 + idx * 0.03,
    durationSec: 0.55,
    freqStart: f,
    gain: 0.085,
    type: 'sine',
    pan: (idx - 1) * 0.25,
  });
});

// Scene 8: Closing (59s - 65s)
addTick(59.27, 720, 0.085);
addTick(59.57, 820, 0.085);
addTick(59.87, 920, 0.085);
addChime(60.60, [523.25, 659.25, 783.99, 1046.5], 0.11, 0.09, 0.48);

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
