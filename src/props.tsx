import React from 'react';
import * as THREE from 'three';
import type {PropSpec} from './types';
import {PAL} from './palette';
import {paperTexture} from './face';

type V3 = [number, number, number];

export function B({p, s, c, shadow = true, receive = true}: {p: V3; s: V3; c: string; shadow?: boolean; receive?: boolean}) {
  return (
    <mesh position={p} castShadow={shadow} receiveShadow={receive}>
      <boxGeometry args={s} />
      <meshLambertMaterial color={c} />
    </mesh>
  );
}

function rnd(seed: number) {
  let s = seed * 9301 + 49297;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

const Table: React.FC<PropSpec> = ({color = '#B97A3E', size = [1.8, 0.9, 1]}) => {
  const [w, h, d] = size;
  return (
    <group>
      <B p={[0, h - 0.05, 0]} s={[w, 0.1, d]} c={color} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
        <B key={i} p={[x * (w / 2 - 0.07), (h - 0.1) / 2, z * (d / 2 - 0.07)]} s={[0.1, h - 0.1, 0.1]} c={color} />
      ))}
    </group>
  );
};

const Chair: React.FC<PropSpec> = ({color = '#2B3550'}) => (
  <group>
    <B p={[0, 0.4, 0]} s={[0.5, 0.07, 0.5]} c={color} />
    <B p={[0, 0.75, -0.22]} s={[0.5, 0.65, 0.06]} c={color} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <B key={i} p={[x * 0.21, 0.2, z * 0.21]} s={[0.06, 0.4, 0.06]} c={color} />)}
  </group>
);

const Shelf: React.FC<PropSpec> = ({color = '#9A6034', seed = 3}) => {
  const r = rnd(seed);
  const cols = ['#E0A010', '#2E78B8', '#C62828', '#E86A10', '#7B3FA0', '#2E8B3A', '#E0A010', '#2E78B8', '#C62828'];
  let x = -0.95;
  const books: React.ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const w = 0.12 + r() * 0.06; const h = 0.35 + r() * 0.25;
    books.push(<B key={i} p={[x + w / 2, 0.05 + h / 2, 0]} s={[w, h, 0.28]} c={cols[i % cols.length]} />);
    x += w + 0.03;
  }
  return (
    <group>
      <B p={[0, 0, 0]} s={[2.1, 0.06, 0.4]} c={color} />
      {books}
    </group>
  );
};

const WindowP: React.FC<PropSpec> = ({color = '#F2EEE4', color2 = '#FFB777', size = [1.3, 1.2, 0.1]}) => {
  const [w, h, d] = size;
  return (
    <group>
      <B p={[0, 0, 0]} s={[w, h, d * 0.5]} c={color2} shadow={false} />
      <B p={[0, h / 2, 0.02]} s={[w + 0.1, 0.07, d]} c={color} shadow={false} />
      <B p={[0, -h / 2, 0.02]} s={[w + 0.1, 0.07, d]} c={color} shadow={false} />
      <B p={[-w / 2, 0, 0.02]} s={[0.07, h, d]} c={color} shadow={false} />
      <B p={[w / 2, 0, 0.02]} s={[0.07, h, d]} c={color} shadow={false} />
      <B p={[0, 0, 0.03]} s={[0.05, h, d * 0.8]} c={color} shadow={false} />
      <B p={[0, 0, 0.03]} s={[w, 0.05, d * 0.8]} c={color} shadow={false} />
    </group>
  );
};

const Curtain: React.FC<PropSpec> = ({color = '#E0A010'}) => (
  <group>
    <B p={[0, 0.9, 0]} s={[0.4, 1.8, 0.08]} c={color} shadow={false} />
    <B p={[0.5, 1.82, 0]} s={[1.6, 0.04, 0.05]} c="#8A5A30" shadow={false} />
  </group>
);

const Rug: React.FC<PropSpec> = ({color = '#587A78', size = [2.4, 0.03, 1.6]}) => <B p={[0, 0.015, 0]} s={size} c={color} shadow={false} />;

