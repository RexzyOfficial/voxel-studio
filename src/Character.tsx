import React from 'react';
import * as THREE from 'three';
import type {CharacterSpec, Expression, Action} from './types';
import {poseFor} from './anim';
import {faceTexture} from './face';

const mat = (color: string) => <meshLambertMaterial color={color} />;

function B({p, s, c, shadow = true}: {p: [number, number, number]; s: [number, number, number]; c: string; shadow?: boolean}) {
  return (
    <mesh position={p} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
      {mat(c)}
    </mesh>
  );
}

export const Character: React.FC<{
  name: string;
  spec: CharacterSpec;
  pos: [number, number, number];
  rotY: number; // degrees
  action: Action;
  expression: Expression;
  speak?: boolean;
  time: number; // seconds
  scale?: number;
}> = ({name, spec, pos, rotY, action, expression, speak, time, scale}) => {
  const P = poseFor(action, time);
  const s = (spec.scale ?? 1) * (scale ?? 1);
  const hair = spec.hairColor ?? '#14142B';
  const shoes = spec.shoes ?? '#202040';
  const mouthOpen = !!speak && Math.floor(time * 7) % 2 === 0;
  const tex = faceTexture(name, spec, expression, mouthOpen);
  const base = new THREE.MeshLambertMaterial({color: spec.skin});
  const face = new THREE.MeshLambertMaterial({map: tex});
  const headMats = [base, base, base, base, face, base];
  const acc = spec.accessories ?? [];
  const accColor = spec.accessoryColor ?? '#E8B010';
  const hs = spec.hair ?? 'bob';

  return (
    <group position={pos} rotation={[0, (rotY * Math.PI) / 180, 0]} scale={s}>
      <group position={[P.shakeX, P.bodyY, 0]} rotation={[P.lean, 0, 0]}>
        {/* legs (pivot at hip) */}
        {([-1, 1] as const).map((side) => (
          <group key={side} position={[side * 0.1, 0.3, 0]} rotation={[side === -1 ? P.legL : P.legR, 0, 0]}>
            <B p={[0, -0.15, 0]} s={[0.15, 0.3, 0.17]} c={spec.skirt ? spec.skin : spec.pants} />
            <B p={[0, -0.27, 0.02]} s={[0.16, 0.08, 0.2]} c={shoes} />
          </group>
        ))}
        {/* torso */}
        <B p={[0, 0.5, 0]} s={[0.42, 0.4, 0.26]} c={spec.shirt} />
        {spec.skirt && <B p={[0, 0.34, 0]} s={[0.45, 0.14, 0.3]} c={spec.pants} />}
        {acc.includes('backpack') && <B p={[0, 0.52, -0.2]} s={[0.34, 0.34, 0.14]} c={accColor} />}
        {/* arms (pivot at shoulder) */}
        {([-1, 1] as const).map((side) => (
          <group key={side} position={[side * 0.28, 0.66, 0]} rotation={[side === -1 ? P.armL : P.armR, 0, side === -1 ? P.armLz : P.armRz]}>
            <B p={[0, -0.14, 0]} s={[0.13, 0.28, 0.13]} c={spec.shirt} />
            <B p={[0, -0.3, 0]} s={[0.13, 0.1, 0.13]} c={spec.skin} />
          </group>
        ))}
        {/* head */}
        <group position={[0, 1.0, 0]} scale={1.22} rotation={[P.headX, P.headY, 0]}>
          <mesh castShadow receiveShadow material={headMats}>
            <boxGeometry args={[0.52, 0.5, 0.5]} />
          </mesh>
          {hs !== 'bald' && hs !== 'tufts' && <B p={[0, 0.28, 0]} s={[0.56, 0.1, 0.54]} c={hair} />}
          {(hs === 'bob' || hs === 'long' || hs === 'bun') && (
            <>
              <B p={[0, hs === 'long' ? -0.02 : 0.04, -0.23]} s={[0.56, hs === 'long' ? 0.56 : 0.42, 0.1]} c={hair} />
              <B p={[-0.27, hs === 'long' ? 0.02 : 0.08, -0.04]} s={[0.07, hs === 'long' ? 0.5 : 0.34, 0.42]} c={hair} />
              <B p={[0.27, hs === 'long' ? 0.02 : 0.08, -0.04]} s={[0.07, hs === 'long' ? 0.5 : 0.34, 0.42]} c={hair} />
              <B p={[0, 0.2, 0.26]} s={[0.56, 0.12, 0.08]} c={hair} />
            </>
          )}
          {hs === 'bun' && <B p={[0, 0.4, -0.05]} s={[0.2, 0.2, 0.2]} c={hair} />}
          {hs === 'spiky' && (
            <>
              <B p={[-0.14, 0.4, 0]} s={[0.08, 0.16, 0.08]} c={hair} />
              <B p={[0, 0.43, 0]} s={[0.08, 0.2, 0.08]} c={hair} />
              <B p={[0.14, 0.4, 0]} s={[0.08, 0.16, 0.08]} c={hair} />
              <B p={[0, 0.06, -0.24]} s={[0.54, 0.34, 0.06]} c={hair} />
              <B p={[-0.1, 0.22, 0.26]} s={[0.3, 0.1, 0.06]} c={hair} />
            </>
          )}
          {hs === 'cap' && (
            <>
              <B p={[0, 0.3, 0]} s={[0.58, 0.1, 0.56]} c={accColor} />
              <B p={[0, 0.27, 0.34]} s={[0.5, 0.05, 0.2]} c={accColor} />
            </>
          )}
          {(hs === 'tufts' || acc.includes('ear_tufts')) && (
            <>
              <B p={[-0.3, 0.02, 0]} s={[0.1, 0.2, 0.16]} c="#EDE9D4" />
              <B p={[0.3, 0.02, 0]} s={[0.1, 0.2, 0.16]} c="#EDE9D4" />
            </>
          )}
          {acc.includes('hairclip') && <B p={[0.28, 0.2, 0.18]} s={[0.04, 0.05, 0.14]} c={accColor} />}
          {acc.includes('glasses') && (
            <>
              <B p={[-0.12, 0.02, 0.26]} s={[0.16, 0.12, 0.02]} c="#222" shadow={false} />
              <B p={[0.12, 0.02, 0.26]} s={[0.16, 0.12, 0.02]} c="#222" shadow={false} />
            </>
          )}
        </group>
      </group>
    </group>
  );
};
