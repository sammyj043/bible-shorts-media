import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {CalfEp, CALF_FRAMES} from './three/Calf';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="calf" component={CalfEp} durationInFrames={CALF_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