const Umbrella: React.FC<PropSpec> = ({color = PAL.umbrellaRed, color2 = PAL.umbrellaCream}) => {
  const segs = 12;
  const wedges: React.ReactNode[] = [];
  for (let i = 0; i < segs; i++) {
    wedges.push(
      <mesh key={i} position={[0, 2.35, 0]} rotation={[0, (i / segs) * Math.PI * 2, 0]} castShadow>
        <coneGeometry args={[1.6, 0.55, 1, 1, true, 0, (Math.PI * 2) / segs]} />
        <meshLambertMaterial color={i % 2 ? color2 : color} side={THREE.DoubleSide} flatShading />
      </mesh>,
    );
  }
  return (
    <group>
      <B p={[0, 1.15, 0]} s={[0.07, 2.3, 0.07]} c="#E8E4DA" />
      {wedges}
    </group>
  );
};

const Stall: React.FC<PropSpec> = (p) => (
  <group>
    <Table {...p} size={[1.5, 0.85, 0.9]} />
    <group position={[0, 0.85, 0]}>
      <B p={[-0.3, 0.05, 0]} s={[0.5, 0.1, 0.3]} c={PAL.cobalt} />
      <B p={[-0.38, 0.14, 0]} s={[0.1, 0.08, 0.08]} c="#EDE9D4" />
      <B p={[-0.22, 0.14, 0]} s={[0.1, 0.08, 0.08]} c="#EDE9D4" />
      <B p={[0.3, 0.04, 0.1]} s={[0.5, 0.05, 0.12]} c="#D9468A" />
      <B p={[0.3, 0.09, -0.05]} s={[0.5, 0.05, 0.12]} c="#2E9B5A" />
      <B p={[0.3, 0.14, -0.2]} s={[0.5, 0.05, 0.12]} c="#E0A010" />
    </group>
    <group position={[0.1, 0, -0.9]}><Umbrella {...p} /></group>
  </group>
);

const Bamboo: React.FC<PropSpec> = ({seed = 2, scale = 1}) => {
  const r = rnd(seed);
  const stalks: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const h = (2.2 + r() * 1.8) * scale; const x = (r() - 0.5) * 0.7; const z = (r() - 0.5) * 0.7;
    stalks.push(<B key={i} p={[x, h / 2, z]} s={[0.06, h, 0.06]} c="#5D9A3A" />);
    for (let j = 1; j < 4; j++) stalks.push(<B key={`${i}-${j}`} p={[x + 0.12, (h * j) / 4, z]} s={[0.22, 0.04, 0.05]} c="#8BC34A" shadow={false} />);
  }
  return <group>{stalks}</group>;
};

const Palm: React.FC<PropSpec> = ({scale = 1}) => (
  <group scale={scale}>
    <B p={[0, 1.2, 0]} s={[0.22, 2.4, 0.22]} c="#9A7A4A" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <group key={i} position={[0, 2.4, 0]} rotation={[0, (i * Math.PI) / 3, 0.5]}>
        <B p={[0.5, 0, 0]} s={[1.1, 0.04, 0.22]} c="#3F9A3A" shadow={false} />
      </group>
    ))}
  </group>
);

const Tree: React.FC<PropSpec> = ({scale = 1, color = '#3E9A3A'}) => (
  <group scale={scale}>
    <B p={[0, 0.8, 0]} s={[0.3, 1.6, 0.3]} c="#7A5230" />
    <B p={[0, 2.0, 0]} s={[1.5, 1.2, 1.5]} c={color} />
    <B p={[0, 2.8, 0]} s={[0.9, 0.7, 0.9]} c={color} />
  </group>
);

const Cloud: React.FC<PropSpec> = ({scale = 1}) => (
  <group scale={scale}>
    <B p={[0, 0, 0]} s={[3, 0.5, 1.2]} c="#F8F8F8" shadow={false} receive={false} />
    <B p={[0.6, 0.4, 0]} s={[1.6, 0.5, 1]} c="#FFFFFF" shadow={false} receive={false} />
  </group>
);

const Lamp: React.FC<PropSpec> = () => (
  <group>
    <B p={[0, 2.2, 0]} s={[0.12, 4.4, 0.12]} c="#33384A" />
    <B p={[0.4, 4.4, 0]} s={[1, 0.1, 0.2]} c="#33384A" />
    <B p={[0.8, 4.34, 0]} s={[0.3, 0.1, 0.25]} c="#FFF2B0" shadow={false} />
  </group>
);

