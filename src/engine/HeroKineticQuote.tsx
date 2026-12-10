import React from 'react';
import { interpolate } from 'remotion';
import type { BeatQuote, ResolvedAssets, ZoneMode } from '../types';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import { SceneShell, useWordReveal } from './SceneShell';

interface HeroKineticQuoteProps {
  data: BeatQuote;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
}

export const HeroKineticQuote: React.FC<HeroKineticQuoteProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  sourceCitation,
}) => {
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'quote')];
  const reveal = useWordReveal(data.highlightWord ?? data.quote, 0.25);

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
      <div
        style={{
          width: '100%',
          maxWidth: 1580,
          transform: `translateY(${interpolate(reveal, [0, 1], [32, 0])}px)`,
          opacity: reveal,
        }}
      >
        <div
          style={{
            fontFamily: EDITORIAL_FONTS.editorial,
            fontSize: 82,
            lineHeight: 1.12,
            fontWeight: 900,
            color: palette.ink,
          }}
        >
          “{data.quote}”
        </div>
        {data.attribution && (
          <div
            style={{
              marginTop: 32,
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 28,
              fontWeight: 800,
              color: palette.accent,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            — {data.attribution}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
