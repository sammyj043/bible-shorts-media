import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {ShunemEp, SHUNEM_FRAMES} from './three/Shunem';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="shunem" component={ShunemEp} durationInFrames={SHUNEM_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
