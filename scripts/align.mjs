// Align the script (video.json) to the voiceover timing and produce public/timing.json + out/subtitles.srt.
// Usage: node scripts/align.mjs [--mode=whisper|even] [--words=build/words.json]
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

export const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

export function parseNarration(text) {
  const out = [];
  let state = false;
  for (const raw of text.trim().split(/\s+/)) {
    if (!raw) continue;
    const s = raw.startsWith('*');
    const core = raw.replace(/[.,!?;:…"”'’)]+$/, '');
    const e = core.endsWith('*');
    const emph = state || s;
    if (s && !e) state = true;
    if (e) state = false;
    const display = raw.replace(/\*/g, '');
    out.push({text: display, norm: norm(display), emph, endPunct: (display.match(/[.,!?;:…]+$/) || [''])[0]});
  }
  return out;
}

function lev(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({length: m + 1}, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
export function similar(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4) {
    if (a.startsWith(b) || b.startsWith(a)) return true;
    return 1 - lev(a, b) / Math.max(a.length, b.length) >= 0.72;
  }
  return false;
}

/** LCS-style alignment: returns array (len = script tokens) of matched whisper index or -1. */
export function alignTokens(script, heard) {
  const n = script.length, m = heard.length;
  const dp = Array.from({length: n + 1}, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    dp[i][j] = similar(script[i].norm, heard[j].norm) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const map = Array(n).fill(-1);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (similar(script[i].norm, heard[j].norm) && dp[i][j] === dp[i + 1][j + 1] + 1) { map[i] = j; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return map;
}

/** Give every script token a start/end time. */
export function timeTokens(tokens, heard, duration) {
  const n = tokens.length;
  const start = Array(n).fill(null), end = Array(n).fill(null);
  let matched = 0;
  if (heard && heard.length) {
    const map = alignTokens(tokens, heard);
    map.forEach((j, i) => { if (j >= 0) { start[i] = heard[j].start; end[i] = heard[j].end; matched++; } });
  }
  const weight = (i) => Math.max(2, tokens[i].norm.length);
  // fill gaps by weighted interpolation between anchors
  let i = 0;
  while (i < n) {
    if (start[i] !== null) { i++; continue; }
    let k = i;
    while (k < n && start[k] === null) k++;
    const t0 = i === 0 ? (matched ? 0 : 0) : end[i - 1];
    const t1 = k === n ? duration : start[k];
    const total = Array.from({length: k - i}, (_, x) => weight(i + x)).reduce((a, b) => a + b, 0);
    let acc = t0;
    for (let x = i; x < k; x++) {
      const w = weight(x) / total * Math.max(0.05 * (k - i), t1 - t0);
      start[x] = acc; end[x] = acc + w; acc += w;
    }
    i = k;
  }
  return {start, end, matched};
}

export function makeChunks(tokens, start, end, maxWords = 3, maxChars = 20) {
  const chunks = [];
  let cur = [];
  const flush = () => { if (cur.length) { chunks.push(cur); cur = []; } };
  tokens.forEach((t, idx) => {
    const chars = cur.reduce((a, c) => a + tokens[c].text.length + 1, 0) + t.text.length;
    if (cur.length && (cur.length >= maxWords || chars > maxChars)) flush();
    cur.push(idx);
    if (/[.!?…]$/.test(t.endPunct) || (/[,;:]$/.test(t.endPunct) && cur.length >= 2)) flush();
  });
  flush();
  return chunks.map((idxs, ci) => ({
    start: start[idxs[0]],
    end: ci + 1 < chunks.length ? start[chunks[ci + 1][0]] : end[idxs[idxs.length - 1]] + 0.35,
    words: idxs.map((k) => ({text: tokens[k].text, emph: tokens[k].emph, start: start[k], end: end[k]})),
  }));
}

function ffprobeDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], {encoding: 'utf8'});
  const d = parseFloat(r.stdout);
  return Number.isFinite(d) ? d : null;
}

const srtTime = (t) => {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, x = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(x).padStart(3, '0')}`;
};

export function buildTiming(video, heard, duration, mode) {
  const tail = video.meta.tailSeconds ?? 0.6;
  const sub = video.meta.subtitles ?? {};
  const all = [];
  video.scenes.forEach((sc, si) => parseNarration(sc.narration).forEach((t) => all.push({...t, si})));
  const {start, end, matched} = timeTokens(all, mode === 'whisper' ? heard : null, duration);

  const sceneStarts = [];
  for (let si = 0; si < video.scenes.length; si++) {
    const first = all.findIndex((t) => t.si === si);
    if (si === 0 || first < 0) { sceneStarts.push(si === 0 ? 0 : sceneStarts[si - 1] + 1); continue; }
    const prevLast = all.map((t, i) => (t.si === si - 1 ? i : -1)).filter((i) => i >= 0).pop();
    let s = start[first] - 0.08;
    if (prevLast !== undefined) s = Math.max(s, end[prevLast] - 0.05);
    sceneStarts.push(Math.max(s, sceneStarts[si - 1] + 0.8));
  }
  const total = Math.max(duration + tail, sceneStarts[sceneStarts.length - 1] + 1);
  const scenes = video.scenes.map((sc, si) => {
    const idxs = all.map((t, i) => (t.si === si ? i : -1)).filter((i) => i >= 0);
    const sStart = sceneStarts[si];
    const sEnd = si + 1 < video.scenes.length ? sceneStarts[si + 1] : total;
    const chunks = makeChunks(idxs.map((i) => all[i]), idxs.map((i) => start[i]), idxs.map((i) => end[i]), sub.maxWords ?? 3, sub.maxChars ?? 20)
      .map((c) => ({...c, end: Math.min(c.end, sEnd)}));
    return {id: sc.id, start: sStart, end: sEnd, chunks};
  });

  // SFX cues
  const sfx = video.meta.sfx ?? {};
  const cues = [];
  if (sfx.enabled !== false) {
    const cutSound = sfx.cutSound === undefined ? 'whoosh' : sfx.cutSound;
    const empSound = sfx.emphasisSound === undefined ? 'pop' : sfx.emphasisSound;
    scenes.forEach((s, si) => {
      if (si > 0 && cutSound) cues.push({t: Math.max(0, s.start - 0.06), type: cutSound, gain: 0.55});
      const sc = video.scenes[si];
      const words = s.chunks.flatMap((c) => c.words);
      if (empSound) words.filter((w) => w.emph).forEach((w) => cues.push({t: w.start, type: empSound, gain: 0.35}));
      for (const c of sc.sfx ?? []) {
        const g = c.gain ?? 0.8;
        if (c.at === 'start') cues.push({t: s.start + 0.05, type: c.type, gain: g});
        else if (c.at === 'end') cues.push({t: Math.max(s.start, s.end - 0.6), type: c.type, gain: g});
        else if (c.at === 'emphasis') words.filter((w) => w.emph).forEach((w) => cues.push({t: w.start, type: c.type, gain: g}));
        else if (typeof c.at === 'number') cues.push({t: s.start + c.at * (s.end - s.start), type: c.type, gain: g});
        else if (typeof c.at === 'string' && c.at.startsWith('word:')) {
          const q = norm(c.at.slice(5));
          const w = words.find((x) => similar(norm(x.text), q));
          if (w) cues.push({t: w.start, type: c.type, gain: g});
        }
      }
    });
    cues.sort((a, b) => a.t - b.t);
  }
  return {totalSeconds: total, scenes, cues, mode: `${mode} (matched ${matched}/${all.length} words)`};
}

export function toSrt(timing) {
  let n = 1; let out = '';
  for (const s of timing.scenes) for (const c of s.chunks) {
    out += `${n++}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.words.map((w) => w.text).join(' ')}\n\n`;
  }
  return out;
}

async function main() {
  const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const video = JSON.parse(fs.readFileSync('video.json', 'utf8'));
  const audioPath = path.join('public', video.meta.voiceover);
  let duration = fs.existsSync(audioPath) ? ffprobeDuration(audioPath) : null;
  let heard = null;
  let mode = args.mode || video.meta.timing || 'whisper';
  const wordsPath = args.words || 'build/words.json';
  if (mode === 'whisper') {
    if (fs.existsSync(wordsPath)) {
      const j = JSON.parse(fs.readFileSync(wordsPath, 'utf8'));
      heard = j.words.map((w) => ({...w, norm: norm(w.text)}));
      duration = duration ?? j.duration;
    } else {
      console.warn(`! ${wordsPath} not found; falling back to even timing`);
      mode = 'even';
    }
  }
  if (!duration) { console.error('Cannot determine voiceover duration (is ffprobe installed and the file in public/?)'); process.exit(1); }
  const timing = buildTiming(video, heard, duration, mode);
  fs.mkdirSync('public', {recursive: true});
  fs.mkdirSync('out', {recursive: true});
  fs.writeFileSync('public/timing.json', JSON.stringify(timing, null, 1));
  fs.writeFileSync('out/subtitles.srt', toSrt(timing));
  console.log(`timing: ${timing.mode}; ${timing.scenes.length} scenes; ${timing.totalSeconds.toFixed(1)}s; ${timing.cues.length} sfx cues`);
  timing.scenes.forEach((s) => console.log(`  ${s.id}: ${s.start.toFixed(2)}-${s.end.toFixed(2)}s, ${s.chunks.length} chunks`));
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('align.mjs')) main();
