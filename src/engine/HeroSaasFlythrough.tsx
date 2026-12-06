import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

/**
 * Scene 18/19: SaaS UI & Tabletop App Flythrough
 * Built from claude-video-skills/explainer-saas-ui + lemo-opuscar/desktop-flythrough:
 * Idealized UI cards on a mat + choreographed bezier cursor + click squash + ripple ring.
 */
export const HeroSaasFlythrough: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    appName?: string;
    cards?: Array<{ title: string; metric: string; status: string }>;
    ctaLabel?: string;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'saas')];

  const cardEnter = spring({ frame, fps, config: { damping: 16, stiffness: 115 } });
  const cards = data?.cards ?? [
    { title: 'User Acquisition', metric: '150M+ Installs', status: 'ACTIVE' },
    { title: 'Burn Rate Alert', metric: '-₹8,245 Cr / yr', status: 'CRITICAL' },
    { title: 'Lender Covenants', metric: '$1.2B Term Loan', status: 'FLAGGED' },
  ];

  // Choreographed cursor glide -> hover -> click squash at frame 38 -> ripple
  const cursorX = interpolate(frame, [0, 26, 38, 60], [220, 1080, 1080, 1140], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorY = interpolate(frame, [0, 26, 38, 60], [460, 485, 485, 460], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const clickSquash = frame >= 36 && frame <= 40 ? 0.86 : 1;
  const rippleProgress = interpolate(frame, [38, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const toastPop = spring({ frame: Math.max(0, frame - 42), fps, config: { damping: 14, stiffness: 140 } });

  return (
    <SceneShell
      style="saas"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="SAAS UI FLYTHROUGH"
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1440,
          backgroundColor: '#FFFFFF',
          borderRadius: 24,
          border: `2px solid ${palette.cardBorder}`,
          boxShadow: '0 26px 60px rgba(15, 23, 42, 0.14)',
          padding: '32px 38px',
          position: 'relative',
          transform: `perspective(1200px) rotateX(${interpolate(cardEnter, [0, 1], [10, 2])}deg) scale(${interpolate(cardEnter, [0, 1], [0.94, 1])})`,
          opacity: cardEnter,
        }}
      >
        {/* App Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#5B3DF5' }} />
            <div style={{ fontFamily: EDITORIAL_FONTS.display, fontSize: 28, fontWeight: 800, color: '#0F172A' }}>
              {data?.appName ?? 'MetricFlow Console'}
            </div>
          </div>
          <div
            style={{
              padding: '12px 26px',
              borderRadius: 999,
              backgroundColor: frame >= 38 ? '#DC2626' : '#5B3DF5',
              color: '#FFFFFF',
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            {data?.ctaLabel ?? 'RUN AUDIT CHECK'}
          </div>
        </div>

        {/* 3 Staggered UI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
          {cards.slice(0, 3).map((c, i) => {
            const p = spring({ frame: Math.max(0, frame - (8 + i * 5)), fps, config: { damping: 16, stiffness: 120 } });
            return (
              <div
                key={i}
                style={{
                  backgroundColor: '#F8FAFC',
                  border: '1.5px solid #E2E8F0',
                  borderRadius: 18,
                  padding: '26px 24px',
                  transform: `translateY(${interpolate(p, [0, 1], [28, 0])}px)`,
                  opacity: p,
                }}
              >
                <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 14, fontWeight: 700, color: '#64748B' }}>
                  {c.status}
                </div>
                <div style={{ fontFamily: EDITORIAL_FONTS.display, fontSize: 26, fontWeight: 800, color: '#0F172A', marginTop: 8 }}>
                  {c.title}
                </div>
                <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 32, fontWeight: 900, color: i > 0 ? '#DC2626' : '#059669', marginTop: 14 }}>
                  {c.metric}
                </div>
              </div>
            );
          })}
        </div>

        {/* Click Toast Reveal */}
        <div
          style={{
            marginTop: 24,
            padding: '16px 24px',
            borderRadius: 14,
            backgroundColor: '#FEF2F2',
            border: '1.5px solid #FCA5A5',
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 18,
            fontWeight: 700,
            color: '#B91C1C',
            opacity: toastPop,
            transform: `translateY(${interpolate(toastPop, [0, 1], [14, 0])}px)`,
          }}
        >
          [AUDIT TRIGGERED] Discrepancy confirmed across 3 ledger modules.
        </div>

        {/* Click Ripple + Choreographed Cursor */}
        {rippleProgress > 0 && rippleProgress < 1 && (
          <div
            style={{
              position: 'absolute',
              left: 1080,
              top: 485,
              width: 84,
              height: 84,
              marginLeft: -42,
              marginTop: -42,
              borderRadius: '50%',
              border: '4px solid #5B3DF5',
              transform: `scale(${0.4 + rippleProgress * 1.6})`,
              opacity: 1 - rippleProgress,
              pointerEvents: 'none',
            }}
          />
        )}
        <svg
          width={36}
          height={36}
          viewBox="0 0 24 24"
          style={{
            position: 'absolute',
            left: cursorX,
            top: cursorY,
            transform: `scale(${clickSquash})`,
            pointerEvents: 'none',
            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.25))',
          }}
        >
          <polygon points="3,2 20,12 12,14 9,22" fill="#111827" stroke="#FFFFFF" strokeWidth={2} />
        </svg>
      </div>
    </SceneShell>
  );
};
