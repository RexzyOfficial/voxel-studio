import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {TimingChunk} from './types';
import {PAL} from './palette';

export const FONT_FAMILY = "'Lilita One', 'Impact', 'Arial Black', sans-serif";

const POS: Record<string, React.CSSProperties> = {
  lower: {left: 0, right: 0, bottom: '17%', justifyContent: 'center', textAlign: 'center'},
  lower_left: {left: '7%', width: '78%', bottom: '10%', justifyContent: 'flex-start', textAlign: 'left'},
  center: {left: 0, right: 0, top: '38%', justifyContent: 'center', textAlign: 'center'},
  upper: {left: 0, right: 0, top: '12%', justifyContent: 'center', textAlign: 'center'},
};

export const Subtitles: React.FC<{
  chunks: TimingChunk[];
  sceneStart: number; // seconds
  position?: 'lower' | 'lower_left' | 'center' | 'upper';
  sizePx?: number;
}> = ({chunks, sceneStart, position = 'lower', sizePx = 104}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const now = sceneStart + frame / fps;
  const idx = chunks.findIndex((c) => now >= c.start - 0.001 && now < c.end);
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const f = Math.max(0, (now - chunk.start) * fps);
  const pop = spring({frame: f, fps, config: {damping: 11, stiffness: 260, mass: 0.55}});
  const scale = 0.72 + 0.28 * pop;
  return (
    <div style={{position: 'absolute', display: 'flex', ...POS[position]}}>
      <div
        style={{
          fontFamily: FONT_FAMILY,
          fontSize: sizePx,
          lineHeight: 1.02,
          textTransform: 'uppercase',
          maxWidth: '88%',
          transform: `scale(${scale})`,
          transformOrigin: position === 'lower_left' ? 'left center' : 'center center',
          letterSpacing: 1,
        }}
      >
        {chunk.words.map((w, i) => {
          const wf = (now - w.start) * fps;
          const op = Math.min(1, Math.max(0, wf / 4 + 0.12));
          const visible = i === 0 || now >= w.start - 0.02;
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                marginRight: '0.28em',
                opacity: visible ? op : 0,
                color: w.emph ? PAL.subtitleOrange : '#FFFFFF',
                WebkitTextStroke: `${Math.round(sizePx * 0.15)}px ${w.emph ? '#3D1F08' : '#000000'}`,
                paintOrder: 'stroke fill',
                textShadow: `0 ${Math.round(sizePx * 0.07)}px 0 ${w.emph ? '#3D1F08' : '#000000'}`,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
