import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Circle, Triangle } from '@remotion/shapes';
import { TrendingUp } from 'lucide-react';
import type { Beat2DData, ReactionMood, ResolvedAssets, ZoneMode } from '../types';
import {
  BrandLogoCard,
  ExpressiveReactionPop,
  MicroBeatSequencer,
  useStep12fps,
} from '../presets/MotionPrimitives';
import {
  EDITORIAL_FONTS,
  EDITORIAL_ZONES,
  resolveBeatZone,
} from '../theme/editorialTheme';

interface Hero2DDataProps {
  data: Beat2DData;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
}

export const Hero2DData: React.FC<Hero2DDataProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  reactionMood,
}) => {
  const frame = useCurrentFrame();
  const stepFrame = useStep12fps(5);
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, '2d')];

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const titleOpacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const counterProgress = interpolate(frame, [0, Math.round(fps * 2.2)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const animatedCounter = Math.round(data.value * counterProgress);

  const items = data.items ?? [
    { label: data.label, value: data.value, color: palette.accent },
  ];
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <AbsoluteFill
      style={{
        color: palette.ink,
        fontFamily: EDITORIAL_FONTS.body,
        padding: '76px 110px 175px',
        justifyContent: 'center',
      }}
    >
      {/* Decorative @remotion/shapes geometric accents */}
      <div
        style={{
          position: 'absolute',
          right: 90,
          top: 76,
          opacity: 0.16,
          transform: `rotate(${interpolate(frame, [0, 300], [0, 45])}deg)`,
        }}
      >
        <Circle radius={110} fill="none" stroke={palette.accent} strokeWidth={3} />
      </div>
      <div
        style={{
          position: 'absolute',
          right: 150,
          top: 136,
          opacity: 0.14,
        }}
      >
        <Triangle length={100} direction="up" fill={palette.accentSecondary} />
      </div>

      {/* 0.0s Micro-Beat: Top Header + Brand Cards */}
      <div
        style={{
          opacity: titleOpacity,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              backgroundColor: palette.isDark ? 'rgba(245, 158, 11, 0.2)' : '#FEF3C7',
              border: `2px solid ${palette.accent}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TrendingUp size={26} color={palette.accent} />
          </div>
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: palette.accent,
            }}
          >
            {heroTitle}
          </div>
        </div>

        {/* Brand-colored logos on crisp tactile white cards */}
        {assets?.logos && assets.logos.length > 0 ? (
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {assets.logos.slice(0, 3).map((logo) => (
              <BrandLogoCard key={logo.slug} logoPath={logo.path} size={56} />
            ))}
          </div>
        ) : null}
      </div>

      {/* Main Content Card */}
      <div
        style={{
          backgroundColor: palette.cardBg,
          border: `2px solid ${palette.cardBorder}`,
          borderRadius: 28,
          padding: '44px 52px',
          boxShadow: palette.cardShadow,
          transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px)`,
        }}
      >
        {data.variant === 'counter' ? (
          <div>
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.display,
                fontSize: 34,
                fontWeight: 700,
                color: palette.mutedInk,
                marginBottom: 12,
              }}
            >
              {data.label}
            </div>
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.display,
                fontSize: 138,
                fontWeight: 900,
                lineHeight: 1.0,
                color: palette.ink,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {animatedCounter.toLocaleString()}
              {data.unit ? (
                <span style={{ fontSize: 64, color: palette.accent, marginLeft: 14 }}>
                  {data.unit}
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.display,
                fontSize: 40,
                fontWeight: 800,
                color: palette.ink,
                marginBottom: 6,
              }}
            >
              {data.label}
            </div>

            {/* 1.5s Micro-Beat: Animated Data Bars */}
            {items.map((item, idx) => {
              const barSpring = spring({
                frame: Math.max(0, frame - (16 + idx * 9)),
                fps,
                config: { damping: 15, stiffness: 115 },
              });
              const pct = Math.min(100, (item.value / maxVal) * 100);
              const barColor =
                item.color ?? (idx === 0 ? palette.accent : palette.accentSecondary);

              return (
                <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 27,
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ color: palette.ink }}>{item.label}</span>
                    <span
                      style={{
                        color: barColor,
                        fontFamily: EDITORIAL_FONTS.mono,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {Math.round(item.value * barSpring).toLocaleString()}
                      {data.unit ? ` ${data.unit}` : ''}
                    </span>
                  </div>
                  <div
                    style={{
                      height: 36,
                      width: '100%',
                      backgroundColor: palette.isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                      borderRadius: 18,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${pct * barSpring}%`,
                        backgroundColor: barColor,
                        borderRadius: 18,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3.0s Micro-Beat: Expressive Cutout Illustration Pop */}
      {reactionMood || assets?.reaction ? (
        <div
          style={{
            position: 'absolute',
            right: 96,
            bottom: 165,
            transform: `translateY(${Math.sin(stepFrame * 0.12) * 3}px)`,
          }}
        >
          <ExpressiveReactionPop
            mood={reactionMood ?? 'boom'}
            reactionPath={assets?.reaction}
            delaySec={1.9}
          />
        </div>
      ) : null}

      {/* 1.4s Micro-Beat: Bottom Insight Pill */}
      <MicroBeatSequencer delaySec={1.4}>
        <div
          style={{
            marginTop: 22,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: palette.isDark ? 'rgba(16, 185, 129, 0.2)' : '#ECFDF5',
            border: `2px solid ${palette.emerald}`,
            color: palette.emerald,
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 19,
            fontWeight: 700,
          }}
        >
          <span>VERIFIED SCALE DATA</span>
          <span>•</span>
          <span>{data.value.toLocaleString()}{data.unit ?? ''}</span>
        </div>
      </MicroBeatSequencer>
    </AbsoluteFill>
  );
};
