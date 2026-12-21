import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {SimEp, SIM_FRAMES} from './three/Simon';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="simon" component={SimEp} durationInFrames={SIM_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
