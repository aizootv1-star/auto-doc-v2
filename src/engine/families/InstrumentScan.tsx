import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { MAP_HEIGHT, MAP_WIDTH, WORLD_LAND_PATHS } from '../../data/worldLandPaths';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const InstrumentScan: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const sweepDeg = (frame * 3.2) % 360;
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const isThermal = variant === 'thermal-camera';
  const isXray = variant === 'security-xray';
  const accent = isThermal ? '#F97316' : isXray ? '#38BDF8' : '#10B981';
  const bg = isThermal ? '#1A0B2E' : isXray ? '#041E2B' : '#090D12';
  const cutout = assets?.cutout ?? assets?.photo;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      heroTitle={heroTitle}
      badgeText={`SCAN // ${variant.toUpperCase()}`}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', backgroundColor: bg, position: 'relative', padding: '72px 84px 160px' }}>
        <svg width={1920} height={880} viewBox="0 0 1920 880" style={{ position: 'absolute', inset: 0, opacity: 0.65 }}>
          {(variant === 'satellite-briefing' || variant === 'dark-documentary') &&
            WORLD_LAND_PATHS.map((d, idx) => (
              <path
                key={`land-${idx}`}
                d={d}
                fill="rgba(16, 185, 129, 0.14)"
                stroke="rgba(52, 211, 153, 0.35)"
                strokeWidth={1.2}
                transform={`scale(${1920 / MAP_WIDTH} ${880 / MAP_HEIGHT})`}
              />
            ))}
          <circle cx={1420} cy={420} r={280} fill="none" stroke={accent} strokeWidth={3} strokeDasharray="8 8" />
          <circle cx={1420} cy={420} r={170} fill="none" stroke={accent} strokeWidth={2} opacity={0.6} />
          <line
            x1={1420}
            y1={420}
            x2={1420 + Math.cos((sweepDeg * Math.PI) / 180) * 280}
            y2={420 + Math.sin((sweepDeg * Math.PI) / 180) * 280}
            stroke={accent}
            strokeWidth={5}
          />
          {variant === 'lidar-survey' &&
            Array.from({ length: 64 }).map((_, i) => (
              <circle key={i} cx={1160 + ((i * 47) % 520)} cy={160 + ((i * 83) % 520)} r={3.5} fill={accent} />
            ))}
        </svg>

        {cutout && (
          <Img
            src={staticFile(cutout)}
            style={{
              position: 'absolute',
              right: 140,
              top: 140,
              width: 560,
              height: 520,
              objectFit: assets?.cutout ? 'contain' : 'cover',
              filter: isXray
                ? 'invert(1) hue-rotate(180deg) contrast(1.4)'
                : isThermal
                ? 'sepia(1) hue-rotate(-30deg) saturate(3) contrast(1.3)'
                : 'grayscale(1) contrast(1.35)',
              opacity: 0.85,
            }}
          />
        )}

        <div style={{ maxWidth: 1020, position: 'relative', zIndex: 4, opacity: rev }}>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 800, color: accent, letterSpacing: 4 }}>
            TELEMETRY // {variant.toUpperCase()}
          </div>
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 104,
              lineHeight: 0.94,
              color: '#F8FAFC',
              marginTop: 18,
              textTransform: 'uppercase',
            }}
          >
            {heroTitle}
          </div>
          {(displayText || data?.reading) && (
            <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 54, fontWeight: 800, color: accent, marginTop: 24 }}>
              {displayText ?? data?.reading}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
