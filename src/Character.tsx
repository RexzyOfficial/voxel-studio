import React from 'react';
import * as THREE from 'three';
import type {CharacterSpec, Expression, Action} from './types';
import {poseFor, mixPose} from './anim';
import {faceTexture} from './face';

type V3 = [number, number, number];

function shade(hex: string, k: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * k));
  const b = Math.min(255, Math.round((n & 255) * k));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function B({p, s, c, shadow = true}: {p: V3; s: V3; c: string; shadow?: boolean}) {
  return (
    <mesh position={p} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
      <meshLambertMaterial color={c} />
    </mesh>
  );
}

const hashName = (n: string) => { let h = 0; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 997; return h; };

/** Hair built as a chunky stepped shell, like the reference. Head box is 0.56 x 0.54 x 0.54. */
const Hair: React.FC<{style: string; c: string; accent: string}> = ({style, c, accent}) => {
  if (style === 'bald' || style === 'tufts') return null;
  const fringe = (xs: Array<[number, number, number]>) =>
    xs.map(([x, w, h], i) => <B key={i} p={[x, 0.27 - h / 2 + 0.03, 0.29]} s={[w, h, 0.07]} c={c} />);
  return (
    <>
      <B p={[0, 0.31, -0.01]} s={[0.62, 0.1, 0.62]} c={c} />
      {style === 'spiky' && (
        <>
          <B p={[0, 0.06, -0.29]} s={[0.6, 0.5, 0.1]} c={c} />
          <B p={[-0.315, 0.1, -0.02]} s={[0.07, 0.34, 0.5]} c={c} />
          <B p={[0.315, 0.1, -0.02]} s={[0.07, 0.34, 0.5]} c={c} />
          {fringe([[-0.2, 0.19, 0.15], [-0.02, 0.19, 0.1], [0.16, 0.19, 0.17], [0.285, 0.08, 0.09]])}
          <B p={[-0.15, 0.42, 0.02]} s={[0.1, 0.14, 0.1]} c={c} />
          <B p={[0.0, 0.45, 0.0]} s={[0.1, 0.2, 0.1]} c={c} />
          <B p={[0.15, 0.42, -0.02]} s={[0.1, 0.14, 0.1]} c={c} />
        </>
      )}
      {(style === 'bob' || style === 'long' || style === 'bun') && (
        <>
          <B p={[0, style === 'long' ? -0.04 : 0.02, -0.3]} s={[0.64, style === 'long' ? 0.62 : 0.5, 0.12]} c={c} />
          <B p={[-0.325, style === 'long' ? -0.02 : 0.06, -0.02]} s={[0.08, style === 'long' ? 0.56 : 0.4, 0.52]} c={c} />
          <B p={[0.325, style === 'long' ? -0.02 : 0.06, -0.02]} s={[0.08, style === 'long' ? 0.56 : 0.4, 0.52]} c={c} />
          {fringe([[-0.2, 0.2, 0.14], [0, 0.2, 0.17], [0.2, 0.2, 0.13]])}
          <B p={[0, 0.2, 0.29]} s={[0.62, 0.1, 0.07]} c={c} />
        </>
      )}
      {style === 'bun' && (
        <>
          <B p={[0, 0.42, -0.1]} s={[0.24, 0.2, 0.24]} c={c} />
          <B p={[0, 0.56, -0.1]} s={[0.16, 0.1, 0.16]} c={c} />
        </>
      )}
      {style === 'cap' && (
        <>
          <B p={[0, 0.3, 0]} s={[0.6, 0.12, 0.58]} c={accent} />
          <B p={[0, 0.27, 0.36]} s={[0.5, 0.05, 0.22]} c={accent} />
        </>
      )}
    </>
  );
};

