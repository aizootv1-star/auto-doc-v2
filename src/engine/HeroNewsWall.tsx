import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroNewsWall: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    headlines?: Array<{ outlet: string; date: string; title: string }>;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'newswall')];

  const headlines = data?.headlines ?? [
    { outlet: 'ECONOMIC TIMES', date: '2023', title: 'Auditors Deloitte quit mid-term citing delayed financials' },
    { outlet: 'BLOOMBERG', date: '2024', title: 'Valuation slashed by over 90% amid lender dispute' },
    { outlet: 'REUTERS', date: '2024', title: 'Insolvency proceedings & US bankruptcy filings escalate' },
  ];

  return (
    <SceneShell
      style="newswall"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="PRESS ARCHIVE"
      sourceCitation={sourceCitation}
    >
      <div style={{ width: '100%', maxWidth: 1440, display: 'flex', flexDirection: 'column', gap: 22 }}>
        {headlines.slice(0, 3).map((item, i) => {
          const enter = spring({ frame: Math.max(0, frame - i * 8), fps, config: { damping: 15, stiffness: 120 } });
          return (
            <div
              key={i}
              style={{
                backgroundColor: palette.cardBg,
                border: `2px solid ${palette.cardBorder}`,
                borderLeft: `8px solid ${i === 1 ? palette.danger : palette.accent}`,
                borderRadius: 16,
                padding: '24px 34px',
                boxShadow: palette.cardShadow,
                transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px)`,
                opacity: enter,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 16, fontWeight: 800, color: palette.danger }}>
                  {item.outlet}
                </span>
                <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 16, color: palette.mutedInk }}>{item.date}</span>
              </div>
              <div style={{ fontFamily: EDITORIAL_FONTS.display, fontSize: 32, fontWeight: 800, color: palette.ink }}>
                {item.title}
              </div>
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
