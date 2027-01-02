import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {TablesEp, TB_FRAMES} from './three/Tables';

export const Root: React.FC = () => (
  <>
    <Composition id="Tables" component={TablesEp} durationInFrames={TB_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
