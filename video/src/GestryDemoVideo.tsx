import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { SceneClosing } from './scenes/SceneClosing';
import { SceneGestures } from './scenes/SceneGestures';
import { SceneIntro } from './scenes/SceneIntro';
import { SceneMediaNotch } from './scenes/SceneMediaNotch';
import { ScenePrivacyLight } from './scenes/ScenePrivacyLight';
import { SceneTimerShelf } from './scenes/SceneTimerShelf';

export const GestryDemoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0B0A' }}>
      <Audio src={staticFile('sfx-track.wav')} volume={0.85} />

      <Sequence from={0} durationInFrames={120}>
        <SceneIntro />
      </Sequence>

      <Sequence from={120} durationInFrames={180}>
        <SceneMediaNotch />
      </Sequence>

      <Sequence from={300} durationInFrames={180}>
        <SceneGestures />
      </Sequence>

      <Sequence from={480} durationInFrames={150}>
        <SceneTimerShelf />
      </Sequence>

      <Sequence from={630} durationInFrames={150}>
        <ScenePrivacyLight />
      </Sequence>

      <Sequence from={780} durationInFrames={180}>
        <SceneClosing />
      </Sequence>
    </AbsoluteFill>
  );
};
