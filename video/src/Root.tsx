import React from 'react';
import { Composition } from 'remotion';
import { GestryDemoVideo } from './GestryDemoVideo';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="GestryDemo"
      component={GestryDemoVideo}
      durationInFrames={960}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
