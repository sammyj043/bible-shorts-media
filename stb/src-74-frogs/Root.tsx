import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {FrogsEp, FROGS_FRAMES} from './three/Frogs';

export const Root: React.FC = () => (
  <>
    <Composition id="frogs" component={FrogsEp} durationInFrames={FROGS_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
