import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {MarthaEp, MA_FRAMES} from './three/Martha';

export const Root: React.FC = () => (
  <>
    <Composition id="martha" component={MarthaEp} durationInFrames={MA_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
