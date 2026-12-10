import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

export const HeroNewsWall: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    headlines?: Array<{ outlet: string; date: string; title: string }>;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'newswall')];

  const headlines = data?.headlines ?? [
    { outlet: 'ECONOMIC TIMES', date: '2023', title: 'Auditors Deloitte quit mid-term citing delayed financials' },
    { outlet: 'BLOOMBERG', date: '2024', title: 'Valuation slashed by over 90% amid lender dispute' },
    { outlet: 'REUTERS', date: '2024', title: 'Insolvency proceedings & US bankruptcy filings escalate' },
  ];

  const blurPx = interpolate(frame, [0, 12], [4, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <SceneShell
      style="newswall"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="PRESS RECORD"
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 32,
          filter: `blur(${blurPx}px)`,
        }}
      >
        {headlines.slice(0, 3).map((h, i) => {
          const rev = useWordReveal(h.outlet, 0.25 + i * 0.35);
          return (
            <div
              key={i}
              style={{
                borderBottom: `3px solid ${palette.cardBorder}`,
                paddingBottom: 22,
                opacity: rev,
                transform: `translateY(${interpolate(rev, [0, 1], [24, 0])}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 20,
                  fontWeight: 800,
                  color: palette.danger,
                  letterSpacing: '0.1em',
                  marginBottom: 8,
                }}
              >
                {h.outlet} • {h.date}
              </div>
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.editorial,
                  fontSize: 52,
                  lineHeight: 1.08,
                  fontWeight: 900,
                  color: palette.ink,
                }}
              >
                {h.title}
              </div>
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
