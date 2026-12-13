import React from 'react';
import { spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Beat2DData, Beat2DItem, ReactionMood, ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { BrandLogoCard, CameraRig25D, HalftoneCutoutFrame, MicroBeatZoom } from '../presets/MotionPrimitives';
import { useChannelId } from '../theme/channelThemes';
import { EDITORIAL_FONTS, resolveChannelAwarePalette } from '../theme/editorialTheme';
import { resolveShellMode, SceneShell, useViewportMetrics, useWordReveal } from './SceneShell';

interface Hero2DDataProps {
  data: Beat2DData;
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
  sourceCitation?: string;
}

const BarItemRow: React.FC<{
  item: Beat2DItem;
  index: number;
  maxVal: number;
  unit?: string;
  defaultColor: string;
  trackColor: string;
}> = ({ item, index, maxVal, unit, defaultColor, trackColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const barRev = useWordReveal(item.label, 0.25 + index * 0.2);
  const barSpring = spring({
    frame: Math.max(0, frame - index * 6),
    fps,
    config: { damping: 15, stiffness: 120 },
  });
  const pct = (item.value / maxVal) * 100 * Math.max(barRev, barSpring * 0.35);

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: EDITORIAL_FONTS.display,
          fontSize: 34,
          fontWeight: 800,
          marginBottom: 10,
        }}
      >
        <span>{item.label}</span>
        <span style={{ color: item.color ?? defaultColor }}>
          {Math.round(item.value * barRev).toLocaleString()}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <div style={{ width: '100%', height: 34, backgroundColor: trackColor, borderRadius: 6, overflow: 'hidden' }}>
        <div
          style={{
            width: `${Math.min(100, pct)}%`,
            height: '100%',
            backgroundColor: item.color ?? defaultColor,
          }}
        />
      </div>
    </div>
  );
};

export const Hero2DData: React.FC<Hero2DDataProps> = ({
  data,
  heroTitle,
  zone,
  shellMode,
  allowCutout,
  assets,
  sourceCitation,
}) => {
  const { isVertical } = useViewportMetrics();
  const channel = useChannelId();
  const palette = resolveChannelAwarePalette(channel, zone, '2d', resolveShellMode(shellMode, '2d'));

  const numReveal = useWordReveal(String(data.value), 0.3);
  const animatedCounter = Math.round(data.value * numReveal);

  const items = data.items ?? [{ label: data.label, value: data.value, color: palette.accent }];
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <SceneShell
      style="2d"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText={data.variant.toUpperCase()}
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <CameraRig25D zoomPunch={1.04} tiltDeg={0.5}>
        <MicroBeatZoom peakScale={1.05}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: isVertical ? 26 : 32,
              padding: isVertical ? '8px 12px' : '16px 32px',
              boxSizing: 'border-box',
            }}
          >
            {allowCutout !== false && assets?.cutout && isVertical && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <HalftoneCutoutFrame src={staticFile(assets.cutout)} width={340} height={260} delaySec={0.08} />
              </div>
            )}

            {assets?.logos && assets.logos.length > 0 && (
              <div style={{ display: 'flex', gap: 14 }}>
                {assets.logos.slice(0, 3).map((logo) => (
                  <BrandLogoCard key={logo.slug} logoPath={logo.path} size={52} />
                ))}
              </div>
            )}

            {data.variant === 'counter' ? (
              <div>
                <div
                  style={{
                    fontFamily: EDITORIAL_FONTS.poster,
                    fontSize: isVertical ? 96 : 138,
                    lineHeight: 0.92,
                    color: palette.accent,
                  }}
                >
                  {animatedCounter.toLocaleString()}
                  {data.unit ? ` ${data.unit}` : ''}
                </div>
                <div
                  style={{
                    fontFamily: EDITORIAL_FONTS.editorial,
                    fontSize: isVertical ? 36 : 44,
                    fontWeight: 800,
                    color: palette.ink,
                    marginTop: 18,
                  }}
                >
                  {data.label}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 22 : 28, width: '100%' }}>
                {items.slice(0, 5).map((item, idx) => (
                  <BarItemRow
                    key={idx}
                    item={item}
                    index={idx}
                    maxVal={maxVal}
                    unit={data.unit}
                    defaultColor={idx === 0 ? palette.accent : palette.accentSecondary}
                    trackColor={palette.cardBorder}
                  />
                ))}
              </div>
            )}
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
