import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {AthEp, ATH_FRAMES} from './three/Athens';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="athens" component={AthEp} durationInFrames={ATH_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
