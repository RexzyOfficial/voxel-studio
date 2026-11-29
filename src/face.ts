import * as THREE from 'three';
import type {CharacterSpec, Expression} from './types';

const cache = new Map<string, THREE.CanvasTexture>();
const INK = '#1B1020';
const LINE = '#6B3A1E';

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function eyeAt(ctx: CanvasRenderingContext2D, cx: number, cy: number, kind: string, expr: Expression) {
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  if (expr === 'closed_smile' || expr === 'laugh') {
    ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy + 10, 18, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); return;
  }
  if (expr === 'scared') {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill(); return;
  }
  if (expr === 'smug') { ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx - 20, cy + 4); ctx.lineTo(cx + 20, cy + 4); ctx.stroke(); return; }
  if (expr === 'angry') { rr(ctx, cx - 11, cy - 10, 22, 30, 6); ctx.fill(); return; }
  const big = expr === 'surprised' ? 1.3 : 1;
  if (kind === 'rect') { rr(ctx, cx - 16 * big, cy - 28 * big, 32 * big, 56 * big, 8); ctx.fill(); }
  else if (kind === 'dot') { ctx.beginPath(); ctx.arc(cx, cy, 9 * big, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(cx, cy, 11 * big, 20 * big, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 3, cy - 8 * big, 3.2, 0, Math.PI * 2); ctx.fill();
}

function drawFace(ctx: CanvasRenderingContext2D, spec: CharacterSpec, expr: Expression, mouthOpen: boolean, blink = false) {
  const S = 256;
  const age = spec.face?.age ?? 'kid';
  ctx.fillStyle = spec.skin; ctx.fillRect(0, 0, S, S);
  const ex = 62, ey = 118;

  // brows
  ctx.lineCap = 'round'; ctx.lineWidth = age === 'old' ? 11 : 7;
  ctx.strokeStyle = age === 'old' ? '#F1EDD8' : INK;
  const browY = expr === 'surprised' ? 70 : expr === 'scared' ? 72 : 84;
  const tilt = expr === 'angry' ? -14 : expr === 'sad' ? 14 : 0;
  if (age !== 'kid' || expr === 'angry' || expr === 'sad' || expr === 'surprised' || expr === 'scared' || expr === 'smug') {
    ctx.beginPath(); ctx.moveTo(S / 2 - ex - 22, browY + tilt); ctx.lineTo(S / 2 - ex + 22, browY - tilt); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S / 2 + ex - 22, browY - tilt); ctx.lineTo(S / 2 + ex + 22, browY + tilt); ctx.stroke();
  } else if (spec.face?.eyes !== 'dot') {
    ctx.lineWidth = 6; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(S / 2 - ex - 18, browY + 2); ctx.lineTo(S / 2 - ex + 18, browY - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S / 2 + ex - 18, browY - 2); ctx.lineTo(S / 2 + ex + 18, browY + 2); ctx.stroke();
  }

  // eyes
  const kind = spec.face?.eyes ?? (age === 'old' ? 'rect' : 'oval');
  const eyeExpr: Expression = blink && !['scared', 'closed_smile', 'laugh', 'smug'].includes(expr) ? 'smug' : expr;
  eyeAt(ctx, S / 2 - ex, ey, kind, eyeExpr);
  eyeAt(ctx, S / 2 + ex, ey, kind, eyeExpr);

  // age details
  if (age === 'old') {
    ctx.strokeStyle = LINE; ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(78 + i * 4, 40 + i * 12); ctx.quadraticCurveTo(128, 30 + i * 12, 178 - i * 4, 40 + i * 12); ctx.stroke(); }
    ctx.lineWidth = 4;
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
      const bx = S / 2 + sx * (ex + 34); const by = ey + i * 9 - 8;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + sx * 14, by - 4 + i * 4); ctx.stroke();
    }
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(S / 2 - ex + 4, 165); ctx.quadraticCurveTo(S / 2 - ex + 14, 195, S / 2 - ex + 2, 215); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S / 2 + ex - 4, 165); ctx.quadraticCurveTo(S / 2 + ex - 14, 195, S / 2 + ex - 2, 215); ctx.stroke();
  }
  if (spec.accessories?.includes('beard')) {
    ctx.fillStyle = '#F1EDD8'; rr(ctx, S / 2 - 40, 158, 38, 14, 6); ctx.fill(); rr(ctx, S / 2 + 2, 158, 38, 14, 6); ctx.fill();
  }

  // blush
  if (spec.face?.blush ?? age === 'kid') {
    ctx.fillStyle = 'rgba(255,120,120,0.5)';
    ctx.beginPath(); ctx.ellipse(46, 160, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(S - 46, 160, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
  }

  // mouth
  const my = 188;
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const open = mouthOpen || expr === 'talk';
  if (expr === 'happy' || expr === 'laugh') {
    ctx.fillStyle = '#D6252E'; ctx.beginPath(); ctx.moveTo(S / 2 - 30, my - 8); ctx.quadraticCurveTo(S / 2, my + 4, S / 2 + 30, my - 8);
    ctx.quadraticCurveTo(S / 2, my + 44, S / 2 - 30, my - 8); ctx.fill();
    ctx.fillStyle = '#FF7B7B'; ctx.beginPath(); ctx.ellipse(S / 2, my + 18, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (expr === 'surprised' || expr === 'scared') {
    ctx.fillStyle = '#7A1020'; ctx.beginPath(); ctx.ellipse(S / 2, my + 6, expr === 'scared' ? 22 : 13, expr === 'scared' ? 24 : 18, 0, 0, Math.PI * 2); ctx.fill();
  } else if (expr === 'sad' || expr === 'angry') {
    ctx.beginPath(); ctx.arc(S / 2, my + 24, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else if (expr === 'smug') {
    ctx.beginPath(); ctx.moveTo(S / 2 - 24, my + 4); ctx.quadraticCurveTo(S / 2 + 4, my + 16, S / 2 + 28, my - 6); ctx.stroke();
  } else if (expr === 'blank') {
    ctx.beginPath(); ctx.moveTo(S / 2 - 16, my + 4); ctx.lineTo(S / 2 + 16, my + 4); ctx.stroke();
  } else if (open) {
    ctx.fillStyle = '#C8202E'; ctx.beginPath(); ctx.ellipse(S / 2, my + 4, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(S / 2, my - 8, 20, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
  }
}

export function faceTexture(name: string, spec: CharacterSpec, expr: Expression, mouthOpen: boolean, blink = false): THREE.CanvasTexture {
  const key = `${name}|${expr}|${mouthOpen ? 1 : 0}|${blink ? 1 : 0}|${JSON.stringify(spec.face ?? {})}|${spec.skin}|${(spec.accessories ?? []).join(',')}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  drawFace(ctx, spec, expr, mouthOpen, blink);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

export function paperTexture(title: string, lines: string[], accent = '#2A3FA0'): THREE.CanvasTexture {
  const key = `paper|${title}|${lines.join('|')}|${accent}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 512, H = 360;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F6EAD8'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,150,200,0.45)'; ctx.lineWidth = 2;
  for (let y = 90; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(210,60,60,0.7)'; ctx.beginPath(); ctx.moveTo(56, 0); ctx.lineTo(56, H); ctx.stroke();
  ctx.fillStyle = accent; ctx.font = 'bold 34px sans-serif'; ctx.fillText(title, 70, 52);
  ctx.fillStyle = '#222'; ctx.font = '30px sans-serif';
  lines.slice(0, 6).forEach((l, i) => ctx.fillText(l, 70, 118 + i * 38));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

export function checkerTexture(a: string, b: string, tiles: number, seed = 1): THREE.CanvasTexture {
  const key = `chk|${a}|${b}|${tiles}|${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const N = 16, px = 16;
  const canvas = document.createElement('canvas'); canvas.width = N * px; canvas.height = N * px;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = a; ctx.fillRect(0, 0, N * px, N * px);
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  ctx.fillStyle = b;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (rnd() > 0.55) ctx.fillRect(x * px, y * px, px, px);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.repeat.set(tiles, tiles);
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

export function plankTexture(a: string, b: string, rep: [number, number]): THREE.CanvasTexture {
  const key = `plank|${a}|${b}|${rep}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? a : b; ctx.fillRect(0, i * 32, 256, 32); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, i * 32, 256, 2); }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep[0], rep[1]); tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}
