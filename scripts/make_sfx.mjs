// Procedural SFX + music synthesis (no downloads, no licensing). Writes public/sfx/*.wav and public/music.wav.
// Only generates what video.json / timing.json actually use.
import fs from 'node:fs';
import path from 'node:path';

const SR = 44100;
let seed = 12345;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const noise = () => rand() * 2 - 1;
const TAU = Math.PI * 2;
const buf = (sec) => new Float32Array(Math.max(1, Math.floor(sec * SR)));
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

function lowpass(x, fc) { const a = Math.exp(-TAU * fc / SR); let y = 0; for (let i = 0; i < x.length; i++) { y = (1 - a) * x[i] + a * y; x[i] = y; } return x; }
function highpass(x, fc) { const a = Math.exp(-TAU * fc / SR); let y = 0, p = 0; for (let i = 0; i < x.length; i++) { y = a * (y + x[i] - p); p = x[i]; x[i] = y; } return x; }
function normalize(x, peak = 0.9) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; }
function fadeEnds(x, ms = 8) { const n = Math.floor(SR * ms / 1000); for (let i = 0; i < n && i < x.length; i++) { const g = i / n; x[i] *= g; x[x.length - 1 - i] *= g; } return x; }

const S = {
  whoosh() { const x = buf(0.6); for (let i = 0; i < x.length; i++) { const t = i / SR, u = t / 0.6; x[i] = noise() * Math.sin(Math.PI * u) ** 1.5; } lowpass(x, 5000); highpass(x, 400); return x; },
  whoosh_short() { const x = buf(0.3); for (let i = 0; i < x.length; i++) { const u = i / x.length; x[i] = noise() * Math.sin(Math.PI * u) ** 1.2; } lowpass(x, 6000); highpass(x, 600); return x; },
  pop() { const x = buf(0.14); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += TAU * (900 * Math.exp(-t * 38) + 160) / SR; x[i] = Math.sin(ph) * env(t, 0.002, 0.03); } return x; },
  ding() { const x = buf(1.0); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = (Math.sin(TAU * 1318 * t) + 0.4 * Math.sin(TAU * 2637 * t) + 0.15 * Math.sin(TAU * 3951 * t)) * env(t, 0.002, 0.28); } return x; },
  thud() { const x = buf(0.5); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += TAU * (110 * Math.exp(-t * 9) + 38) / SR; x[i] = Math.sin(ph) * env(t, 0.003, 0.11) + noise() * 0.25 * env(t, 0.001, 0.01); } return lowpass(x, 600); },
  boom() { const x = buf(1.6); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += TAU * (70 * Math.exp(-t * 2.2) + 34) / SR; x[i] = Math.sin(ph) * env(t, 0.01, 0.45) + noise() * 0.12 * env(t, 0.002, 0.1); } return lowpass(x, 400); },
  sparkle() { const x = buf(0.9); for (let k = 0; k < 9; k++) { const f = 1800 + rand() * 3200, st = k * 0.055; for (let i = Math.floor(st * SR); i < x.length; i++) { const t = i / SR - st; x[i] += Math.sin(TAU * f * t) * env(t, 0.002, 0.09) * 0.35; } } return x; },
  erase() { const x = buf(0.7); for (let i = 0; i < x.length; i++) { const t = i / SR; const rub = 0.5 + 0.5 * Math.sin(TAU * 11 * t); x[i] = noise() * rub * Math.sin(Math.PI * t / 0.7) ** 0.6; } lowpass(x, 3500); highpass(x, 900); return x; },
  riser() { const x = buf(1.8); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, u = t / 1.8; ph += TAU * (200 + 1800 * u * u) / SR; x[i] = (Math.sin(ph) * 0.5 + noise() * 0.3 * u) * u; } return x; },
  sting() { const x = buf(1.4); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = (Math.sin(TAU * 98 * t) + Math.sin(TAU * 103.8 * t) + 0.5 * Math.sin(TAU * 196 * t) + 0.3 * Math.sin(TAU * 277 * t)) * env(t, 0.01, 0.5) * 0.5; } return x; },
  boing() { const x = buf(0.6); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += TAU * (320 + 140 * Math.sin(TAU * 9 * t) * Math.exp(-t * 5)) / SR; x[i] = Math.sin(ph) * env(t, 0.004, 0.2); } return x; },
  click() { const x = buf(0.06); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = noise() * env(t, 0.0005, 0.008); } return highpass(x, 1500); },
  step() { const x = buf(0.16); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = (noise() * 0.6 + Math.sin(TAU * 90 * t)) * env(t, 0.001, 0.025); } return lowpass(x, 900); },
  glitch() { const x = buf(0.5); let held = 0; for (let i = 0; i < x.length; i++) { if (i % 90 === 0 && rand() > 0.4) held = noise(); const t = i / SR; x[i] = held * (rand() > 0.15 ? 1 : 0) * Math.exp(-t * 3); } return x; },
  heartbeat() { const x = buf(1.0); for (const st of [0, 0.22]) for (let i = Math.floor(st * SR); i < x.length; i++) { const t = i / SR - st; x[i] += Math.sin(TAU * 55 * t) * env(t, 0.004, 0.07); } return lowpass(x, 300); },
  magic() { const x = buf(1.2); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += TAU * (500 + 2500 * Math.min(1, t / 0.8)) / SR; x[i] = Math.sin(ph) * Math.sin(Math.PI * Math.min(1, t / 1.2)) * 0.5 + noise() * 0.05 * Math.sin(Math.PI * t / 1.2); } return x; },
  laugh_pop() { const x = buf(0.35); for (let k = 0; k < 3; k++) { const st = k * 0.1; let ph = 0; for (let i = Math.floor(st * SR); i < x.length; i++) { const t = i / SR - st; ph += TAU * (500 - k * 40 + 120 * Math.exp(-t * 20)) / SR; x[i] += Math.sin(ph) * env(t, 0.003, 0.04); } } return x; },
};

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
function addNote(x, t0, f, dur, amp, kind) {
  const N = x.length;
  const s0 = Math.floor(t0 * SR), n = Math.floor((dur + 1.2) * SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR; const idx = (s0 + i) % N; // wrap-around => seamless loop
    let v;
    if (kind === 'pad') v = (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.003 * t) + 0.25 * Math.sin(TAU * f * 2 * t)) * Math.min(1, t / 1.0) * (t < dur ? 1 : Math.exp(-(t - dur) / 0.45));
    else if (kind === 'marimba') v = (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 14)) * env(t, 0.002, 0.18);
    else v = (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 3 * t) + 0.12 * Math.sin(TAU * f * 5 * t)) * env(t, 0.002, 0.55); // box
    x[idx] += v * amp;
  }
}

