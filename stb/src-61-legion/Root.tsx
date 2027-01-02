import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {LegionEp, LEGION_FRAMES} from './three/Legion';

export const Root: React.FC = () => (
  <>
    <Composition id="legion" component={LegionEp} durationInFrames={LEGION_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
