import React, {useLayoutEffect, useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import type {SceneSpec, VideoSpec} from './types';
import {sampleActor, actionBlend} from './anim';
import {makeCamera} from './camera';
import {Character} from './Character';
import {PropRenderer} from './props';
import {Lighting, SetRenderer, defaultTime} from './sets';

const CameraRig: React.FC<{scene: SceneSpec; durationInFrames: number}> = ({scene, durationInFrames}) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const cam = useMemo(() => makeCamera(scene.camera, scene.actors ?? []), [scene]);
  const p = frame / Math.max(1, durationInFrames - 1);
  const r = cam(p, frame);
  useLayoutEffect(() => {
    const rad = (r.roll * Math.PI) / 180;
    camera.position.set(r.pos[0], r.pos[1], r.pos[2]);
    camera.up.set(Math.sin(rad), Math.cos(rad), 0);
    camera.lookAt(r.look[0], r.look[1], r.look[2]);
    camera.fov = r.fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

export const Scene3D: React.FC<{
  scene: SceneSpec;
  video: VideoSpec;
  width: number;
  height: number;
  durationInFrames: number;
}> = ({scene, video, width, height, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = frame / Math.max(1, durationInFrames - 1);
  const t = frame / fps;
  const time = defaultTime(scene);

  return (
    <ThreeCanvas width={width} height={height} shadows="soft" camera={{fov: 40, near: 0.1, far: 400, position: [0, 2, 8]}} style={{width, height}}>
      <CameraRig scene={scene} durationInFrames={durationInFrames} />
      <Lighting time={time} />
      <SetRenderer scene={scene} />
      {(scene.props ?? []).map((pr, i) => <PropRenderer key={i} spec={pr} />)}
      {(scene.actors ?? []).map((a, i) => {
        const spec = video.characters[a.who];
        if (!spec) return null;
        const st = sampleActor(a, p);
        const bl = actionBlend(a, p, durationInFrames / fps);
        return (
          <Character
            key={`${a.who}-${i}`}
            name={a.who}
            spec={spec}
            pos={st.pos}
            rotY={st.rotY}
            action={st.action}
            prevAction={bl.prev}
            blend={bl.k}
            expression={st.expression}
            speak={a.speak}
            time={t + i * 0.37}
            scale={a.scale}
          />
        );
      })}
    </ThreeCanvas>
  );
};
