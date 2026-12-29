import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {JosiahEp, JO_FRAMES} from './three/Josiah';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="josiah" component={JosiahEp} durationInFrames={JO_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
