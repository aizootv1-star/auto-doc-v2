import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import type { Beat, BeatsDocument, OpuscarStyle } from './types';
import { Hero2DData } from './engine/Hero2DData';
import { Hero25DVox } from './engine/Hero25DVox';
import { Hero3DScene } from './engine/Hero3DScene';
import { HeroNetworkMap } from './engine/HeroNetworkMap';
import { HeroKineticQuote } from './engine/HeroKineticQuote';
import { HeroDossierCard } from './engine/HeroDossierCard';
import { HeroCandlestickWipe } from './engine/HeroCandlestickWipe';
import { HeroForensicSheet } from './engine/HeroForensicSheet';
import { HeroEvidenceBoard } from './engine/HeroEvidenceBoard';
import { HeroGeoMap } from './engine/HeroGeoMap';
import { HeroTerminalUI } from './engine/HeroTerminalUI';
import { HeroIsometricCutaway } from './engine/HeroIsometricCutaway';
import { HeroSplitRivalry } from './engine/HeroSplitRivalry';
import { HeroArchivalVideo } from './engine/HeroArchivalVideo';
import { HeroNewsWall } from './engine/HeroNewsWall';
import { HeroChapterCard } from './engine/HeroChapterCard';
import { HeroTimelineScroll } from './engine/HeroTimelineScroll';
import { HeroUnitEconomics } from './engine/HeroUnitEconomics';
import { HeroSaasFlythrough } from './engine/HeroSaasFlythrough';
import { HeroPramanRekha, resolvePramanPlate } from './engine/HeroPramanRekha';
import { MotionPoster, STYLE_TO_FAMILY } from './engine/families';
import { BeatGridContext, SubtitleSafeContext } from './engine/SceneShell';
import { InfiniteWorldCanvas } from './engine/InfiniteWorldCanvas';
import { GlobalAtmosphere } from './engine/GlobalAtmosphere';
import { SubtitleOverlay } from './engine/SubtitleOverlay';
import { buildDeterministicTimeline } from './engine/transitionUtils';
import { ChannelContext, getChannelTheme } from './theme/channelThemes';
import { FONT_FACE_CSS } from './theme/editorialTheme';
import { PRAMAN_SURFACE, getPramanNicheTokens } from './theme/pramanTokens';

