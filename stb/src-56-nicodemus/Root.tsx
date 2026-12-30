import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {NicEp, NIC_FRAMES} from './three/Nicodemus';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="nicodemus" component={NicEp} durationInFrames={NIC_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
