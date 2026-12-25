import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {BargainEp, BARGAIN_FRAMES} from './three/Bargain';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="bargain" component={BargainEp} durationInFrames={BARGAIN_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