const MUSIC = {
  ambient_pad() { const L = 16, x = buf(L); const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; chords.forEach((c, i) => { c.forEach((n) => addNote(x, i * 4, NOTE(n), 4.2, 0.16, 'pad')); addNote(x, i * 4, NOTE(c[0] - 12), 4.2, 0.14, 'pad'); }); return lowpass(x, 1800); },
  tense_drone() { const L = 16, x = buf(L); for (let i = 0; i < x.length; i++) { const t = i / SR; const trem = 0.65 + 0.35 * Math.sin(TAU * 0.25 * t); x[i] = (Math.sin(TAU * 55 * t) + 0.6 * Math.sin(TAU * 57 * t) + 0.35 * Math.sin(TAU * 110 * t)) * trem * 0.3; } [2.0, 6.5, 9.2, 13.4].forEach((t0, k) => addNote(x, t0, NOTE(81 + (k % 2) * 3), 0.1, 0.08, 'box')); return lowpass(x, 1200); },
  playful_marimba() { const L = 16, x = buf(L); const scale = [60, 62, 64, 67, 69, 72]; const beat = 60 / 110; let r = 7; const rr = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; }; for (let b = 0; b < Math.floor(L / beat); b++) { if (b % 2 === 0 || rr() > 0.5) addNote(x, b * beat, NOTE(scale[Math.floor(rr() * scale.length)]), 0.2, 0.22, 'marimba'); if (b % 4 === 0) addNote(x, b * beat, NOTE(48), 0.3, 0.3, 'marimba'); } return x; },
  music_box() { const L = 16, x = buf(L); const scale = [69, 72, 76, 74, 72, 69, 67, 69]; scale.forEach((n, i) => addNote(x, i * 2, NOTE(n + 12), 1.5, 0.2, 'box')); [57, 53, 55, 52].forEach((n, i) => addNote(x, i * 4, NOTE(n), 3, 0.12, 'pad')); return lowpass(x, 5000); },
};

function writeWav(file, x) {
  const n = x.length; const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, b);
}

export const SFX_TYPES = Object.keys(S);
export const MUSIC_MOODS = Object.keys(MUSIC);

function main() {
  const video = JSON.parse(fs.readFileSync('video.json', 'utf8'));
  const timing = fs.existsSync('public/timing.json') ? JSON.parse(fs.readFileSync('public/timing.json', 'utf8')) : {cues: []};
  const used = new Set(timing.cues.map((c) => c.type));
  for (const sc of video.scenes) for (const c of sc.sfx ?? []) used.add(c.type);
  let made = 0;
  for (const t of used) {
    if (!S[t]) { console.warn(`! unknown sfx type "${t}" (available: ${SFX_TYPES.join(', ')})`); continue; }
    seed = 12345;
    writeWav(`public/sfx/${t}.wav`, fadeEnds(normalize(S[t](), 0.85)));
    made++;
  }
  const mood = video.meta.music?.mood ?? 'none';
  if (MUSIC[mood]) { seed = 777; writeWav('public/music.wav', normalize(MUSIC[mood](), 0.7)); made++; }
  else if (mood !== 'none' && mood !== 'file') console.warn(`! unknown music mood "${mood}" (available: ${MUSIC_MOODS.join(', ')}, none, file)`);
  console.log(`audio: generated ${made} files (${[...used].join(', ') || 'no sfx'}; music=${mood})`);
}

if (process.argv[1]?.endsWith('make_sfx.mjs')) main();
