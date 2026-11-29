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
  bodyY: number; lean: number; headX: number; headY: number; shakeX: number;
  armLz: number; armRz: number;
}

/** Procedural puppet poses. t in seconds. Angles in radians. */
export function poseFor(action: Action, t: number): Pose {
  let sit = false;
  let base: string = action;
  if (action.startsWith('sit_')) { sit = true; base = action.slice(4); }
  const P: Pose = {armL: 0, armR: 0, legL: 0, legR: 0, bodyY: 0, lean: 0, headX: 0, headY: 0, shakeX: 0, armLz: 0, armRz: 0};
  switch (base) {
    case 'walk': {
      const w = 7; const s = Math.sin(t * w);
      P.legL = s * 0.7; P.legR = -s * 0.7; P.armL = -s * 0.6; P.armR = s * 0.6;
      P.bodyY = Math.abs(Math.cos(t * w)) * 0.03; break;
    }
    case 'run': {
      const w = 13; const s = Math.sin(t * w);
      P.legL = s * 1.0; P.legR = -s * 1.0; P.armL = -s * 1.1; P.armR = s * 1.1;
      P.bodyY = Math.abs(Math.cos(t * w)) * 0.09; P.lean = 0.2; break;
    }
    case 'wave': P.armR = -2.7 + Math.sin(t * 9) * 0.3; P.armL = Math.sin(t * 1.5) * 0.05; P.headY = Math.sin(t * 2) * 0.05; break;
    case 'point': P.armR = -1.55; P.armL = Math.sin(t * 1.5) * 0.05; break;
    case 'hold': P.armL = -1.05; P.armR = -1.05; P.armLz = 0.15; P.armRz = -0.15; break;
    case 'talk': P.armR = -0.6 + Math.sin(t * 5) * 0.35; P.armL = -0.2 + Math.sin(t * 4 + 1) * 0.2; P.headY = Math.sin(t * 3) * 0.08; P.bodyY = Math.sin(t * 6) * 0.01; break;
    case 'scared': P.shakeX = Math.sin(t * 45) * 0.012; P.armL = -1.2; P.armR = -1.2; P.lean = -0.15; P.headX = -0.1; break;
    case 'write': P.armR = -1.2 + Math.sin(t * 10) * 0.08; P.armL = -0.9; P.headX = 0.3; break;
    case 'knock': P.armR = -1.45 + Math.sin(t * 13) * 0.32; P.armL = -1.45 - Math.sin(t * 13) * 0.32; P.headX = 0.05; P.shakeX = Math.sin(t * 13) * 0.006; break;
    case 'jump': P.bodyY = Math.abs(Math.sin(t * 6)) * 0.35; P.armL = -2.6; P.armR = -2.6; P.legL = 0.2; P.legR = -0.2; break;
    default: // idle
      P.armL = Math.sin(t * 1.6) * 0.06; P.armR = -Math.sin(t * 1.6) * 0.06;
      P.bodyY = Math.sin(t * 2.2) * 0.012; P.headY = Math.sin(t * 0.9) * 0.05;
  }
  if (sit) {
    P.legL = -Math.PI / 2; P.legR = -Math.PI / 2; P.bodyY += 0.13;
    if (base === 'idle') { P.armL = -0.5; P.armR = -0.5; }
  }
  return P;
}
