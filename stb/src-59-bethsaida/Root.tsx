import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {BethEp, BETH_FRAMES} from './three/Bethsaida';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="bethsaida" component={BethEp} durationInFrames={BETH_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
