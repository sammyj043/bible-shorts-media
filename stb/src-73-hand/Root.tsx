import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {HandEp, HA_FRAMES} from './three/Hand';

export const Root: React.FC = () => (
  <>
    <Composition id="hand" component={HandEp} durationInFrames={HA_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
