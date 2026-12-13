import React from 'react';
import { interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  CameraRig25D,
  HalftoneCutoutFrame,
  KineticHeadline,
  MicroBeatZoom,
} from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics } from './SceneShell';

export const HeroChapterCard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    actNumber?: string;
    subtitle?: string;
  };
}> = ({ heroTitle, zone, allowCutout, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { width, isVertical } = useViewportMetrics();
  const palette = useScenePalette(zone, 'chapter');
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const maxBar = isVertical ? Math.min(460, width - 160) : 560;
  const barWidth = interpolate(frame, [8, 30], [0, maxBar], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneShell
      style="chapter"
      zone={zone}
      heroTitle={heroTitle}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
    >
      <CameraRig25D zoomPunch={1.06} tiltDeg={0.65}>
        <MicroBeatZoom peakScale={1.05}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
              opacity: enter,
              gap: 18,
            }}
          >
            {allowCutout !== false && assets?.cutout && (
              <HalftoneCutoutFrame
                src={staticFile(assets.cutout)}
                width={isVertical ? 360 : 380}
                height={isVertical ? 300 : 320}
                delaySec={0.05}
              />
            )}

            <div
              style={{
                fontFamily: EDITORIAL_FONTS.mono,
                fontSize: isVertical ? 24 : 26,
                fontWeight: 800,
                letterSpacing: /[\u0900-\u097F]/.test(data?.actNumber ?? '') ? 0 : 5,
                color: palette.accent,
                textTransform: /[\u0900-\u097F]/.test(data?.actNumber ?? '') ? 'none' : 'uppercase',
              }}
            >
              {data?.actNumber ?? 'CHAPTER'}
            </div>

            <KineticHeadline
              text={heroTitle}
              highlightToken={heroTitle.split(/\s+/)[0]}
              highlightColor={palette.accent}
              color={palette.ink}
              fontSize={isVertical ? 82 : 118}
              textAlign="center"
            />

            <div style={{ width: barWidth, height: 8, backgroundColor: palette.accent, margin: '8px auto' }} />

            {data?.subtitle && (
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.editorial,
                  fontSize: isVertical ? 34 : 38,
                  color: palette.mutedInk,
                  fontWeight: 700,
                  maxWidth: isVertical ? '92%' : 1100,
                }}
              >
                {data.subtitle}
              </div>
            )}
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
