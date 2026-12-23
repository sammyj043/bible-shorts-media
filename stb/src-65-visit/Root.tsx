import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {VisitEp, VS_FRAMES} from './three/Visit';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="visit" component={VisitEp} durationInFrames={VS_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
