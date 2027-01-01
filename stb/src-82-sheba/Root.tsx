import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {ShebaEp, SB_FRAMES} from './three/Sheba';

export const Root: React.FC = () => (
  <>
    <Composition id="Sheba" component={ShebaEp} durationInFrames={SB_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