const Fence: React.FC<PropSpec> = ({size = [4, 0.9, 0.12], color = '#CFCBBF', color2 = '#2E78B8'}) => (
  <group>
    <B p={[0, size[1] / 2, 0]} s={[size[0], size[1], size[2]]} c={color} />
    <B p={[0, size[1] + 0.2, 0]} s={[size[0], 0.05, 0.05]} c={color2} />
    {Array.from({length: Math.floor(size[0] / 0.6)}).map((_, i) => <B key={i} p={[-size[0] / 2 + 0.3 + i * 0.6, size[1] + 0.1, 0]} s={[0.05, 0.2, 0.05]} c={color2} />)}
  </group>
);

const House: React.FC<PropSpec> = ({size = [4, 3, 3.5], color = '#D8CFB0', color2 = '#2E78B8'}) => (
  <group>
    <B p={[0, size[1] / 2, 0]} s={size} c={color} />
    <B p={[-size[0] / 4, size[1] / 2 + 0.2, size[2] / 2 + 0.02]} s={[0.9, 1, 0.05]} c={color2} shadow={false} />
    <B p={[size[0] / 4, size[1] / 2 - 0.3, size[2] / 2 + 0.02]} s={[0.9, 1.8, 0.05]} c="#8A5A30" shadow={false} />
    <B p={[0, size[1] + 0.1, 0]} s={[size[0] + 0.3, 0.2, size[2] + 0.3]} c="#9A4A2E" />
  </group>
);

const Paper: React.FC<PropSpec> = ({text = 'PR', lines = [], size = [0.9, 0.02, 0.65]}) => {
  const tex = paperTexture(text, lines);
  const base = new THREE.MeshLambertMaterial({color: '#EADFC9'});
  const top = new THREE.MeshLambertMaterial({map: tex});
  return (
    <mesh castShadow receiveShadow material={[base, base, top, base, base, base]}>
      <boxGeometry args={size} />
    </mesh>
  );
};

const Pencil: React.FC<PropSpec> = ({color = '#E8B010'}) => (
  <group>
    <B p={[0, 0, 0]} s={[0.6, 0.05, 0.05]} c={color} />
    <B p={[0.32, 0, 0]} s={[0.06, 0.05, 0.05]} c="#E8C9A0" />
    <B p={[-0.32, 0, 0]} s={[0.06, 0.05, 0.05]} c="#E86A6A" />
  </group>
);

const Eraser: React.FC<PropSpec> = ({color = '#F6F2E8'}) => (
  <group>
    <B p={[0, 0, 0]} s={[0.22, 0.1, 0.12]} c={color} />
    <B p={[0, 0, 0]} s={[0.23, 0.1, 0.05]} c="#3E6FD0" />
  </group>
);

const Bench: React.FC<PropSpec> = ({color = '#9A6A3A'}) => (
  <group>
    <B p={[0, 0.45, 0]} s={[1.6, 0.08, 0.5]} c={color} />
    <B p={[-0.7, 0.22, 0]} s={[0.1, 0.44, 0.45]} c={color} />
    <B p={[0.7, 0.22, 0]} s={[0.1, 0.44, 0.45]} c={color} />
  </group>
);

const Bed: React.FC<PropSpec> = ({color = '#3E6FD0'}) => (
  <group>
    <B p={[0, 0.25, 0]} s={[1.2, 0.3, 2.2]} c="#8A5A30" />
    <B p={[0, 0.48, 0.1]} s={[1.1, 0.16, 2]} c={color} />
    <B p={[0, 0.6, -0.8]} s={[0.8, 0.12, 0.45]} c="#F4F1E8" />
  </group>
);

const Door: React.FC<PropSpec> = ({color = '#8A5A30'}) => (
  <group>
    <B p={[0, 1.05, 0]} s={[1, 2.1, 0.08]} c={color} shadow={false} />
    <B p={[0.35, 1.0, 0.06]} s={[0.07, 0.07, 0.05]} c="#E0C060" shadow={false} />
  </group>
);

const Board: React.FC<PropSpec> = ({color = '#2F5A3E', text = ''}) => (
  <group>
    <B p={[0, 1.4, 0]} s={[2.6, 1.3, 0.08]} c={color} shadow={false} />
    <B p={[0, 0.72, 0.03]} s={[2.7, 0.06, 0.1]} c="#9A6A3A" shadow={false} />
    {text ? null : null}
  </group>
);

