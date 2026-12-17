import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {ChoirEp, CHOIR_FRAMES} from './three/Choir';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="choir" component={ChoirEp} durationInFrames={CHOIR_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
