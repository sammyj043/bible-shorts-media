import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {EarEp, EAR_FRAMES} from './three/Ear';
export const Root: React.FC = () => (
  <>
    <Composition id="Ear" component={EarEp} durationInFrames={EAR_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