const Sign: React.FC<PropSpec> = ({color = '#B97A3E', color2 = '#F4F1E8'}) => (
  <group>
    <B p={[0, 0.8, 0]} s={[0.1, 1.6, 0.1]} c="#7A5230" />
    <B p={[0, 1.5, 0.06]} s={[1, 0.5, 0.06]} c={color} />
    <B p={[0, 1.5, 0.1]} s={[0.8, 0.3, 0.02]} c={color2} shadow={false} />
  </group>
);

const Book: React.FC<PropSpec> = ({color = '#C62828'}) => (
  <group>
    <B p={[0, 0, 0]} s={[0.3, 0.06, 0.4]} c={color} />
    <B p={[0.01, 0.005, 0]} s={[0.27, 0.05, 0.37]} c="#F6EAD8" />
  </group>
);

const BoxProp: React.FC<PropSpec> = ({size = [1, 1, 1], color = '#C98B52'}) => <B p={[0, size[1] / 2, 0]} s={size} c={color} />;

const Voxels: React.FC<PropSpec> = ({boxes = []}) => <group>{boxes.map((b, i) => <B key={i} p={b.pos} s={b.size} c={b.color} />)}</group>;

/* ---------- v2 props: mirror, hanging lamp, doorway, picture, clock ---------- */
function MB({p, s, c, o = 1, rz = 0}: {p: V3; s: V3; c: string; o?: number; rz?: number}) {
  return (
    <mesh position={p} rotation={[0, 0, rz]}>
      <boxGeometry args={s} />
      <meshBasicMaterial color={c} transparent={o < 1} opacity={o} />
    </mesh>
  );
}

const CRACKS: Array<[number, number, number, number]> = [
  // x, y(from glass centre), angle(deg), length
  [-0.25, 0.55, 20, 0.7], [0.3, -0.2, -35, 0.75], [-0.1, -0.6, 70, 0.6], [0.4, 0.7, 115, 0.65], [-0.45, -0.1, -15, 0.6],
  [0.05, 0.15, 48, 0.8], [0.35, -0.7, 10, 0.55], [-0.35, 0.85, -60, 0.55], [0.0, -0.35, 95, 0.7],
];

const Mirror: React.FC<PropSpec> = ({color = '#5A3A24', color2 = '#BDE7F3', size = [1.5, 2.2, 0.14], count = 0}) => {
  const glow = true;
  const [w, h] = size;
  const cy = h / 2 + 0.12;
  const items: React.ReactNode[] = [];
  for (let i = 0; i < Math.min(count, CRACKS.length); i++) {
    const [x, y, ang, len] = CRACKS[i];
    const rz = (ang * Math.PI) / 180;
    items.push(<MB key={`d${i}`} p={[x * w * 0.6, cy + y * h * 0.4, 0.066]} s={[len, 0.055, 0.004]} c="#2A2140" rz={rz} />);
    items.push(<MB key={`w${i}`} p={[x * w * 0.6, cy + y * h * 0.4, 0.07]} s={[len, 0.022, 0.004]} c="#FFFFFF" rz={rz} />);
    if (i >= 3) items.push(<MB key={`b${i}`} p={[x * w * 0.6 + 0.12, cy + y * h * 0.4 + 0.1, 0.07]} s={[len * 0.5, 0.018, 0.004]} c="#FFFFFF" rz={rz + 0.9} />);
  }
  return (
    <group>
      <B p={[0, cy, 0]} s={[w + 0.24, h + 0.24, 0.12]} c={color} />
      <MB p={[0, cy, 0.045]} s={[w, h, 0.04]} c={color2} />
      <MB p={[-0.25, cy + 0.2, 0.066]} s={[0.22, h * 0.8, 0.004]} c="#FFFFFF" o={0.28} rz={0.45} />
      <MB p={[0.1, cy + 0.2, 0.066]} s={[0.08, h * 0.8, 0.004]} c="#FFFFFF" o={0.22} rz={0.45} />
      {items}
      <B p={[0, 0.06, 0.12]} s={[w + 0.4, 0.12, 0.3]} c={color} />
      {glow && <pointLight color="#A8E8FF" intensity={count >= 4 ? 1.0 : 0.5} distance={12} position={[0, cy + 0.3, 2.6]} />}
    </group>
  );
};

