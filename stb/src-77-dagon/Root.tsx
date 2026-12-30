import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {DagonEp, DG_FRAMES} from './three/Dagon';

export const Root: React.FC = () => (
  <>
    <Composition id="Dagon" component={DagonEp} durationInFrames={DG_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
