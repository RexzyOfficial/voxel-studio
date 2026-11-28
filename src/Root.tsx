import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Main, MainProps} from './Main';
import video from '../video.json';
import type {Timing, VideoSpec} from './types';

const spec = video as unknown as VideoSpec;

export const Root: React.FC = () => {
  return (
    <Composition
      id="Main"
      component={Main}
      width={spec.meta.width ?? 1080}
      height={spec.meta.height ?? 1920}
      fps={spec.meta.fps ?? 30}
      durationInFrames={300}
      defaultProps={{video: spec, timing: null} as MainProps}
      calculateMetadata={async ({props}) => {
        const res = await fetch(staticFile('timing.json'));
        const timing = (await res.json()) as Timing;
        const fps = props.video.meta.fps ?? 30;
        return {
          durationInFrames: Math.max(1, Math.ceil(timing.totalSeconds * fps)),
          fps,
          width: props.video.meta.width ?? 1080,
          height: props.video.meta.height ?? 1920,
          props: {...props, timing},
        };
      }}
    />
  );
};
