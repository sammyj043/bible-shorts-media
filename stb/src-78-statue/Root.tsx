import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {StatueEp, ST_FRAMES} from './three/Statue';

export const Root: React.FC = () => (
  <>
    <Composition id="Statue" component={StatueEp} durationInFrames={ST_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
