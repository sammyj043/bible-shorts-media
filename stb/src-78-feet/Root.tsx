import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {FeetEp, FE_FRAMES} from './three/Feet';

export const Root: React.FC = () => (
  <>
    <Composition id="feet" component={FeetEp} durationInFrames={FE_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
