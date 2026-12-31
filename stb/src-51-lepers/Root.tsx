import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {LepEp, LEP_FRAMES} from './three/Lepers';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="lepers" component={LepEp} durationInFrames={LEP_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
