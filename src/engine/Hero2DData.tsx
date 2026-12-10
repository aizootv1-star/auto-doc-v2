import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Beat2DData, ReactionMood, ResolvedAssets, ZoneMode } from '../types';
import { BrandLogoCard } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import { SceneShell, useWordReveal } from './SceneShell';

interface Hero2DDataProps {
  data: Beat2DData;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
  sourceCitation?: string;
}

export const Hero2DData: React.FC<Hero2DDataProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  sourceCitation,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, '2d')];

  const numReveal = useWordReveal(String(data.value), 0.3);
  const animatedCounter = Math.round(data.value * numReveal);

  const items = data.items ?? [{ label: data.label, value: data.value, color: palette.accent }];
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <SceneShell
      style="2d"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data.variant.toUpperCase()}
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 36 }}>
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
                fontSize: 138,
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
                fontSize: 44,
                fontWeight: 800,
                color: palette.ink,
                marginTop: 18,
              }}
            >
              {data.label}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28, width: '100%' }}>
            {items.slice(0, 5).map((item, idx) => {
              const barRev = useWordReveal(item.label, 0.25 + idx * 0.2);
              const barSpring = spring({
                frame: Math.max(0, frame - idx * 6),
                fps,
                config: { damping: 15, stiffness: 120 },
              });
              const pct = (item.value / maxVal) * 100 * Math.max(barRev, barSpring * 0.35);
              return (
                <div key={idx} style={{ width: '100%' }}>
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
                    <span style={{ color: item.color ?? palette.accent }}>
                      {Math.round(item.value * barRev).toLocaleString()}
                      {data.unit ? ` ${data.unit}` : ''}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: 34, backgroundColor: palette.cardBorder, borderRadius: 6, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, pct)}%`,
                        height: '100%',
                        backgroundColor: item.color ?? (idx === 0 ? palette.accent : palette.accentSecondary),
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
