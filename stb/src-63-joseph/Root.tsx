import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {JosephEp, JP_FRAMES} from './three/JosephDream';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="joseph" component={JosephEp} durationInFrames={JP_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
