import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import type { Beat, BeatsDocument } from './types';
import { Hero2DData } from './engine/Hero2DData';
import { Hero25DVox } from './engine/Hero25DVox';
import { Hero3DScene } from './engine/Hero3DScene';
import { HeroKineticQuote } from './engine/HeroKineticQuote';
import { SubtitleOverlay } from './engine/SubtitleOverlay';

const renderBeatScene = (beat: Beat): React.ReactNode => {
  switch (beat.style) {
    case '2d':
      return (
        <Hero2DData
          heroTitle={beat.hero}
          data={
            beat.data2d ?? {
              variant: 'counter',
              label: beat.hero,
              value: 100,
            }
          }
        />
      );
    case '2.5d':
      return (
        <Hero25DVox
          heroTitle={beat.hero}
          data={
            beat.data25d ?? {
              headline: beat.hero,
            }
          }
        />
      );
    case '3d':
      return (
        <Hero3DScene
          heroTitle={beat.hero}
          data={
            beat.data3d ?? {
              variant: 'globe',
              title: beat.hero,
            }
          }
        />
      );
    case 'quote':
      return (
        <HeroKineticQuote
          heroTitle={beat.hero}
          data={
            beat.dataQuote ?? {
              quote: beat.narration,
            }
          }
        />
      );
  }
};

export const Main: React.FC<{ doc: BeatsDocument }> = ({ doc }) => {
  const transitionFrames = doc.transitionFrames ?? 12;

  return (
    <AbsoluteFill style={{ backgroundColor: '#060911' }}>
      <Audio src={staticFile('master_audio.mp3')} />

      <TransitionSeries>
        {doc.beats.map((beat, idx) => (
          <React.Fragment key={beat.id}>
            <TransitionSeries.Sequence durationInFrames={beat.durationInFrames}>
              {renderBeatScene(beat)}
            </TransitionSeries.Sequence>
            {idx < doc.beats.length - 1 ? (
              <TransitionSeries.Transition
                presentation={idx % 2 === 0 ? fade() : slide({ direction: 'from-right' })}
                timing={linearTiming({ durationInFrames: transitionFrames })}
              />
            ) : null}
          </React.Fragment>
        ))}
      </TransitionSeries>

      <SubtitleOverlay captions={doc.captions} />

      {/* Subtle cinematic vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 50% 50%, transparent 62%, rgba(0, 0, 0, 0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
