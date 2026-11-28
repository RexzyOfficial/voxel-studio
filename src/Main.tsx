import React, {useState, useEffect} from 'react';
import {AbsoluteFill, Audio, Sequence, delayRender, continueRender, staticFile, useVideoConfig, useCurrentFrame} from 'remotion';
import type {Timing, VideoSpec} from './types';
import {Scene3D} from './Scene3D';
import {Subtitles} from './Subtitles';
import {TIMES} from './palette';
import {defaultTime} from './sets';

export type MainProps = {video: VideoSpec; timing: Timing | null};

const useFont = () => {
  const [handle] = useState(() => delayRender('font'));
  useEffect(() => {
    const f = new FontFace('Lilita One', `url(${staticFile('fonts/LilitaOne.woff2')})`);
    f.load().then(() => { (document.fonts as any).add(f); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);
};

export const Main: React.FC<MainProps> = ({video, timing}) => {
  useFont();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{background: '#000'}} />;
  const lb = video.meta.letterbox ?? 0.1;
  const bar = Math.round(height * lb);
  const activeH = height - bar * 2;
  const sfx = video.meta.sfx ?? {};
  const music = video.meta.music ?? {mood: 'none'};
  const sfxVol = sfx.volume ?? 0.7;

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile(video.meta.voiceover)} />
      {music.mood !== 'none' && (
        <Audio
          src={staticFile(music.mood === 'file' ? music.file ?? 'music.mp3' : 'music.wav')}
          loop
          loopVolumeCurveBehavior="extend"
          volume={(f) => {
            const left = durationInFrames - f;
            const fade = Math.min(1, Math.max(0, left / (fps * 1.5)));
            return (music.volume ?? 0.12) * fade * Math.min(1, f / (fps * 0.5));
          }}
        />
      )}
      {sfx.enabled !== false &&
        timing.cues.map((c, i) => (
          <Sequence key={i} from={Math.max(0, Math.round(c.t * fps))} durationInFrames={Math.round(3 * fps)} layout="none">
            <Audio src={staticFile(`sfx/${c.type}.wav`)} volume={Math.min(1, c.gain * sfxVol)} />
          </Sequence>
        ))}

      {video.scenes.map((scene, i) => {
        const ts = timing.scenes[i];
        if (!ts) return null;
        const from = Math.round(ts.start * fps);
        const dur = Math.max(1, Math.round(ts.end * fps) - from);
        const T = TIMES[defaultTime(scene)];
        const vig = scene.vignette ?? T.vignette;
        return (
          <Sequence key={scene.id} from={from} durationInFrames={dur} name={scene.id}>
            <AbsoluteFill>
              <div style={{position: 'absolute', top: bar, left: 0, width, height: activeH, overflow: 'hidden'}}>
                <Scene3D scene={scene} video={video} width={width} height={activeH} durationInFrames={dur} />
                <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,${vig}) 100%)`, pointerEvents: 'none'}} />
                <Subtitles chunks={ts.chunks} sceneStart={ts.start} position={scene.subtitle} sizePx={video.meta.subtitles?.sizePx ?? Math.round(width * 0.096)} />
              </div>
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
