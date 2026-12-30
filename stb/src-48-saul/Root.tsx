import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {SaulEp, SAUL_FRAMES} from './three/Saul';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="saul" component={SaulEp} durationInFrames={SAUL_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
