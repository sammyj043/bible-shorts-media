import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {JoashEp, JA_FRAMES} from './three/Joash';

export const Root: React.FC = () => (
  <>
    <Composition id="Joash" component={JoashEp} durationInFrames={JA_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
