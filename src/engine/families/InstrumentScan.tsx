import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { MAP_HEIGHT, MAP_WIDTH, WORLD_LAND_PATHS } from '../../data/worldLandPaths';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

interface ScanRow {
  label: string;
  value: string;
}

const ScanTelemetryRow: React.FC<{
  row: ScanRow;
  index: number;
  accent: string;
  ink: string;
  mutedInk: string;
  cardStyle: { background: string; border: string; boxShadow: string };
}> = ({ row, index, accent, ink, mutedInk, cardStyle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rev = useWordReveal(row.value, 0.25 + index * 0.22);
  const pop = spring({ frame: Math.max(0, frame - (6 + index * 7)), fps, config: { damping: 15, stiffness: 140 } });
  const k = Math.max(rev, pop * 0.4);
  return (
    <div
      style={{
        ...cardStyle,
        borderRadius: 14,
        padding: '18px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        opacity: k,
        transform: `translateX(${interpolate(k, [0, 1], [-18, 0])}px)`,
      }}
    >
      <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 16, fontWeight: 700, color: mutedInk }}>{row.label}</span>
      <span style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 48, color: index === 0 ? accent : ink }}>{row.value}</span>
    </div>
  );
};

export const InstrumentScan: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  shellMode,
  allowCutout,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const cardStyle = getDarkBentoCardStyle(palette);
  const sweepDeg = (frame * 3.0) % 360;
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const isThermal = variant === 'thermal-camera';
  const isXray = variant === 'security-xray';
  const accent = isThermal ? '#F97316' : isXray ? '#38BDF8' : palette.accent;
  const cutout = allowCutout !== false && assets?.cutout ? assets.cutout : assets?.photo;

  const rows: ScanRow[] = Array.isArray(data?.specs) && data.specs.length > 0
    ? data.specs
    : [
        { label: 'TELEMETRY LOCK', value: displayText ?? 'ACTIVE' },
        { label: 'SIGNAL INTEGRITY', value: data?.stat ?? 'VERIFIED' },
      ];

  return (
    <SceneShell
      style={variant}
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={`SCAN // ${variant.toUpperCase()}`}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.03} tiltDeg={0.7}>
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            padding: `${isVertical ? 76 : 62}px ${padX}px ${bottomSafe}px`,
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: isVertical ? '1fr' : '1.15fr 0.85fr',
            gap: 32,
          }}
        >
          {/* Ambient Satellite Coastline + Radar Grid SVG */}
          <svg width={vpW} height={vpH} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, opacity: 0.42, pointerEvents: 'none' }}>
            {(variant === 'satellite-briefing' || variant === 'dark-documentary' || variant === 'briefing-board') &&
              WORLD_LAND_PATHS.map((d, idx) => (
                <path
                  key={`land-${idx}`}
                  d={d}
                  fill="rgba(56, 189, 248, 0.12)"
                  stroke="rgba(56, 189, 248, 0.32)"
                  strokeWidth={1.2}
                  transform={`scale(${1920 / MAP_WIDTH} ${1080 / MAP_HEIGHT})`}
                />
              ))}
            <circle cx={isVertical ? 960 : 1420} cy={460} r={280} fill="none" stroke={accent} strokeWidth={2.5} strokeDasharray="8 8" />
            <circle cx={isVertical ? 960 : 1420} cy={460} r={170} fill="none" stroke={accent} strokeWidth={1.8} opacity={0.55} />
            <line
              x1={isVertical ? 960 : 1420}
              y1={460}
              x2={(isVertical ? 960 : 1420) + Math.cos((sweepDeg * Math.PI) / 180) * 280}
              y2={460 + Math.sin((sweepDeg * Math.PI) / 180) * 280}
              stroke={accent}
              strokeWidth={4}
            />
          </svg>

          {/* Left Column: HUD Title + Telemetry Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', zIndex: 4 }}>
            <div style={{ opacity: rev }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 18, fontWeight: 800, color: accent, letterSpacing: 4 }}>
                  TELEMETRY // {variant.toUpperCase()}
                </span>
                {assets?.logos && assets.logos.length > 0 && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    {assets.logos.slice(0, 2).map((l) => (
                      <BrandLogoCard key={l.slug} logoPath={l.path} size={38} />
                    ))}
                  </div>
                )}
              </div>
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: isVertical ? 60 : 88,
                  lineHeight: 0.95,
                  color: palette.ink,
                  marginTop: 18,
                  textTransform: 'uppercase',
                }}
              >
                {heroTitle}
              </div>
              {displayText && (
                <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 48, fontWeight: 800, color: accent, marginTop: 14 }}>
                  {displayText}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {rows.slice(0, 3).map((r, idx) => (
                <ScanTelemetryRow
                  key={idx}
                  row={r}
                  index={idx}
                  accent={accent}
                  ink={palette.ink}
                  mutedInk={palette.mutedInk}
                  cardStyle={cardStyle}
                />
              ))}
            </div>
          </div>

          {/* Right Column: Framed Evidence / Thermal Cutout */}
          <div
            style={{
              ...cardStyle,
              borderRadius: 22,
              overflow: 'hidden',
              position: 'relative',
              zIndex: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
            }}
          >
            {cutout ? (
              <Img
                src={staticFile(cutout)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: allowCutout !== false && assets?.cutout ? 'contain' : 'cover',
                  borderRadius: 14,
                  filter: isXray
                    ? 'invert(1) hue-rotate(180deg) contrast(1.35)'
                    : isThermal
                    ? 'sepia(1) hue-rotate(-30deg) saturate(2.5) contrast(1.25)'
                    : 'contrast(1.18)',
                }}
              />
            ) : (
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, color: accent, letterSpacing: 3 }}>
                ACTIVE SCAN // {Math.round(sweepDeg)}°
              </div>
            )}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
