import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {LeahEp, LEAH_FRAMES} from './three/Leah';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="leah" component={LeahEp} durationInFrames={LEAH_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
