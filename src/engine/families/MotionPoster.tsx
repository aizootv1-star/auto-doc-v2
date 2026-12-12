import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandLogoCard, CameraRig25D, HalftoneCutoutFrame, KineticHeadline, MicroBeatZoom } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

interface BentoMetric {
  label: string;
  value: string;
  delta?: string;
}

const BentoMetricTile: React.FC<{
  item: BentoMetric;
  index: number;
  accent: string;
  ink: string;
  mutedInk: string;
  cardStyle: { background: string; border: string; boxShadow: string };
}> = ({ item, index, accent, ink, mutedInk, cardStyle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rev = useWordReveal(item.value, 0.25 + index * 0.22);
  const pop = spring({
    frame: Math.max(0, frame - (6 + index * 8)),
    fps,
    config: { damping: 15, stiffness: 135 },
  });
  const k = Math.max(rev, pop * 0.45);

  return (
    <div
      style={{
        ...cardStyle,
        borderRadius: 18,
        padding: '24px 28px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        opacity: k,
        transform: `translateY(${interpolate(k, [0, 1], [22, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 15, fontWeight: 700, color: mutedInk, letterSpacing: '0.08em' }}>
        {item.label}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 64, lineHeight: 0.96, color: index === 0 ? accent : ink, marginTop: 10 }}>
        {item.value}
      </div>
      {item.delta && (
        <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 15, fontWeight: 700, color: accent, marginTop: 8 }}>
          {item.delta}
        </div>
      )}
    </div>
  );
};

export const MotionPoster: React.FC<FamilyProps> = ({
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
  const { width, height, fps, durationInFrames, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode);
  const cardStyle = getDarkBentoCardStyle(palette);
  const rev = useWordReveal(displayText ?? heroTitle, 0.25);

  const isEditorialEditorial = variant === 'swiss-motion' && zone === 'paper' && shellMode === 'editorial';
  const accent =
    variant === 'art-deco'
      ? '#D4AF37'
      : variant === 'bauhaus-shapes'
      ? '#38BDF8'
      : variant === 'countdown' || variant === 'news-package'
      ? palette.danger
      : palette.accent;

  const isBentoMode = ['dark-keynote', 'dataviz', 'news-package', 'countdown', 'caption-news'].includes(variant);
  const isTelestrator = variant === 'telestrator' || variant === 'kino-montage';
  const lineDraw = interpolate(frame, [6, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const zoomScale =
    variant === 'flat-space-explainer'
      ? interpolate(frame, [0, Math.max(1, durationInFrames)], [1.08, 1.0], { extrapolateRight: 'clamp' })
      : 1;

  const cutout = allowCutout !== false && assets?.cutout ? assets.cutout : assets?.photo;
  const chartItems: Array<{ label: string; value: number }> = Array.isArray(data?.items)
    ? data.items.filter((x: any) => x && typeof x.value === 'number')
    : [];
  const chartMax = Math.max(1, ...chartItems.map((x) => Math.abs(x.value)));
  const rawMetrics: BentoMetric[] =
    Array.isArray(data?.metrics) && data.metrics.length > 0
      ? data.metrics
      : data?.stat
      ? [{ label: data?.tag ?? 'KEY METRIC', value: String(data.stat), delta: displayText }]
      : displayText
      ? [{ label: 'PRIMARY SIGNAL', value: displayText, delta: variant.toUpperCase() }]
      : [];

  return (
    <SceneShell
      style={variant}
      zone={zone}
      shellMode={shellMode ?? (isEditorialEditorial ? 'editorial' : 'dark-cinema')}
      heroTitle={heroTitle}
      badgeText={variant === 'news-package' ? 'BREAKING BRIEF' : variant.replace(/-/g, ' ').toUpperCase()}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.04} tiltDeg={0.6}>
        <MicroBeatZoom peakScale={1.04}>
          <div
            style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              padding: `${isVertical ? 76 : 64}px ${padX}px ${bottomSafe}px`,
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transform: `scale(${zoomScale})`,
            }}
          >
            {/* Ambient Geometric / Telestrator Vector Layer */}
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: isEditorialEditorial ? 0.16 : 0.28 }}>
              <circle cx={width * 0.78} cy={height * 0.38} r={Math.min(width, height) * 0.32} fill="none" stroke={accent} strokeWidth={2.5} strokeDasharray="10 10" />
              <circle cx={width * 0.78} cy={height * 0.38} r={Math.min(width, height) * 0.2} fill={accent} opacity={0.14} />
              {isTelestrator && (
                <path
                  d={`M ${width * 0.08} ${height * 0.65} Q ${width * 0.4} ${height * 0.32} ${width * 0.75} ${height * 0.48}`}
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth={10}
                  strokeDasharray={1600}
                  strokeDashoffset={1600 * (1 - lineDraw)}
                  strokeLinecap="round"
                />
              )}
            </svg>

            {/* Top Bar: Logos + Tag */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 10, height: 34, borderRadius: 4, backgroundColor: accent }} />
                <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: isVertical ? 16 : 18, fontWeight: 800, color: accent, letterSpacing: '0.14em' }}>
                  {variant === 'news-package' ? 'SPECIAL REPORT // BRIEFING' : variant.replace(/-/g, ' ').toUpperCase()}
                </span>
              </div>
              {assets?.logos && assets.logos.length > 0 && (
                <div style={{ display: 'flex', gap: 10 }}>
                  {assets.logos.slice(0, 3).map((l) => (
                    <BrandLogoCard key={l.slug} logoPath={l.path} size={44} />
                  ))}
                </div>
              )}
            </div>

            {/* Responsive Bento Grid */}
            <div
              style={{
                flex: 1,
                marginTop: 24,
                display: 'grid',
                gridTemplateColumns: !isVertical && (cutout || isBentoMode) ? '1.25fr 0.75fr' : '1fr',
                gap: isVertical ? 22 : 32,
                alignItems: 'stretch',
                position: 'relative',
                zIndex: 5,
              }}
            >
              {/* Primary Focal Card */}
              <div
                style={{
                  ...cardStyle,
                  borderRadius: 22,
                  padding: isVertical ? '28px 30px' : '42px 46px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: rev,
                }}
              >
                <KineticHeadline
                  text={heroTitle}
                  highlightToken={displayText?.split(/\s+/)[0]}
                  highlightColor={accent}
                  color={palette.ink}
                  fontFamily={
                    variant === 'art-deco' || variant === 'swiss-motion'
                      ? EDITORIAL_FONTS.editorial
                      : EDITORIAL_FONTS.poster
                  }
                  fontSize={isVertical ? 66 : 92}
                />

                {chartItems.length > 0 && (
                  <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: isVertical ? 22 : 24 }}>
                    {chartItems.slice(0, 4).map((ci, idx) => {
                      const barSpring = spring({
                        frame: Math.max(0, frame - (6 + idx * 7)),
                        fps,
                        config: { damping: 14, stiffness: 135 },
                      });
                      const barPct = Math.max(8, Math.round((Math.abs(ci.value) / chartMax) * 100 * barSpring));
                      const barCol = idx === chartItems.length - 1 ? accent : palette.accentSecondary;
                      return (
                        <div key={idx}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontFamily: EDITORIAL_FONTS.mono,
                              fontSize: isVertical ? 22 : 20,
                              fontWeight: 800,
                              color: palette.ink,
                              marginBottom: 8,
                            }}
                          >
                            <span>{ci.label}</span>
                            <span style={{ color: barCol }}>{ci.value.toLocaleString()}</span>
                          </div>
                          <div style={{ width: '100%', height: isVertical ? 28 : 24, backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 8, overflow: 'hidden' }}>
                            <div style={{ width: `${barPct}%`, height: '100%', backgroundColor: barCol, borderRadius: 8 }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {(displayText || data?.subtitle) && (
                  <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 58 * lineDraw, height: 6, backgroundColor: accent, borderRadius: 3 }} />
                    <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: isVertical ? 40 : 56, color: accent }}>
                      {displayText ?? data?.subtitle}
                    </div>
                  </div>
                )}
              </div>

              {/* Secondary Column: Metric Tiles + Animated Cutout/Photo */}
              {(cutout || (rawMetrics.length > 0 && (chartItems.length === 0 || Array.isArray(data?.metrics)))) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 16 : 20 }}>
                  {rawMetrics.length > 0 && (chartItems.length === 0 || Array.isArray(data?.metrics)) && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: rawMetrics.length > 1 ? '1fr 1fr' : '1fr',
                        gap: isVertical ? 14 : 20,
                      }}
                    >
                      {rawMetrics.slice(0, 2).map((m, idx) => (
                        <BentoMetricTile
                          key={idx}
                          item={m}
                          index={idx}
                          accent={accent}
                          ink={palette.ink}
                          mutedInk={palette.mutedInk}
                          cardStyle={cardStyle}
                        />
                      ))}
                    </div>
                  )}
                  {cutout && (
                    <div
                      style={{
                        ...cardStyle,
                        flex: 1,
                        borderRadius: 18,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: isVertical ? 280 : 220,
                        padding: allowCutout !== false && assets?.cutout ? 12 : 0,
                      }}
                    >
                      {allowCutout !== false && assets?.cutout ? (
                        <HalftoneCutoutFrame
                          src={staticFile(assets.cutout)}
                          width={isVertical ? 360 : 380}
                          height={isVertical ? 280 : 260}
                          delaySec={0.1}
                        />
                      ) : (
                        <Img
                          src={staticFile(cutout)}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            filter: variant === 'silhouette-rhythm' ? 'brightness(0.15) contrast(1.4)' : 'contrast(1.08)',
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
