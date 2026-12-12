import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

interface SaasCard {
  title: string;
  metric: string;
  status: string;
}

const SaasMetricCard: React.FC<{
  card: SaasCard;
  index: number;
  cardBg: string;
  cardShadow: string;
  ink: string;
  danger: string;
  accentSecondary: string;
}> = ({ card, index, cardBg, cardShadow, ink, danger, accentSecondary }) => {
  const rev = useWordReveal(card.metric, 0.25 + index * 0.28);
  const isWarn = card.status === 'CRITICAL' || card.status === 'FLAGGED';
  return (
    <div
      style={{
        backgroundColor: cardBg,
        borderTop: `8px solid ${isWarn ? danger : accentSecondary}`,
        padding: '36px 32px',
        boxShadow: cardShadow,
        opacity: rev,
        transform: `perspective(1000px) rotateY(-4deg) translateY(${interpolate(rev, [0, 1], [32, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 18, fontWeight: 800, color: isWarn ? danger : accentSecondary }}>
        {card.status}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: 32, fontWeight: 800, color: ink, marginTop: 12 }}>
        {card.title}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 72, lineHeight: 0.96, color: ink, marginTop: 18 }}>
        {card.metric}
      </div>
    </div>
  );
};

export const HeroSaasFlythrough: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    appName?: string;
    cards?: SaasCard[];
    ctaLabel?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { width, isVertical } = useViewportMetrics();
  const palette = useScenePalette(zone, 'saas');

  const cards = data?.cards ?? [
    { title: 'SIGNAL ONE', metric: '98.4%', status: 'ACTIVE' },
    { title: 'SYSTEM LOAD', metric: '4.2X', status: 'CRITICAL' },
  ];

  const cursorX = interpolate(frame, [0, 24, 38, 60], [width * 0.15, width * 0.48, width * 0.48, width * 0.65], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorY = interpolate(frame, [0, 24, 38, 60], [420, 240, 240, 180], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneShell
      style="saas"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.appName ?? 'PLATFORM FLYTHROUGH'}
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <div
        style={{
          width: '100%',
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: isVertical ? '1fr' : 'repeat(3, 1fr)',
          gap: isVertical ? 22 : 36,
        }}
      >
        {cards.slice(0, 3).map((c, i) => (
          <SaasMetricCard
            key={i}
            card={c}
            index={i}
            cardBg={palette.cardBg}
            cardShadow={palette.cardShadow}
            ink={palette.ink}
            danger={palette.danger}
            accentSecondary={palette.accentSecondary}
          />
        ))}

        {/* Choreographed Vector Cursor */}
        <svg
          width={42}
          height={42}
          viewBox="0 0 24 24"
          style={{ position: 'absolute', left: cursorX, top: cursorY, pointerEvents: 'none', zIndex: 10 }}
        >
          <path d="M4 2L20 11L12 13L9 21L4 2Z" fill={palette.ink} stroke="#FFFFFF" strokeWidth={2} />
        </svg>
      </div>
    </SceneShell>
  );
};
