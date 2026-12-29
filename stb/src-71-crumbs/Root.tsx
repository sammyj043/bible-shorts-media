import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {CrumbsEp, CR_FRAMES} from './three/Crumbs';

export const Root: React.FC = () => (
  <>
    <Composition id="crumbs" component={CrumbsEp} durationInFrames={CR_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
