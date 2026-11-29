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
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

/** Chunky voxel hair: uneven top clusters, stepped fringe, two-tone voxels. Head box is 0.56 x 0.54 x 0.54. */
const Hair: React.FC<{style: string; c: string; accent: string}> = ({style, c, accent}) => {
  if (style === 'bald' || style === 'tufts') return null;
  const hi = shade(c, 2.2);
  const fringe = (xs: Array<[number, number, number]>) =>
    xs.map(([x, w, h], i) => <B key={i} p={[x, 0.27 - h / 2 + 0.03, 0.29]} s={[w, h, 0.07]} c={i % 3 === 1 ? hi : c} />);
  // uneven top cluster (4 x 4 voxels of random height)
  const cluster: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const r = rnd(i * 4 + j + 1);
    const h = 0.03 + r * (style === 'spiky' ? 0.1 : 0.06);
    cluster.push(<B key={`${i}-${j}`} p={[-0.2 + i * 0.133, 0.36 + h / 2, -0.2 + j * 0.133]} s={[0.138, h, 0.138]} c={r > 0.72 ? hi : c} />);
  }
  return (
    <>
      <B p={[0, 0.31, -0.01]} s={[0.62, 0.1, 0.62]} c={c} />
      {cluster}
      {style === 'spiky' && (
        <>
          <B p={[0, 0.04, -0.29]} s={[0.6, 0.5, 0.1]} c={c} />
          <B p={[0, 0.2, -0.33]} s={[0.4, 0.14, 0.06]} c={hi} />
          <B p={[-0.315, 0.14, -0.02]} s={[0.07, 0.26, 0.5]} c={c} />
          <B p={[0.315, 0.14, -0.02]} s={[0.07, 0.26, 0.5]} c={c} />
          <B p={[-0.33, 0.28, 0.1]} s={[0.05, 0.08, 0.2]} c={hi} />
          {fringe([[-0.22, 0.17, 0.15], [-0.07, 0.15, 0.1], [0.08, 0.15, 0.17], [0.22, 0.17, 0.11]])}
        </>
      )}
      {(style === 'bob' || style === 'long' || style === 'bun') && (
        <>
          <B p={[0, style === 'long' ? -0.04 : 0.02, -0.3]} s={[0.64, style === 'long' ? 0.62 : 0.5, 0.12]} c={c} />
          <B p={[-0.325, style === 'long' ? -0.02 : 0.06, -0.02]} s={[0.08, style === 'long' ? 0.56 : 0.4, 0.52]} c={c} />
          <B p={[0.325, style === 'long' ? -0.02 : 0.06, -0.02]} s={[0.08, style === 'long' ? 0.56 : 0.4, 0.52]} c={c} />
          <B p={[-0.34, -0.12, -0.05]} s={[0.05, 0.1, 0.3]} c={hi} />
          {fringe([[-0.22, 0.17, 0.14], [-0.06, 0.17, 0.18], [0.1, 0.17, 0.13], [0.24, 0.15, 0.17]])}
          <B p={[0, 0.2, 0.29]} s={[0.62, 0.08, 0.07]} c={c} />
        </>
      )}
      {style === 'bun' && (
        <>
          <B p={[0, 0.44, -0.12]} s={[0.26, 0.2, 0.26]} c={c} />
          <B p={[0, 0.58, -0.12]} s={[0.18, 0.1, 0.18]} c={hi} />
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
  const o = spec.outfit ?? {};
  const longSleeve = o.sleeves === 'long';
  const trim = shade(spec.shirt, 0.78);
  const pantsDark = shade(spec.pants, 0.86);
  const skinDark = shade(spec.skin, 0.88);
  const HIP = 0.36;
  const legCol = spec.skirt ? spec.skin : spec.pants;
  const patt = o.patternColor ?? '#FFF6D8';
  const hairCoversEars = hs === 'bob' || hs === 'long' || hs === 'bun';

  const Arm = ({side, ang, elbow, z}: {side: -1 | 1; ang: number; elbow: number; z: number}) => (
    <group position={[side * 0.325, 0.4, 0]} rotation={[ang, 0, z]}>
      <B p={[0, -0.085, 0]} s={[0.165, 0.19, 0.175]} c={spec.shirt} />
      <B p={[0, 0.0, 0]} s={[0.175, 0.05, 0.185]} c={trim} />
      {!longSleeve && <B p={[0, -0.172, 0]} s={[0.172, 0.03, 0.182]} c={trim} />}
      <group position={[0, -0.18, 0]} rotation={[elbow, 0, 0]}>
        {longSleeve ? (
          <>
            <B p={[0, -0.075, 0]} s={[0.145, 0.17, 0.15]} c={spec.shirt} />
            <B p={[0, -0.155, 0]} s={[0.155, 0.03, 0.16]} c={trim} />
          </>
        ) : (
          <B p={[0, -0.075, 0]} s={[0.12, 0.17, 0.125]} c={spec.skin} />
        )}
        <B p={[0, -0.205, 0.005]} s={[0.135, 0.1, 0.14]} c={spec.skin} />
        <B p={[-side * 0.07, -0.19, 0.045]} s={[0.045, 0.06, 0.07]} c={skinDark} />
      </group>
    </group>
  );

  const Leg = ({side, ang, knee}: {side: -1 | 1; ang: number; knee: number}) => (
    <group position={[side * 0.115, HIP, 0]} rotation={[ang, 0, 0]}>
      <B p={[0, -0.085, 0]} s={[0.18, 0.18, 0.2]} c={legCol} />
      {o.shorts && <B p={[0, -0.172, 0]} s={[0.19, 0.03, 0.21]} c={shade(spec.pants, 1.25)} />}
      <group position={[0, -0.17, 0]} rotation={[knee, 0, 0]}>
        {o.shorts ? (
          <>
            <B p={[0, -0.055, 0]} s={[0.14, 0.12, 0.155]} c={spec.skin} />
            <B p={[0, -0.12, 0]} s={[0.16, 0.07, 0.175]} c={o.socks ?? '#F2F0E6'} />
          </>
        ) : (
          <>
            <B p={[0, -0.065, 0]} s={[0.165, 0.14, 0.185]} c={spec.skirt ? spec.skin : pantsDark} />
            {!spec.skirt && <B p={[0, -0.125, 0.0]} s={[0.18, 0.035, 0.2]} c={shade(spec.pants, 1.3)} />}
          </>
        )}
        <B p={[0, -0.14, 0.035]} s={[0.195, 0.09, 0.285]} c={shoes} />
        <B p={[0, -0.12, 0.13]} s={[0.2, 0.06, 0.09]} c={shade(shoes, 1.5)} />
        <B p={[0, -0.095, 0.035]} s={[0.205, 0.03, 0.295]} c="#EDEAE0" shadow={false} />
      </group>
    </group>
  );

  return (
    <group position={pos} rotation={[0, (rotY * Math.PI) / 180, 0]} scale={s}>
      <group position={[P.shakeX, P.bodyY, 0]}>
        <Leg side={-1} ang={P.legL} knee={P.kneeL} />
        <Leg side={1} ang={P.legR} knee={P.kneeR} />

        <group position={[0, HIP, 0]} rotation={[P.lean, P.twist, 0]}>
          <group scale={[1, 1 + P.breathe, 1 + P.breathe * 0.6]}>
            {/* waist + hem, chest */}
            <B p={[0, 0.07, 0]} s={[0.44, 0.14, 0.27]} c={spec.shirt} />
            <B p={[0, 0.02, 0]} s={[0.5, 0.05, 0.3]} c={trim} />
            {o.belt && <B p={[0, 0.095, 0]} s={[0.455, 0.04, 0.28]} c={o.belt} />}
            {o.belt && <B p={[0, 0.095, 0.145]} s={[0.07, 0.05, 0.02]} c="#E8D080" shadow={false} />}
            <B p={[0, 0.28, 0]} s={[0.5, 0.28, 0.3]} c={spec.shirt} />
            {spec.skirt && <B p={[0, -0.03, 0]} s={[0.54, 0.16, 0.34]} c={spec.pants} />}
            {/* collar + neck */}
            <B p={[0, 0.425, 0]} s={[0.3, 0.045, 0.31]} c={trim} />
            <B p={[0, 0.46, 0]} s={[0.15, 0.06, 0.15]} c={spec.skin} />
            {/* patterns */}
            {o.pattern === 'stripes' && [0.2, 0.28, 0.36].map((y, i) => <B key={i} p={[0, y, 0]} s={[0.505, 0.035, 0.305]} c={patt} shadow={false} />)}
            {o.pattern === 'emblem' && (
              <>
                {([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as Array<[number, number]>).map(([dx, dy], i) => (
                  <B key={i} p={[-0.1 + dx * 0.045, 0.3 + dy * 0.045, 0.153]} s={[0.046, 0.046, 0.012]} c={patt} shadow={false} />
                ))}
              </>
            )}
            {/* hoodie / cardigan details */}
            {o.hood && (
              <>
                <B p={[0, 0.44, -0.2]} s={[0.42, 0.2, 0.17]} c={shade(spec.shirt, 0.92)} />
                <B p={[-0.06, 0.34, 0.153]} s={[0.025, 0.1, 0.014]} c="#EDEAE0" shadow={false} />
                <B p={[0.06, 0.34, 0.153]} s={[0.025, 0.1, 0.014]} c="#EDEAE0" shadow={false} />
              </>
            )}
            {o.pocket && <B p={[0, 0.1, 0.153]} s={[0.32, 0.09, 0.014]} c={shade(spec.shirt, 0.84)} shadow={false} />}
            {o.cardigan && (
              <>
                <B p={[0, 0.27, 0.153]} s={[0.17, 0.3, 0.014]} c={o.cardigan} shadow={false} />
                <B p={[-0.1, 0.27, 0.156]} s={[0.025, 0.3, 0.014]} c={trim} shadow={false} />
                <B p={[0.1, 0.27, 0.156]} s={[0.025, 0.3, 0.014]} c={trim} shadow={false} />
                {[0.17, 0.27, 0.37].map((y, i) => <B key={i} p={[0.1, y, 0.164]} s={[0.035, 0.035, 0.014]} c="#EDEAE0" shadow={false} />)}
              </>
            )}
            {acc.includes('backpack') && <B p={[0, 0.26, -0.22]} s={[0.38, 0.38, 0.16]} c={accColor} />}
          </group>
          <Arm side={-1} ang={P.armL} elbow={P.elbowL} z={P.armLz} />
          <Arm side={1} ang={P.armR} elbow={P.elbowR} z={P.armRz} />

          {/* head */}
          <group position={[0, 0.72, 0]} scale={1.2} rotation={[P.headX, P.headY, P.headZ]}>
            <mesh castShadow receiveShadow material={headMats}>
              <boxGeometry args={[0.56, 0.54, 0.54]} />
            </mesh>
            {/* 3D nose + ears, so faces read from the side */}
            <B p={[0, -0.045, 0.29]} s={[0.07, 0.075, 0.05]} c={skinDark} />
            {!hairCoversEars && (
              <>
                <B p={[-0.31, -0.01, 0]} s={[0.05, 0.12, 0.1]} c={skinDark} />
                <B p={[0.31, -0.01, 0]} s={[0.05, 0.12, 0.1]} c={skinDark} />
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
            {acc.includes('headphones') && (
              <>
                <B p={[-0.345, 0.0, 0]} s={[0.09, 0.22, 0.22]} c={accColor} />
                <B p={[0.345, 0.0, 0]} s={[0.09, 0.22, 0.22]} c={accColor} />
                <B p={[0, 0.4, 0]} s={[0.66, 0.05, 0.1]} c={accColor} />
              </>
            )}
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
