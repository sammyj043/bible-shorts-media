import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {MephEp, MEPH_FRAMES} from './three/Meph';

export const Root: React.FC = () => (
  <>
    <Composition id="meph" component={MephEp} durationInFrames={MEPH_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
