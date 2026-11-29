import type {ActorSpec, Vec3, Action, Expression} from './types';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export type EaseName = 'linear' | 'in' | 'out' | 'inOut';
export function ease(name: EaseName | undefined, t: number): number {
  t = clamp01(t);
  switch (name) {
    case 'in': return t * t * t;
    case 'out': return 1 - Math.pow(1 - t, 3);
    case 'linear': return t;
    case 'inOut':
    default: return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
}

function lerpAngle(a: number, b: number, t: number) {
  let d = ((b - a + 540) % 360) - 180;
  return a + d * t;
}

export interface ActorState {
  pos: Vec3;
  rotY: number;
  action: Action;
  expression: Expression;
}

/** Sample an actor at scene progress p (0..1). */
export function sampleActor(actor: ActorSpec, p: number): ActorState {
  let pos: Vec3 = actor.pos;
  let rotY = actor.rotY ?? 0;
  let action: Action = actor.action ?? 'idle';
  let expression: Expression = actor.expression ?? 'neutral';
  const track = [...(actor.track ?? [])].sort((a, b) => a.t - b.t);
  if (!track.length) return {pos, rotY, action, expression};

  // Position/rotation: waypoints (start state is implicit at t=0)
  const wp = [{t: 0, pos: actor.pos, rotY: actor.rotY ?? 0}];
  let lastPos = actor.pos;
  let lastRot = actor.rotY ?? 0;
  for (const k of track) {
    lastPos = k.pos ?? lastPos;
    lastRot = k.rotY ?? lastRot;
    wp.push({t: k.t, pos: lastPos, rotY: lastRot});
  }
  wp.sort((a, b) => a.t - b.t);
  if (p <= wp[0].t) {
    pos = wp[0].pos; rotY = wp[0].rotY;
  } else if (p >= wp[wp.length - 1].t) {
    pos = wp[wp.length - 1].pos; rotY = wp[wp.length - 1].rotY;
  } else {
    for (let i = 0; i < wp.length - 1; i++) {
      if (p >= wp[i].t && p <= wp[i + 1].t) {
        const span = wp[i + 1].t - wp[i].t || 1;
        const e = ease(actor.ease === 'linear' ? 'linear' : 'inOut', (p - wp[i].t) / span);
        pos = lerp3(wp[i].pos, wp[i + 1].pos, e);
        rotY = lerpAngle(wp[i].rotY, wp[i + 1].rotY, ease('out', (p - wp[i].t) / span));
        break;
      }
    }
  }
  // Action/expression: step at keyframes
  for (const k of track) {
    if (k.t <= p) {
      if (k.action) action = k.action;
      if (k.expression) expression = k.expression;
    }
  }
  return {pos, rotY, action, expression};
}

export interface Pose {
  armL: number; armR: number; legL: number; legR: number;
  elbowL: number; elbowR: number; kneeL: number; kneeR: number;
  bodyY: number; lean: number; twist: number;
  headX: number; headY: number; headZ: number; shakeX: number;
  armLz: number; armRz: number; breathe: number;
}

const zero = (): Pose => ({armL: 0, armR: 0, legL: 0, legR: 0, elbowL: 0, elbowR: 0, kneeL: 0, kneeR: 0, bodyY: 0, lean: 0, twist: 0, headX: 0, headY: 0, headZ: 0, shakeX: 0, armLz: 0, armRz: 0, breathe: 0});

export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const o = zero();
  (Object.keys(o) as Array<keyof Pose>).forEach((key) => { o[key] = a[key] + (b[key] - a[key]) * k; });
  return o;
}

/** Sample actor + report an in-progress action blend (so poses ease instead of popping). */
export function actionBlend(actor: ActorSpec, p: number, durSec: number, blendSec = 0.35): {prev?: Action; k: number} {
  const track = [...(actor.track ?? [])].sort((a, b) => a.t - b.t);
  let before: Action = actor.action ?? 'idle';
  for (const key of track) {
    if (!key.action) continue;
    if (key.t <= p) {
      const since = (p - key.t) * durSec;
      if (since < blendSec && key.action !== before) {
        const x = since / blendSec;
        return {prev: before, k: x * x * (3 - 2 * x)};
      }
      before = key.action;
    }
  }
  return {k: 1};
}

