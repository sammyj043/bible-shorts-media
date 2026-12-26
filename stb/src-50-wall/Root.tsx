import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {NehEp, NEH_FRAMES} from './three/Nehemiah';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="nehemiah" component={NehEp} durationInFrames={NEH_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
