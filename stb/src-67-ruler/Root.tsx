import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {RulerEp, RUL_FRAMES} from './three/Ruler';

export const Root: React.FC = () => (
  <>
    <Composition id="ruler" component={RulerEp} durationInFrames={RUL_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
