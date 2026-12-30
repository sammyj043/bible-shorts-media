import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {UzziahEp, UZ_FRAMES} from './three/Uzziah';

export const Root: React.FC = () => (
  <>
    <Composition id="Uzziah" component={UzziahEp} durationInFrames={UZ_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