const HangLamp: React.FC<PropSpec> = ({color = '#D9722A'}) => (
  <group>
    <B p={[0, 0.9, 0]} s={[0.03, 1.8, 0.03]} c="#2A2A2A" shadow={false} />
    <B p={[0, 0, 0]} s={[0.55, 0.2, 0.55]} c={color} shadow={false} />
    <B p={[0, 0.16, 0]} s={[0.3, 0.14, 0.3]} c={color} shadow={false} />
    <MB p={[0, -0.12, 0]} s={[0.22, 0.08, 0.22]} c="#FFF1B8" />
    <pointLight color="#FFD7A0" intensity={4} distance={9} position={[0, -0.4, 0]} />
  </group>
);

const Doorway: React.FC<PropSpec> = ({color = '#7A4A26', color2 = '#FFF0CC'}) => (
  <group>
    <MB p={[0, 1.05, -0.15]} s={[1.0, 2.1, 0.04]} c={color2} />
    <B p={[-0.55, 1.1, 0]} s={[0.12, 2.3, 0.2]} c={color} shadow={false} />
    <B p={[0.55, 1.1, 0]} s={[0.12, 2.3, 0.2]} c={color} shadow={false} />
    <B p={[0, 2.22, 0]} s={[1.22, 0.12, 0.2]} c={color} shadow={false} />
  </group>
);

const Picture: React.FC<PropSpec> = ({color = '#6A4326', size = [0.7, 0.55, 0.05]}) => {
  const [w, h] = size;
  return (
    <group>
      <B p={[0, 0, 0]} s={[w + 0.1, h + 0.1, 0.05]} c={color} shadow={false} />
      <MB p={[0, 0.07, 0.03]} s={[w, h * 0.6, 0.01]} c="#7EC0F0" />
      <MB p={[0, -h * 0.25, 0.035]} s={[w, h * 0.35, 0.01]} c="#6BC22A" />
      <MB p={[-w * 0.25, 0.1, 0.04]} s={[0.12, 0.12, 0.01]} c="#FFD24A" />
    </group>
  );
};

const Clock: React.FC<PropSpec> = () => (
  <group>
    <B p={[0, 0, 0]} s={[0.4, 0.4, 0.05]} c="#F4F1E8" shadow={false} />
    <MB p={[0, 0.05, 0.03]} s={[0.025, 0.14, 0.01]} c="#222" />
    <MB p={[0.05, 0, 0.03]} s={[0.1, 0.025, 0.01]} c="#222" />
  </group>
);

const Plate: React.FC<PropSpec> = () => (
  <group>
    <B p={[0, 0.02, 0]} s={[0.32, 0.04, 0.32]} c="#F4F1E8" />
    <B p={[0, 0.07, 0]} s={[0.2, 0.06, 0.2]} c="#E0A010" />
  </group>
);


const REGISTRY: Record<string, React.FC<PropSpec>> = {
  table: Table, desk: Table, chair: Chair, shelf: Shelf, window: WindowP, curtain: Curtain, rug: Rug,
  umbrella: Umbrella, stall: Stall, bamboo: Bamboo, palm: Palm, tree: Tree, cloud: Cloud, lamp_post: Lamp,
  fence: Fence, house: House, paper: Paper, pencil: Pencil, eraser: Eraser, bench: Bench, bed: Bed, door: Door,
  board: Board, sign: Sign, book: Book, box: BoxProp, voxels: Voxels,
  mirror: Mirror, hang_lamp: HangLamp, doorway: Doorway, picture: Picture, clock: Clock, plate: Plate,
};

export const PROP_TYPES = Object.keys(REGISTRY);

export const PropRenderer: React.FC<{spec: PropSpec}> = ({spec}) => {
  const C = REGISTRY[spec.type];
  if (!C) return null;
  return (
    <group position={spec.pos ?? [0, 0, 0]} rotation={[0, ((spec.rotY ?? 0) * Math.PI) / 180, 0]} scale={spec.type === 'bamboo' || spec.type === 'palm' || spec.type === 'tree' || spec.type === 'cloud' ? 1 : spec.scale ?? 1}>
      <C {...spec} />
    </group>
  );
};

