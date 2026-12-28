import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {ZarephathEp, ZAR_FRAMES} from './three/Zarephath';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="zarephath" component={ZarephathEp} durationInFrames={ZAR_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