const renderBeatScene = (beat: Beat, idx: number, total: number): React.ReactNode => {
  switch (beat.style) {
    case 'praman-rekha':
      return <HeroPramanRekha beat={beat} beatIndex={idx} totalBeats={total} />;
    case '2d':
      return (
        <Hero2DData
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
          sourceCitation={beat.sourceCitation}
          data={beat.data2d ?? { variant: 'counter', label: beat.hero, value: 100 }}
        />
      );
    case '2.5d':
      return (
        <Hero25DVox
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          allowCutout={beat.allowCutout}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
          sourceCitation={beat.sourceCitation}
          data={beat.data25d ?? { headline: beat.hero }}
        />
      );
    case 'network':
      return (
        <HeroNetworkMap
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
          sourceCitation={beat.sourceCitation}
          data={beat.dataNetwork ?? { title: beat.hero }}
        />
      );
    case '3d':
      return (
        <Hero3DScene
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          assets={beat.resolvedAssets}
          reactionMood={beat.reactionMood}
          sourceCitation={beat.sourceCitation}
          data={beat.data3d ?? { variant: 'globe', title: beat.hero }}
        />
      );
    case 'quote':
      return (
        <HeroKineticQuote
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.dataQuote ?? { quote: beat.narration }}
        />
      );
    case 'dossier':
      return (
        <HeroDossierCard
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          allowCutout={beat.allowCutout}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'candlestick':
      return (
        <HeroCandlestickWipe
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          chartMode={beat.chartMode}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'spreadsheet':
      return (
        <HeroForensicSheet
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'evidence':
      return (
        <HeroEvidenceBoard
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          allowCutout={beat.allowCutout}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'geomap':
      return (
        <HeroGeoMap
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'terminal':
      return (
        <HeroTerminalUI
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'isometric':
      return (
        <HeroIsometricCutaway
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'rivalry':
      return (
        <HeroSplitRivalry
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          allowCutout={beat.allowCutout}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'archival':
      return (
        <HeroArchivalVideo
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'newswall':
      return (
        <HeroNewsWall
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'chapter':
      return (
        <HeroChapterCard
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'timeline':
      return (
        <HeroTimelineScroll
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'unitecon':
      return (
        <HeroUnitEconomics
          heroTitle={beat.hero}
          zone={beat.zone}
          shellMode={beat.shellMode}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    case 'saas':
      return (
        <HeroSaasFlythrough
          heroTitle={beat.hero}
          zone={beat.zone}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.sceneData}
        />
      );
    default: {
      const FamilyComp = STYLE_TO_FAMILY[beat.style as OpuscarStyle] ?? MotionPoster;
      return (
        <FamilyComp
          variant={beat.style}
          heroTitle={beat.hero}
          displayText={beat.displayText}
          narration={beat.narration}
          zone={beat.zone}
          shellMode={beat.shellMode}
          allowCutout={beat.allowCutout}
          subBeats={beat.subBeats}
          assets={beat.resolvedAssets}
          sourceCitation={beat.sourceCitation}
          data={beat.familyData ?? beat.sceneData}
        />
      );
    }
  }
};

export const Main: React.FC<{ doc: BeatsDocument }> = ({ doc }) => {
  const frame = useCurrentFrame();
  const captions =
    doc.wordTimestamps && doc.wordTimestamps.length > 0
      ? doc.wordTimestamps
      : (doc.captions ?? []);
  const beatGrid = doc.beatGrid ?? [];

  const timeline = useMemo(
    () => buildDeterministicTimeline(doc.beats, Math.max(0, doc.transitionFrames ?? 12)),
    [doc.beats, doc.transitionFrames]
  );

  const activeBeat = useMemo(() => {
    const seg = timeline.find((s) => frame >= s.start && frame < s.end);
    return seg?.beat ?? timeline[timeline.length - 1]?.beat;
  }, [frame, timeline]);

  const showSubtitlesNow =
    doc.showBurnedSubtitles === true || activeBeat?.showCaptions === true;
  const activeIsPraman = activeBeat?.style === 'praman-rekha';
  const activePramanPlate = activeIsPraman && activeBeat ? resolvePramanPlate(activeBeat) : undefined;
  const activePramanCarbon = activeIsPraman
    ? activeBeat?.dataPraman?.polarity
      ? activeBeat.dataPraman.polarity === 'carbon'
      : activePramanPlate === 'counter-flip' || activePramanPlate === 'redflag-strip'
    : false;
  const subtitleVariant = !activeIsPraman
    ? 'classic'
    : activePramanCarbon
    ? 'praman-carbon'
    : 'praman-daylight';
  const channelBg = activeIsPraman
    ? activePramanCarbon
      ? PRAMAN_SURFACE.carbon
      : getPramanNicheTokens(doc.channel).paperGround
    : getChannelTheme(doc.channel).palette.bg;

  return (
    <ChannelContext.Provider value={doc.channel}>
      <BeatGridContext.Provider value={beatGrid}>
        <SubtitleSafeContext.Provider value={showSubtitlesNow}>
          <AbsoluteFill style={{ backgroundColor: channelBg }}>
            <style>{FONT_FACE_CSS}</style>
            <Audio src={staticFile('master_audio.mp3')} />

            <InfiniteWorldCanvas doc={doc} renderBeat={renderBeatScene} />

            <GlobalAtmosphere pramanLight={activeIsPraman && !activePramanCarbon} />
            {showSubtitlesNow && <SubtitleOverlay captions={captions} variant={subtitleVariant} />}
          </AbsoluteFill>
        </SubtitleSafeContext.Provider>
      </BeatGridContext.Provider>
    </ChannelContext.Provider>
  );
};