export const Character: React.FC<{
  name: string;
  spec: CharacterSpec;
  pos: V3;
  rotY: number; // degrees
  action: Action;
  prevAction?: Action;
  blend?: number;
  expression: Expression;
  speak?: boolean;
  time: number; // seconds
  scale?: number;
}> = ({name, spec, pos, rotY, action, prevAction, blend = 1, expression, speak, time, scale}) => {
  let P = poseFor(action, time);
  if (prevAction && blend < 1) P = mixPose(poseFor(prevAction, time), P, blend);
  const s = (spec.scale ?? 1) * (scale ?? 1);
  const hair = spec.hairColor ?? '#14142B';
  const shoes = spec.shoes ?? '#202040';
  const mouthOpen = !!speak && Math.sin(time * 13.7) + Math.sin(time * 7.9 + 1.3) > -0.25;
  const blink = (time + (hashName(name) % 30) / 10) % 3.7 < 0.12;
  const tex = faceTexture(name, spec, expression, mouthOpen, blink);
  const base = new THREE.MeshLambertMaterial({color: spec.skin});
  const face = new THREE.MeshLambertMaterial({map: tex});
  const headMats = [base, base, base, base, face, base];
  const acc = spec.accessories ?? [];
  const accColor = spec.accessoryColor ?? '#E8B010';
  const hs = spec.hair ?? 'bob';
  const trim = shade(spec.shirt, 0.78);
  const pantsDark = shade(spec.pants, 0.82);
  const HIP = 0.36;
  const legCol = spec.skirt ? spec.skin : spec.pants;

  const Arm = ({side, ang, elbow, z}: {side: -1 | 1; ang: number; elbow: number; z: number}) => (
    <group position={[side * 0.335, 0.7 - HIP, 0]} rotation={[ang, 0, z]}>
      <B p={[0, -0.09, 0]} s={[0.18, 0.2, 0.19]} c={spec.shirt} />
      <B p={[0, 0.0, 0]} s={[0.19, 0.06, 0.2]} c={trim} />
      <group position={[0, -0.18, 0]} rotation={[elbow, 0, 0]}>
        <B p={[0, -0.075, 0]} s={[0.135, 0.17, 0.135]} c={spec.skin} />
        <B p={[0, -0.2, 0.005]} s={[0.15, 0.11, 0.15]} c={spec.skin} />
      </group>
    </group>
  );

  const Leg = ({side, ang, knee}: {side: -1 | 1; ang: number; knee: number}) => (
    <group position={[side * 0.12, HIP, 0]} rotation={[ang, 0, 0]}>
      <B p={[0, -0.085, 0]} s={[0.19, 0.18, 0.21]} c={legCol} />
      <group position={[0, -0.17, 0]} rotation={[knee, 0, 0]}>
        <B p={[0, -0.065, 0]} s={[0.17, 0.14, 0.19]} c={spec.skirt ? spec.skin : pantsDark} />
        <B p={[0, -0.14, 0.035]} s={[0.2, 0.1, 0.29]} c={shoes} />
        <B p={[0, -0.095, 0.035]} s={[0.205, 0.03, 0.295]} c="#EDEAE0" shadow={false} />
      </group>
    </group>
  );

  return (
    <group position={pos} rotation={[0, (rotY * Math.PI) / 180, 0]} scale={s}>
      <group position={[P.shakeX, P.bodyY, 0]}>
        {/* legs */}
        <Leg side={-1} ang={P.legL} knee={P.kneeL} />
        <Leg side={1} ang={P.legR} knee={P.kneeR} />

        {/* upper body pivots at the hips: lean + twist */}
        <group position={[0, HIP, 0]} rotation={[P.lean, P.twist, 0]}>
          <group scale={[1, 1 + P.breathe, 1 + P.breathe * 0.6]} position={[0, 0, 0]}>
            <B p={[0, 0.2, 0]} s={[0.5, 0.42, 0.3]} c={spec.shirt} />
            <B p={[0, 0.0, 0]} s={[0.52, 0.06, 0.32]} c={trim} />
            {spec.skirt && <B p={[0, -0.03, 0]} s={[0.54, 0.16, 0.34]} c={spec.pants} />}
            {/* collar + neck */}
            <B p={[0, 0.42, 0]} s={[0.32, 0.05, 0.32]} c={trim} />
            <B p={[0, 0.455, 0.0]} s={[0.15, 0.06, 0.15]} c={spec.skin} />
            {acc.includes('backpack') && <B p={[0, 0.2, -0.22]} s={[0.38, 0.38, 0.16]} c={accColor} />}
          </group>
          <Arm side={-1} ang={P.armL} elbow={P.elbowL} z={P.armLz} />
          <Arm side={1} ang={P.armR} elbow={P.elbowR} z={P.armRz} />

          {/* head */}
          <group position={[0, 0.72, 0]} scale={1.2} rotation={[P.headX, P.headY, P.headZ]}>
            <mesh castShadow receiveShadow material={headMats}>
              <boxGeometry args={[0.56, 0.54, 0.54]} />
            </mesh>
            {(hs === 'bald' || hs === 'cap' || hs === 'tufts') && (
              <>
                <B p={[-0.31, -0.02, 0]} s={[0.05, 0.12, 0.1]} c={spec.skin} />
                <B p={[0.31, -0.02, 0]} s={[0.05, 0.12, 0.1]} c={spec.skin} />
              </>
            )}
            <Hair style={hs} c={hair} accent={accColor} />
            {(hs === 'tufts' || acc.includes('ear_tufts')) && (
              <>
                <B p={[-0.33, 0.02, 0]} s={[0.1, 0.2, 0.16]} c="#EDE9D4" />
                <B p={[0.33, 0.02, 0]} s={[0.1, 0.2, 0.16]} c="#EDE9D4" />
              </>
            )}
            {acc.includes('hairclip') && <B p={[0.28, 0.2, 0.2]} s={[0.04, 0.05, 0.14]} c={accColor} />}
            {acc.includes('glasses') && (
              <>
                <B p={[-0.12, 0.02, 0.28]} s={[0.16, 0.12, 0.02]} c="#222" shadow={false} />
                <B p={[0.12, 0.02, 0.28]} s={[0.16, 0.12, 0.02]} c="#222" shadow={false} />
              </>
            )}
          </group>
        </group>
      </group>
    </group>
  );
};
