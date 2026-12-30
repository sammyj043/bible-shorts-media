import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {EphEp, EPH_FRAMES} from './three/Ephphatha';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="ephphatha" component={EphEp} durationInFrames={EPH_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
