import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './engine/core';
import {FeedEp, FEED_FRAMES} from './three/Feed';

// One episode registered at a time keeps bundling fast. Swap in another episode's component to re-render it.
export const Root: React.FC = () => (
  <>
    <Composition id="feed" component={FeedEp} durationInFrames={FEED_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
