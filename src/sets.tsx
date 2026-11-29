import React from 'react';
import * as THREE from 'three';
import type {SceneSpec, TimePreset} from './types';
import {PAL, TIMES} from './palette';
import {B, PropRenderer} from './props';
import {checkerTexture, plankTexture} from './face';

const Sky: React.FC<{top: string; bottom: string}> = ({top, bottom}) => {
  const mat = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {top: {value: new THREE.Color(top)}, bottom: {value: new THREE.Color(bottom)}},
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6+0.15, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, h), 1.0); }',
      }),
    [top, bottom],
  );
  return (
    <mesh material={mat} renderOrder={-10}>
      <sphereGeometry args={[200, 24, 16]} />
    </mesh>
  );
};

export const Lighting: React.FC<{time: TimePreset}> = ({time}) => {
  const T = TIMES[time] ?? TIMES.day;
  return (
    <>
      <Sky top={T.skyTop} bottom={T.skyBottom} />
      {T.fog && <fog attach="fog" args={[T.fog.color, T.fog.near, T.fog.far]} />}
      <hemisphereLight args={[T.ambient, T.groundBounce, T.ambientIntensity]} />
      <directionalLight
        position={T.sunPos}
        color={T.sun}
        intensity={T.sunIntensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />
    </>
  );
};

const Ground: React.FC<{color: string; color2: string; seed?: number; size?: number; pos?: [number, number, number]; tiles?: number}> = ({color, color2, seed = 1, size = 80, pos = [0, 0, 0], tiles = 16}) => {
  const tex = React.useMemo(() => checkerTexture(color, color2, tiles, seed), [color, color2, tiles, seed]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={pos} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshLambertMaterial map={tex} />
    </mesh>
  );
};

const Room: React.FC<{wall: string; floor: string; walls: Array<'back' | 'left' | 'right'>; light?: boolean; hw?: number}> = ({wall, floor, walls, light, hw}) => {
  const tex = React.useMemo(() => plankTexture(floor, '#' + new THREE.Color(floor).multiplyScalar(0.9).getHexString(), [4, 5]), [floor]);
  const low = '#' + new THREE.Color(wall).multiplyScalar(light ? 0.85 : 0.72).getHexString();
  const W = (hw ?? 4.2) + 1, H = 3.2, Z0 = -3.5, Z1 = 6;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (Z0 + Z1) / 2]} receiveShadow>
        <planeGeometry args={[W * 2 - 2, Z1 - Z0]} />
        <meshLambertMaterial map={tex} />
      </mesh>
      {walls.includes('back') && (
        <group position={[0, 0, Z0]}>
          <B p={[0, H / 2 + 0.55, 0]} s={[W * 2 - 2, H - 1.1, 0.2]} c={wall} shadow={false} />
          <B p={[0, 0.55, 0]} s={[W * 2 - 2, 1.1, 0.22]} c={low} shadow={false} />
        </group>
      )}
      {walls.includes('left') && (
        <group position={[-W + 1, 0, (Z0 + Z1) / 2]}>
          <B p={[0, H / 2 + 0.55, 0]} s={[0.2, H - 1.1, Z1 - Z0]} c={wall} shadow={false} />
          <B p={[0, 0.55, 0]} s={[0.22, 1.1, Z1 - Z0]} c={low} shadow={false} />
        </group>
      )}
      {walls.includes('right') && (
        <group position={[W - 1, 0, (Z0 + Z1) / 2]}>
          <B p={[0, H / 2 + 0.55, 0]} s={[0.2, H - 1.1, Z1 - Z0]} c={wall} shadow={false} />
          <B p={[0, 0.55, 0]} s={[0.22, 1.1, Z1 - Z0]} c={low} shadow={false} />
        </group>
      )}
    </group>
  );
};

const River: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -7]} receiveShadow>
    <planeGeometry args={[80, 3]} />
    <meshLambertMaterial color="#2E78C8" />
  </mesh>
);

const Clouds: React.FC<{n: number}> = ({n}) => {
  const items: React.ReactNode[] = [];
  let s = 17;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < n; i++) items.push(<PropRenderer key={i} spec={{type: 'cloud', pos: [(r() - 0.5) * 50, 9 + r() * 5, -18 - r() * 12], scale: 0.9 + r() * 1.2}} />);
  return <>{items}</>;
};

export const SetRenderer: React.FC<{scene: SceneSpec}> = ({scene}) => {
  const s = scene.set;
  switch (s.type) {
    case 'room':
    case 'classroom':
      return <Room wall={s.wall ?? (s.type === 'classroom' ? '#E4D5AE' : PAL.wallWarm)} floor={s.floor ?? PAL.floorWood} walls={s.walls ?? ['back', 'left', 'right']} light={s.type === 'classroom'} hw={s.halfWidth} />;
    case 'road':
      return (
        <>
          <Ground color={s.ground ?? PAL.grass} color2={PAL.grass2} seed={3} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.015, 0]} receiveShadow>
            <planeGeometry args={[3.2, 80]} />
            <meshLambertMaterial map={checkerTexture('#C98B52', '#BC7E45', 6, 5)} />
          </mesh>
          {s.river !== false && <River />}
          <Clouds n={s.clouds ?? 4} />
        </>
      );
    case 'outdoor':
      return (
        <>
          <Ground color={s.ground ?? PAL.grass} color2={PAL.grass2} seed={1} />
          {s.river !== false && <River />}
          <Clouds n={s.clouds ?? 4} />
        </>
      );
    case 'void':
    default:
      return <Ground color={s.floor ?? '#CFC6B5'} color2={s.floor ?? '#CFC6B5'} seed={1} />;
  }
};

export const defaultTime = (scene: SceneSpec): TimePreset => scene.time ?? (scene.set.type === 'room' || scene.set.type === 'classroom' ? 'warm_interior' : 'day');
