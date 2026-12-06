import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroTimelineScroll: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    events?: Array<{ year: string; label: string; highlight?: boolean }>;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'timeline')];

  const events = data?.events ?? [
    { year: '2015', label: 'App Launch' },
    { year: '2019', label: 'Decacorn Peak' },
    { year: '2022', label: '$22B Valuation', highlight: true },
    { year: '2024', label: 'Insolvency', highlight: true },
  ];

  const lineProgress = interpolate(frame, [8, 44], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <SceneShell
      style="timeline"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="TIMELINE"
      sourceCitation={sourceCitation}
    >
      <div style={{ width: '100%', maxWidth: 1500, position: 'relative', padding: '120px 40px' }}>
        <div
          style={{
            position: 'absolute',
            left: 60,
            right: 60,
            top: '50%',
            height: 6,
            backgroundColor: palette.cardBorder,
            borderRadius: 4,
          }}
        >
          <div
            style={{
              width: `${lineProgress * 100}%`,
              height: '100%',
              backgroundColor: palette.accent,
              borderRadius: 4,
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${events.length}, 1fr)`, gap: 24, position: 'relative' }}>
          {events.map((ev, i) => {
            const pop = spring({ frame: Math.max(0, frame - (10 + i * 8)), fps, config: { damping: 14, stiffness: 130 } });
            return (
              <div key={i} style={{ textAlign: 'center', transform: `scale(${pop})`, opacity: pop }}>
                <div
                  style={{
                    fontFamily: EDITORIAL_FONTS.mono,
                    fontSize: 32,
                    fontWeight: 900,
                    color: ev.highlight ? palette.danger : palette.accent,
                    marginBottom: 42,
                  }}
                >
                  {ev.year}
                </div>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    backgroundColor: ev.highlight ? palette.danger : palette.accent,
                    border: '4px solid #FFFFFF',
                    margin: '0 auto 36px',
                  }}
                />
                <div
                  style={{
                    backgroundColor: palette.cardBg,
                    border: `2px solid ${palette.cardBorder}`,
                    borderRadius: 14,
                    padding: '18px 16px',
                    fontFamily: EDITORIAL_FONTS.display,
                    fontSize: 24,
                    fontWeight: 800,
                    color: palette.ink,
                  }}
                >
                  {ev.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SceneShell>
  );
};
