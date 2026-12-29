import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {GibeonEp, GIB_FRAMES} from './three/Gibeon';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="gibeon" component={GibeonEp} durationInFrames={GIB_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
