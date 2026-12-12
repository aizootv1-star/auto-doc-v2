import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useCaptionsVisible, useScenePalette, useWordReveal } from '../SceneShell';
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
  const { durationInFrames } = useVideoConfig();
  const captionsVisible = useCaptionsVisible();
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
  const rawMetrics: BentoMetric[] = Array.isArray(data?.metrics) && data.metrics.length > 0
    ? data.metrics
    : [
        { label: 'PRIMARY SIGNAL', value: displayText ?? 'KEY SHIFT', delta: variant.toUpperCase() },
        { label: 'STATUS', value: data?.stat ?? 'VERIFIED', delta: data?.tag ?? 'CASE AUDIT' },
      ];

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
      <CameraRig25D zoomPunch={1.03} tiltDeg={0.6}>
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            padding: `64px 88px ${captionsVisible ? 186 : 72}px`,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transform: `scale(${zoomScale})`,
          }}
        >
          {/* Ambient Geometric / Telestrator Vector Layer */}
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: isEditorialEditorial ? 0.16 : 0.28 }}>
            <circle cx={1520} cy={420} r={340} fill="none" stroke={accent} strokeWidth={2.5} strokeDasharray="10 10" />
            <circle cx={1520} cy={420} r={220} fill={accent} opacity={0.14} />
            {isTelestrator && (
              <path
                d="M 140 690 Q 720 340 1340 520"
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
              <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 18, fontWeight: 800, color: accent, letterSpacing: '0.16em' }}>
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

          {/* Main 2026 Dark Bento Grid */}
          <div
            style={{
              flex: 1,
              marginTop: 28,
              display: 'grid',
              gridTemplateColumns: cutout || isBentoMode ? '1.25fr 0.75fr' : '1fr',
              gap: 32,
              alignItems: 'stretch',
              position: 'relative',
              zIndex: 5,
            }}
          >
            {/* Left Primary Focal Card */}
            <div
              style={{
                ...cardStyle,
                borderRadius: 22,
                padding: '42px 46px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: rev,
              }}
            >
              <div
                style={{
                  fontFamily:
                    variant === 'art-deco' || variant === 'swiss-motion'
                      ? EDITORIAL_FONTS.editorial
                      : EDITORIAL_FONTS.poster,
                  fontSize: 96,
                  lineHeight: 0.94,
                  fontWeight: 900,
                  color: palette.ink,
                  textTransform: 'uppercase',
                }}
              >
                {heroTitle}
              </div>

              {(displayText || data?.subtitle) && (
                <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 18 }}>
                  <div style={{ width: 72 * lineDraw, height: 6, backgroundColor: accent, borderRadius: 3 }} />
                  <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 56, color: accent }}>
                    {displayText ?? data?.subtitle}
                  </div>
                </div>
              )}
            </div>

            {/* Right Bento Column: Metric Tiles + Optional Cutout/Photo */}
            {(cutout || isBentoMode) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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
                      minHeight: 220,
                    }}
                  >
                    <Img
                      src={staticFile(cutout)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: allowCutout !== false && assets?.cutout ? 'contain' : 'cover',
                        filter: variant === 'silhouette-rhythm' ? 'brightness(0.15) contrast(1.4)' : 'contrast(1.1)',
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
