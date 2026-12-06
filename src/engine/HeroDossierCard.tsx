import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useTactileFrame } from './SceneShell';

interface DossierFact {
  label: string;
  value: string;
  highlight?: boolean;
}

export const HeroDossierCard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    stamp?: string;
    caseId?: string;
    facts?: DossierFact[];
    summary?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const tactile = useTactileFrame(12);
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'dossier')];

  const cardEnter = spring({ frame: tactile, fps, config: { damping: 14, stiffness: 110 } });
  const stampScale = spring({ frame: Math.max(0, frame - 22), fps, config: { damping: 10, stiffness: 160 } });

  const facts: DossierFact[] = data?.facts?.length
    ? data.facts
    : [
        { label: 'STATUS', value: 'UNDER AUDIT', highlight: true },
        { label: 'FILING', value: 'ROC / MCA RECORD' },
        { label: 'PERIOD', value: 'FY 2019 — 2024' },
      ];

  return (
    <SceneShell
      style="dossier"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.caseId ?? 'CASE FILE #01'}
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1560,
          display: 'grid',
          gridTemplateColumns: assets?.photo ? '1.35fr 0.85fr' : '1fr',
          gap: 36,
          alignItems: 'center',
        }}
      >
        {/* Cream Ruled Dossier Card */}
        <div
          style={{
            backgroundColor: '#FAF7EF',
            backgroundImage: 'repeating-linear-gradient(transparent, transparent 43px, rgba(59, 130, 246, 0.14) 44px)',
            border: '2px solid #D6CFC0',
            borderRadius: 18,
            padding: '38px 44px',
            boxShadow: '0 24px 50px rgba(17, 24, 39, 0.12)',
            position: 'relative',
            transform: `translateY(${interpolate(cardEnter, [0, 1], [40, 0])}px) rotate(${interpolate(cardEnter, [0, 1], [-1.5, -0.4])}deg)`,
            opacity: cardEnter,
          }}
        >
          {/* Red Margin Line */}
          <div
            style={{
              position: 'absolute',
              left: 28,
              top: 0,
              bottom: 0,
              width: 2,
              backgroundColor: 'rgba(220, 38, 38, 0.32)',
            }}
          />

          {/* Stamp */}
          <div
            style={{
              position: 'absolute',
              right: 32,
              top: 18,
              border: `4px solid ${palette.danger}`,
              color: palette.danger,
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 20,
              fontWeight: 900,
              padding: '5px 14px',
              borderRadius: 8,
              letterSpacing: '0.1em',
              transform: `rotate(-6deg) scale(${stampScale})`,
              opacity: stampScale,
            }}
          >
            {data?.stamp ?? 'CONFIDENTIAL'}
          </div>

          <div style={{ paddingLeft: 18, paddingTop: 48, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {facts.slice(0, 5).map((f, i) => {
              const rowEnter = spring({
                frame: Math.max(0, frame - (8 + i * 7)),
                fps,
                config: { damping: 16, stiffness: 120 },
              });
              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    borderBottom: '1.5px dashed rgba(17,24,39,0.16)',
                    paddingBottom: 10,
                    opacity: rowEnter,
                    transform: `translateX(${interpolate(rowEnter, [0, 1], [-24, 0])}px)`,
                  }}
                >
                  <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 20, fontWeight: 700, color: '#4B5563' }}>
                    {f.label}
                  </span>
                  <span
                    style={{
                      fontFamily: EDITORIAL_FONTS.display,
                      fontSize: 30,
                      fontWeight: 800,
                      color: f.highlight ? palette.danger : '#111827',
                      backgroundColor: f.highlight ? 'rgba(250, 204, 21, 0.45)' : 'transparent',
                      padding: f.highlight ? '2px 10px' : 0,
                      borderRadius: 6,
                    }}
                  >
                    {f.value}
                  </span>
                </div>
              );
            })}
            {data?.summary && (
              <p style={{ margin: '8px 0 0', fontSize: 24, lineHeight: 1.45, color: '#1F2937', fontWeight: 500 }}>
                {data.summary}
              </p>
            )}
          </div>
        </div>

        {/* Evidence Photo Cutout */}
        {assets?.photo && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: 16,
              borderRadius: 14,
              border: '2px solid #D6CFC0',
              boxShadow: '0 22px 44px rgba(17,24,39,0.16)',
              transform: `rotate(2.2deg) scale(${cardEnter})`,
            }}
          >
            <Img
              src={staticFile(assets.photo)}
              style={{ width: '100%', height: 420, objectFit: 'cover', borderRadius: 8 }}
            />
          </div>
        )}
      </div>
    </SceneShell>
  );
};
