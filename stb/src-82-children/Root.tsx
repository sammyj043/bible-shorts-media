import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {KidsEp, KIDS_FRAMES} from './three/Children';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="children" component={KidsEp} durationInFrames={KIDS_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
