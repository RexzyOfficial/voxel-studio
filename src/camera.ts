import type {CamPose, CameraSpec, Vec3, ActorSpec} from './types';
import {ease, lerp, lerp3, sampleActor} from './anim';

const SHOTS: Record<string, CamPose> = {
  wide: {distance: 10, elevation: 12, azimuth: 0, fov: 40},
  medium: {distance: 5, elevation: 8, azimuth: 0, fov: 40},
  closeup: {distance: 2.4, elevation: 4, azimuth: 0, fov: 40},
  extreme_closeup: {distance: 1.45, elevation: 3, azimuth: 0, fov: 40},
  top_down: {distance: 3.2, elevation: 80, azimuth: 0, fov: 40},
  low_angle: {distance: 4, elevation: -8, azimuth: 0, fov: 42},
};

export interface Resolved { pos: Vec3; look: Vec3; roll: number; fov: number }

function focusPoint(f: CamPose['focus'], actors: ActorSpec[], p: number): Vec3 {
  if (!f) return [0, 1, 0];
  if (Array.isArray(f)) return f;
  const a = actors.find((x) => x.who === f.actor);
  const base: Vec3 = a ? sampleActor(a, p).pos : [0, 0, 0];
  const o = f.offset ?? [0, 1, 0];
  return [base[0] + o[0], base[1] + o[1], base[2] + o[2]];
}

function evalPose(c: CamPose, actors: ActorSpec[], p: number): Resolved {
  const focus = focusPoint(c.focus, actors, p);
  const look = c.look ?? focus;
  let pos: Vec3;
  if (c.pos) pos = c.pos;
  else {
    const d = c.distance ?? 6, az = ((c.azimuth ?? 0) * Math.PI) / 180, el = ((c.elevation ?? 8) * Math.PI) / 180;
    pos = [focus[0] + d * Math.sin(az) * Math.cos(el), focus[1] + d * Math.sin(el), focus[2] + d * Math.cos(az) * Math.cos(el)];
  }
  return {pos, look, roll: c.roll ?? 0, fov: c.fov ?? 40};
}

function applyMove(base: CamPose, move: string | undefined, k: number): CamPose {
  const d = base.distance ?? 6, az = base.azimuth ?? 0, el = base.elevation ?? 8, roll = base.roll ?? 0;
  switch (move) {
    case 'dolly_in': return {...base, distance: d * (1 - 0.32 * k)};
    case 'dolly_out': return {...base, distance: d * (1 + 0.4 * k)};
    case 'orbit_left': return {...base, azimuth: az - 32 * k};
    case 'orbit_right': return {...base, azimuth: az + 32 * k};
    case 'rise': return {...base, elevation: el + 16 * k};
    case 'fall': return {...base, elevation: el - 12 * k};
    case 'drift': return {...base, azimuth: az + 7 * k, distance: d * (1 - 0.06 * k)};
    case 'push_roll': return {...base, distance: d * (1 - 0.3 * k), roll: roll + 14 * k};
    case 'dutch_spin': return {...base, roll: roll + 35 * k, azimuth: az + 20 * k, distance: d * (1 - 0.1 * k)};
    default: return base;
  }
}

/** Compile a CameraSpec into a function of progress p -> concrete camera. */
export function makeCamera(spec: CameraSpec | undefined, actors: ActorSpec[]) {
  const s: CameraSpec = spec ?? {shot: 'wide', move: 'drift'};
  const {shot, move, intensity = 1, ease: e = 'inOut', shake = 0, from, to, ...rest} = s;
  let start: CamPose = {...(SHOTS[shot ?? 'medium'] ?? SHOTS.medium), ...rest, ...(from ?? {})};
  if (!start.focus) start.focus = rest.focus ?? [0, 1, 0];
  if (s.move === 'truck_left' || s.move === 'truck_right') { /* handled below */ }
  let end: CamPose = applyMove(start, move, intensity);
  if (to) end = {...end, ...to};
  const truck = move === 'truck_left' ? -1 : move === 'truck_right' ? 1 : 0;

  return (p: number, frame: number): Resolved => {
    const q = ease(e, p);
    const a = evalPose(start, actors, p);
    const b = evalPose(end, actors, p);
    let pos = lerp3(a.pos, b.pos, q);
    let look = lerp3(a.look, b.look, q);
    if (truck) {
      const off = truck * 1.4 * intensity * (q - 0.5);
      pos = [pos[0] + off, pos[1], pos[2]];
      look = [look[0] + off, look[1], look[2]];
    }
    if (shake > 0) {
      const t = frame / 30;
      const sh = shake * 0.03;
      pos = [pos[0] + Math.sin(t * 9.1) * sh, pos[1] + Math.sin(t * 7.3 + 1) * sh, pos[2] + Math.sin(t * 5.7 + 2) * sh];
    }
    const tt = frame / 30;
    const sw = 0.012;
    pos = [pos[0] + Math.sin(tt * 0.9) * sw, pos[1] + Math.sin(tt * 1.3 + 1) * sw * 0.7, pos[2] + Math.sin(tt * 0.7 + 2) * sw];
    look = [look[0] + Math.sin(tt * 1.1 + 0.5) * sw * 0.6, look[1] + Math.sin(tt * 0.8) * sw * 0.4, look[2]];
    return {pos, look, roll: lerp(a.roll, b.roll, q) + Math.sin(tt * 0.6) * 0.25, fov: lerp(a.fov, b.fov, q)};
  };
}
