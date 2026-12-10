import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { SceneAiAssistant } from './scenes/SceneAiAssistant';
import { SceneClosing } from './scenes/SceneClosing';
import { SceneEyeExpressions } from './scenes/SceneEyeExpressions';
import { SceneGestures } from './scenes/SceneGestures';
import { SceneIntro } from './scenes/SceneIntro';
import { SceneMediaNotch } from './scenes/SceneMediaNotch';
import { ScenePrivacyLight } from './scenes/ScenePrivacyLight';
import { SceneTimerShelf } from './scenes/SceneTimerShelf';

export const GestryDemoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0B0A' }}>
      <Audio src={staticFile('sfx-track.wav')} volume={0.85} />

      <Sequence from={0} durationInFrames={150}>
        <SceneIntro />
      </Sequence>

      <Sequence from={150} durationInFrames={270}>
        <SceneMediaNotch />
      </Sequence>

      <Sequence from={420} durationInFrames={300}>
        <SceneEyeExpressions />
      </Sequence>

      <Sequence from={720} durationInFrames={240}>
        <SceneGestures />
      </Sequence>

      <Sequence from={960} durationInFrames={330}>
        <SceneTimerShelf />
      </Sequence>

      <Sequence from={1290} durationInFrames={330}>
        <SceneAiAssistant />
      </Sequence>

      <Sequence from={1620} durationInFrames={270}>
        <ScenePrivacyLight />
      </Sequence>

      <Sequence from={1890} durationInFrames={210}>
        <SceneClosing />
      </Sequence>
    </AbsoluteFill>
  );
};
