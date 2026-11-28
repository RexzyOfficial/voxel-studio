// Orchestrator. Usage: node scripts/build.mjs check|all [--draft] [--timing=even|whisper] [--scale=0.5]
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {SFX_TYPES, MUSIC_MOODS} from './make_sfx.mjs';

const [cmd = 'all', ...rest] = process.argv.slice(2);
const flags = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const run = (c, a, opts = {}) => { console.log(`\n$ ${c} ${a.join(' ')}`); const r = spawnSync(c, a, {stdio: 'inherit', ...opts}); if (r.status !== 0) { console.error(`✗ failed: ${c}`); process.exit(r.status ?? 1); } };

function check() {
  const errs = [], warns = [];
  if (!fs.existsSync('video.json')) { console.error('✗ video.json not found'); process.exit(1); }
  const v = JSON.parse(fs.readFileSync('video.json', 'utf8'));
  if (!v.meta?.voiceover) errs.push('meta.voiceover missing');
  else if (!fs.existsSync(`public/${v.meta.voiceover}`)) errs.push(`voiceover file public/${v.meta.voiceover} not found (upload it to the public/ folder)`);
  if (!v.scenes?.length) errs.push('no scenes');
  const chars = v.characters ?? {};
  const PROPS = fs.readFileSync('src/props.tsx', 'utf8').match(/REGISTRY[^{]*\{([\s\S]*?)\};/)?.[1] ?? '';
  (v.scenes ?? []).forEach((s, i) => {
    const tag = `scene ${i + 1} (${s.id})`;
    if (!s.id) errs.push(`scene ${i + 1}: id missing`);
    if (!s.narration?.trim()) errs.push(`${tag}: narration empty`);
    if (!s.set?.type) errs.push(`${tag}: set.type missing`);
    for (const a of s.actors ?? []) if (!chars[a.who]) errs.push(`${tag}: actor "${a.who}" is not defined in characters`);
    for (const p of s.props ?? []) if (!new RegExp(`\\b${p.type}\\b`).test(PROPS)) warns.push(`${tag}: unknown prop type "${p.type}" (ignored)`);
    for (const c of s.sfx ?? []) if (!SFX_TYPES.includes(c.type)) errs.push(`${tag}: unknown sfx "${c.type}". Available: ${SFX_TYPES.join(', ')}`);
    const f = s.camera?.focus;
    if (f && !Array.isArray(f) && !(s.actors ?? []).some((a) => a.who === f.actor)) warns.push(`${tag}: camera focus actor "${f.actor}" is not in this scene`);
  });
  const mood = v.meta?.music?.mood;
  if (mood && mood !== 'none' && mood !== 'file' && !MUSIC_MOODS.includes(mood)) errs.push(`unknown music mood "${mood}". Available: ${MUSIC_MOODS.join(', ')}`);
  warns.forEach((w) => console.warn('! ' + w));
  if (errs.length) { errs.forEach((e) => console.error('✗ ' + e)); process.exit(1); }
  console.log(`✓ video.json OK (${v.scenes.length} scenes, ${Object.keys(chars).length} characters)`);
}

function all() {
  check();
  const v = JSON.parse(fs.readFileSync('video.json', 'utf8'));
  const timing = flags.timing || v.meta.timing || 'whisper';
  fs.mkdirSync('build', {recursive: true});
  if (timing === 'whisper' && !fs.existsSync('build/words.json')) {
    const r = spawnSync('python3', ['scripts/transcribe.py', `public/${v.meta.voiceover}`, v.meta.language || 'id', 'build/words.json'], {stdio: 'inherit'});
    if (r.status !== 0) console.warn('! transcription failed; falling back to even timing (subtitles will be less precise)');
  }
  run('node', ['scripts/align.mjs', `--mode=${timing}`]);
  run('node', ['scripts/make_sfx.mjs']);
  const out = flags.draft ? 'out/video-draft.mp4' : 'out/video.mp4';
  const args = ['remotion', 'render', 'src/index.ts', 'Main', out, '--codec=h264', '--crf=' + (flags.draft ? '28' : '18')];
  if (flags.draft) args.push('--scale=0.5');
  else if (flags.scale) args.push(`--scale=${flags.scale}`);
  if (flags.browser) args.push(`--browser-executable=${flags.browser}`);
  if (process.env.REMOTION_CONCURRENCY) args.push(`--concurrency=${process.env.REMOTION_CONCURRENCY}`);
  fs.mkdirSync('out', {recursive: true});
  run('npx', args);
  console.log(`\n✓ done: ${out} and out/subtitles.srt`);
}

if (cmd === 'check') check();
else if (cmd === 'all') all();
else { console.error('usage: build.mjs check|all [--draft]'); process.exit(1); }
