import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import type { Beat, BeatsDocument } from './types';
import { Hero2DData } from './engine/Hero2DData';
import { Hero25DVox } from './engine/Hero25DVox';
import { Hero3DScene } from './engine/Hero3DScene';
import { HeroNetworkMap } from './engine/HeroNetworkMap';
import { HeroKineticQuote } from './engine/HeroKineticQuote';
import { InfiniteWorldCanvas } from './engine/InfiniteWorldCanvas';
import { GlobalAtmosphere } from './engine/GlobalAtmosphere';
import { SubtitleOverlay } from './engine/SubtitleOverlay';
import { FONT_FACE_CSS } from './theme/editorialTheme';

const renderBeatScene = (beat: Beat): React.ReactNode => {
  switch (beat.style) {
    case '2d':
      return (
        <Hero2DData
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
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
          zone={beat.zone}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
          data={
            beat.data25d ?? {
              headline: beat.hero,
            }
          }
        />
      );
    case 'network':
      return (
        <HeroNetworkMap
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
          data={
            beat.dataNetwork ?? {
              title: beat.hero,
            }
          }
        />
      );
    case '3d':
      return (
        <Hero3DScene
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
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
          zone={beat.zone}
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
  return (
    <AbsoluteFill style={{ backgroundColor: '#F6F4EE' }}>
      <style>{FONT_FACE_CSS}</style>
      <Audio src={staticFile('master_audio.mp3')} />

      <InfiniteWorldCanvas doc={doc} renderBeat={renderBeatScene} />

      <GlobalAtmosphere />
      <SubtitleOverlay captions={doc.captions} />
    </AbsoluteFill>
  );
};
