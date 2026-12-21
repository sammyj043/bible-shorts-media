import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {EstherEp, EST_FRAMES} from './three/Esther';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="esther" component={EstherEp} durationInFrames={EST_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
