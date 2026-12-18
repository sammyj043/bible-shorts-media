import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {GrassEp, GR_FRAMES} from './three/Grass';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="grass" component={GrassEp} durationInFrames={GR_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