/** Procedural puppet poses. t in seconds. Angles in radians. Negative = forward/up. */
export function poseFor(action: Action, t: number): Pose {
  let sit = false;
  let base: string = action;
  if (action.startsWith('sit_')) { sit = true; base = action.slice(4); }
  const P = zero();
  const S = Math.sin;
  // shared breathing / micro-motion
  P.breathe = S(t * 2.1) * 0.012;
  switch (base) {
    case 'walk': {
      const w = 7.5; const s = S(t * w); const c = Math.cos(t * w);
      P.legL = s * 0.65; P.legR = -s * 0.65;
      P.kneeL = 0.9 * Math.max(0, -c); P.kneeR = 0.9 * Math.max(0, c);
      P.armL = -s * 0.5; P.armR = s * 0.5;
      P.elbowL = -0.25 + Math.min(0, P.armL) * 0.8; P.elbowR = -0.25 + Math.min(0, P.armR) * 0.8;
      P.bodyY = Math.abs(c) * 0.035; P.twist = s * 0.1; P.lean = 0.05;
      P.headZ = -s * 0.025; P.headY = -s * 0.05; P.headX = Math.abs(c) * 0.02;
      break;
    }
    case 'run': {
      const w = 13; const s = S(t * w); const c = Math.cos(t * w);
      P.legL = s * 1.0; P.legR = -s * 1.0;
      P.kneeL = 1.4 * Math.max(0, -c); P.kneeR = 1.4 * Math.max(0, c);
      P.armL = -s * 1.0; P.armR = s * 1.0; P.elbowL = -1.4; P.elbowR = -1.4;
      P.bodyY = Math.abs(c) * 0.09; P.lean = 0.22; P.twist = s * 0.2; P.headX = -0.1;
      break;
    }
    case 'wave':
      P.armR = -2.55 + S(t * 2) * 0.05; P.armRz = -0.25; P.elbowR = -0.45 + S(t * 10) * 0.55;
      P.armL = S(t * 1.5) * 0.05; P.elbowL = -0.15; P.headZ = 0.09; P.headY = S(t * 2) * 0.08; P.twist = -0.06;
      break;
    case 'point':
      P.armR = -1.6; P.elbowR = -0.08; P.armL = S(t * 1.5) * 0.05; P.elbowL = -0.15; P.lean = 0.04; P.headY = 0.1; P.twist = -0.1;
      break;
    case 'hold':
      P.armL = -0.95; P.armR = -0.95; P.elbowL = -1.05; P.elbowR = -1.05; P.armLz = 0.12; P.armRz = -0.12;
      P.headY = S(t * 0.9) * 0.05; P.headX = 0.04; P.bodyY = S(t * 2.2) * 0.008;
      break;
    case 'talk': {
      P.armR = -0.7 + S(t * 4.1) * 0.35 + S(t * 7.3) * 0.1; P.elbowR = -1.1 + S(t * 5.2) * 0.4;
      P.armL = -0.35 + S(t * 3.3 + 1) * 0.2; P.elbowL = -0.6 + S(t * 4 + 2) * 0.3;
      P.headY = S(t * 2.3) * 0.12; P.headX = 0.03 + S(t * 7) * 0.035; P.headZ = S(t * 1.7) * 0.04;
      P.twist = S(t * 1.9) * 0.08; P.bodyY = Math.abs(S(t * 3.1)) * 0.012;
      break;
    }
    case 'scared':
      P.shakeX = S(t * 45) * 0.012; P.armL = -0.95; P.armR = -0.95; P.elbowL = -1.7; P.elbowR = -1.7; P.armLz = 0.15; P.armRz = -0.15;
      P.lean = -0.12; P.headX = -0.08; P.headY = S(t * 19) * 0.05; P.bodyY = -0.035; P.kneeL = 0.25; P.kneeR = 0.25; P.legL = -0.12; P.legR = -0.12;
      P.breathe = S(t * 14) * 0.02;
      break;
    case 'write':
      P.armR = -1.1 + S(t * 10) * 0.08; P.elbowR = -0.9; P.armL = -0.8; P.elbowL = -0.9; P.headX = 0.3;
      break;
    case 'knock': {
      const k = Math.pow(Math.max(0, S(t * 2.4)), 0.5); const A = 0.35 + 0.65 * k;
      const ph = t * 13;
      P.armR = -1.45 + S(ph) * 0.12 * A; P.elbowR = -0.45 - Math.max(0, S(ph)) * 0.55 * A;
      P.armL = -1.45 + S(ph + Math.PI) * 0.12 * A; P.elbowL = -0.45 - Math.max(0, S(ph + Math.PI)) * 0.55 * A;
      P.lean = 0.07; P.headX = 0.05; P.shakeX = S(ph) * 0.005 * A; P.twist = S(ph * 0.5) * 0.05;
      break;
    }
    case 'sad':
      P.headX = 0.3; P.lean = 0.07; P.armL = 0.05; P.armR = 0.05; P.elbowL = -0.1; P.elbowR = -0.1;
      P.bodyY = -0.012 + S(t * 8) * 0.004; P.breathe = S(t * 1.4) * 0.016; P.headY = S(t * 0.5) * 0.05;
      break;
    case 'cry':
      P.armL = -0.95; P.armR = -0.95; P.elbowL = -2.35; P.elbowR = -2.35; P.armLz = 0.05; P.armRz = -0.05;
      P.headX = 0.22; P.lean = 0.06; P.shakeX = S(t * 22) * 0.006; P.bodyY = S(t * 10) * 0.012; P.breathe = S(t * 10) * 0.02;
      break;
    case 'jump':
      P.bodyY = Math.abs(S(t * 6)) * 0.35; P.armL = -2.6; P.armR = -2.6; P.elbowL = -0.2; P.elbowR = -0.2;
      P.legL = 0.2; P.legR = -0.2; P.kneeL = 0.4; P.kneeR = 0.4;
      break;
    default: // idle
      P.armL = S(t * 1.6) * 0.05; P.armR = -S(t * 1.6) * 0.05; P.elbowL = -0.15 + S(t * 1.1) * 0.04; P.elbowR = -0.15 - S(t * 1.1) * 0.04;
      P.bodyY = S(t * 2.2) * 0.01; P.headY = S(t * 0.9) * 0.08; P.headZ = S(t * 0.6) * 0.025; P.twist = S(t * 0.7) * 0.035;
      P.legL = S(t * 0.7) * 0.02; P.legR = -S(t * 0.7) * 0.02;
  }
  if (sit) {
    P.legL = -Math.PI / 2; P.legR = -Math.PI / 2; P.kneeL = Math.PI / 2; P.kneeR = Math.PI / 2; P.bodyY += 0.13;
    if (base === 'idle') { P.armL = -0.5; P.armR = -0.5; P.elbowL = -0.6; P.elbowR = -0.6; }
  }
  return P;
}
