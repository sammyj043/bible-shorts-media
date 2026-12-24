import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {AnointEp, ANOINT_FRAMES} from './three/Anoint';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="anoint" component={AnointEp} durationInFrames={ANOINT_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
