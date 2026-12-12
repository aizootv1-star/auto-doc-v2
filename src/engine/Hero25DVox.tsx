import React from 'react';
import { Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Highlight } from '@remotion/rough-notation';
import type { Beat25DVox, ReactionMood, ResolvedAssets, ShellMode, ZoneMode } from '../types';
import {
  BrandLogoCard,
  CameraRig25D,
  HalftoneCutoutFrame,
  KineticHeadline,
  MapPinRadar,
  MicroBeatZoom,
  SplitFlapOdometer,
  TornPaperCutout,
  useMicroBeat,
} from '../presets/MotionPrimitives';
import { useChannelId } from '../theme/channelThemes';
import { EDITORIAL_FONTS, resolveChannelAwarePalette } from '../theme/editorialTheme';
import { resolveShellMode, SceneShell, useBeatGridPulse, useViewportMetrics, useWordReveal } from './SceneShell';

interface Hero25DVoxProps {
  data: Beat25DVox;
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
  sourceCitation?: string;
}

const HOT_RED = '#D62E1F';
const MUSTARD = '#D9A441';

export const Hero25DVox: React.FC<Hero25DVoxProps> = ({
  data,
  heroTitle,
  zone,
  shellMode,
  allowCutout,
  assets,
  sourceCitation,
}) => {
  const frame = useCurrentFrame();
  const beatPulse = useBeatGridPulse();
  const { width, isVertical } = useViewportMetrics();
  const { isCutoutPhase } = useMicroBeat(1.8);
  const channel = useChannelId();
  const resolvedShell = resolveShellMode(shellMode, '2.5d');
  const palette = resolveChannelAwarePalette(channel, zone, '2.5d', resolvedShell);

  const highlightReveal = useWordReveal(data.highlightText ?? data.headline, 0.35);
  const statReveal = useWordReveal(
    data.statTarget !== undefined ? String(data.statTarget) : data.headline,
    0.25
  );

  const titleBlur = interpolate(frame, [0, 12], [4, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const markerProgress = interpolate(highlightReveal, [0, 1], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const useCutout = allowCutout !== false && Boolean(assets?.cutout);
  const showSubtext =
    Boolean(data.subtext) &&
    data.subtext?.trim().toLowerCase() !== data.highlightText?.trim().toLowerCase();

  const mediaW = isVertical ? Math.min(720, width - 160) : 640;
  const mediaH = isVertical ? 430 : 500;

  return (
    <SceneShell
      style="2.5d"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText={data.tag ?? 'CASE AUDIT'}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
    >
      <CameraRig25D zoomPunch={1.06} tiltDeg={0.85}>
        <MicroBeatZoom peakScale={1.05}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: isVertical ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: isVertical ? 'center' : 'space-between',
              gap: isVertical ? 28 : 48,
              padding: isVertical ? '0 8px' : '0 24px',
              boxSizing: 'border-box',
              position: 'relative',
            }}
          >
            {/* Copy + Odometer */}
            <div
              style={{
                flex: isVertical ? undefined : 1.15,
                width: isVertical ? '100%' : undefined,
                minWidth: 0,
                filter: titleBlur > 0.05 ? `blur(${titleBlur.toFixed(2)}px)` : undefined,
              }}
            >
              {assets?.logos && assets.logos.length > 0 && (
                <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                  {assets.logos.slice(0, 3).map((l) => (
                    <BrandLogoCard key={l.slug} logoPath={l.path} size={isVertical ? 46 : 52} />
                  ))}
                </div>
              )}

              <div style={{ marginBottom: 18 }}>
                <KineticHeadline
                  text={data.headline || heroTitle}
                  highlightToken={data.highlightText?.split(/\s+/)[0]}
                  highlightColor={HOT_RED}
                  color={palette.ink}
                  fontSize={isVertical ? 68 : 82}
                />
              </div>

              {data.highlightText && (
                <div style={{ marginBottom: 18 }}>
                  <Highlight color="rgba(217, 164, 65, 0.56)" progress={markerProgress}>
                    <span
                      style={{
                        fontFamily: EDITORIAL_FONTS.editorial,
                        fontSize: isVertical ? 36 : 42,
                        fontWeight: 900,
                        color: palette.isDark ? '#F8FAFC' : '#1A1A1A',
                        padding: '4px 10px',
                      }}
                    >
                      {data.highlightText}
                    </span>
                  </Highlight>
                </div>
              )}

              {data.statTarget !== undefined && (
                <div style={{ marginTop: 8, marginBottom: 14 }}>
                  <SplitFlapOdometer
                    value={data.statTarget}
                    from={data.statFrom ?? 0}
                    prefix={data.statPrefix ?? ''}
                    suffix={data.statSuffix ?? ''}
                    label={data.statLabel ?? 'VERIFIED METRIC'}
                    progress={statReveal}
                  />
                </div>
              )}

              {showSubtext && (
                <p style={{ fontSize: isVertical ? 26 : 27, lineHeight: 1.36, color: palette.isDark ? '#E2E8F0' : palette.mutedInk, margin: 0, fontWeight: 700, textShadow: palette.isDark ? '0 2px 10px rgba(0,0,0,0.85)' : undefined }}>
                  {data.subtext}
                </p>
              )}
            </div>

            {/* Cutout / Torn Photo */}
            <div
              style={{
                flex: isVertical ? undefined : 0.85,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
                transform: `scale(${isCutoutPhase ? 1.04 : 1})`,
              }}
            >
              {useCutout && assets?.cutout ? (
                <HalftoneCutoutFrame
                  src={staticFile(assets.cutout)}
                  width={mediaW}
                  height={mediaH}
                  pulseScale={1 + beatPulse * 0.03}
                  accentColor={HOT_RED}
                />
              ) : assets?.photo && palette.mode === 'paper' ? (
                <TornPaperCutout
                  src={staticFile(assets.photo)}
                  width={mediaW}
                  height={isVertical ? 360 : 460}
                  delaySec={0.15}
                  tiltDeg={-1.6}
                />
              ) : null}

              {(data.variant === 'pin-drop' || data.pinLabel) && (
                <div style={{ position: 'absolute', right: 20, top: 16, zIndex: 5 }}>
                  <MapPinRadar label={data.pinLabel} color={HOT_RED} />
                </div>
              )}
            </div>

            {data.figCaption && (
              <div
                style={{
                  position: 'absolute',
                  left: isVertical ? 8 : 24,
                  bottom: 6,
                  backgroundColor: MUSTARD,
                  color: '#1A1A1A',
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 16,
                  fontWeight: 800,
                  padding: '6px 14px',
                  borderRadius: 4,
                  border: '2px solid #1A1A1A',
                  boxShadow: '0 8px 18px rgba(0,0,0,0.24)',
                }}
              >
                {data.figCaption}
              </div>
            )}
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
