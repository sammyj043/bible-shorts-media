import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {FreedEp, FREED_FRAMES} from './three/Freed';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="freed" component={FreedEp} durationInFrames={FREED_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
