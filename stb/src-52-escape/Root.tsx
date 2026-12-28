import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {EscEp, ESC_FRAMES} from './three/Escape';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="escape" component={EscEp} durationInFrames={ESC_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
