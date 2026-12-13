import React from 'react';
import { interpolate, staticFile } from 'remotion';
import type { BeatQuote, ResolvedAssets, ZoneMode } from '../types';
import {
  CameraRig25D,
  HalftoneCutoutFrame,
  KineticHeadline,
  MicroBeatZoom,
} from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

interface HeroKineticQuoteProps {
  data: BeatQuote;
  heroTitle: string;
  zone?: ZoneMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  sourceCitation?: string;
}

export const HeroKineticQuote: React.FC<HeroKineticQuoteProps> = ({
  data,
  heroTitle,
  zone,
  allowCutout,
  assets,
  sourceCitation,
}) => {
  const palette = useScenePalette(zone, 'quote');
  const { isVertical } = useViewportMetrics();
  const reveal = useWordReveal(data.highlightWord ?? data.quote, 0.2);

  return (
    <SceneShell
      style="quote"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="ON RECORD"
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
    >
      <CameraRig25D zoomPunch={1.05} tiltDeg={0.65}>
        <MicroBeatZoom peakScale={1.04}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: isVertical ? 28 : 32,
              transform: `translateY(${interpolate(reveal, [0, 1], [28, 0])}px)`,
              opacity: reveal,
            }}
          >
            {allowCutout !== false && assets?.cutout && (
              <div style={{ display: 'flex', justifyContent: isVertical ? 'center' : 'flex-start' }}>
                <HalftoneCutoutFrame
                  src={staticFile(assets.cutout)}
                  width={isVertical ? 340 : 300}
                  height={isVertical ? 280 : 250}
                  delaySec={0.08}
                />
              </div>
            )}

            <div
              style={{
                borderLeft: `8px solid ${palette.accent}`,
                paddingLeft: isVertical ? 24 : 34,
              }}
            >
              <KineticHeadline
                text={`“${data.quote}”`}
                highlightToken={data.highlightWord}
                highlightMode="highlight"
                highlightColor="rgba(250, 204, 21, 0.45)"
                color={palette.ink}
                fontFamily={EDITORIAL_FONTS.editorial}
                fontSize={isVertical ? 54 : 76}
              />
            </div>

            {data.attribution && (
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: isVertical ? 24 : 28,
                  fontWeight: 800,
                  color: palette.accent,
                  letterSpacing: /[\u0900-\u097F]/.test(data.attribution) ? 0 : '0.06em',
                  textTransform: /[\u0900-\u097F]/.test(data.attribution) ? 'none' : 'uppercase',
                  paddingLeft: isVertical ? 32 : 42,
                }}
              >
                — {data.attribution}
              </div>
            )}
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
