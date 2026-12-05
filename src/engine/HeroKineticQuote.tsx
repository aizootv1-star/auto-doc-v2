import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Quote } from 'lucide-react';
import type { BeatQuote, ZoneMode } from '../types';
import {
  EDITORIAL_FONTS,
  EDITORIAL_ZONES,
  resolveBeatZone,
} from '../theme/editorialTheme';

interface HeroKineticQuoteProps {
  data: BeatQuote;
  heroTitle: string;
  zone?: ZoneMode;
}

export const HeroKineticQuote: React.FC<HeroKineticQuoteProps> = ({
  data,
  heroTitle,
  zone,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'quote')];

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const words = data.quote.split(' ');
  const highlightLower = (data.highlightWord ?? '').toLowerCase();

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        padding: '100px 150px 180px',
        fontFamily: EDITORIAL_FONTS.body,
      }}
    >
      <div
        style={{
          maxWidth: 1440,
          backgroundColor: palette.cardBg,
          border: `2px solid ${palette.cardBorder}`,
          borderRadius: 28,
          padding: '56px 64px',
          boxShadow: palette.cardShadow,
          transform: `translateY(${interpolate(enter, [0, 1], [35, 0])}px)`,
          opacity: enter,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginBottom: 28,
          }}
        >
          <Quote size={34} color={palette.danger} />
          <span
            style={{
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: palette.danger,
            }}
          >
            {heroTitle}
          </span>
        </div>

        <div
          style={{
            fontFamily: EDITORIAL_FONTS.display,
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.22,
            color: palette.ink,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px 18px',
          }}
        >
          {words.map((word, idx) => {
            const wordSpring = spring({
              frame: Math.max(0, frame - idx * 2),
              fps,
              config: { damping: 16, stiffness: 140 },
            });
            const isHighlight =
              highlightLower &&
              word.toLowerCase().replace(/[^a-z0-9]/gi, '').includes(highlightLower);

            return (
              <span
                key={`${word}-${idx}`}
                style={{
                  display: 'inline-block',
                  opacity: wordSpring,
                  transform: `translateY(${interpolate(wordSpring, [0, 1], [18, 0])}px)`,
                  color: isHighlight ? palette.accent : palette.ink,
                  borderBottom: isHighlight ? `5px solid ${palette.danger}` : 'none',
                  paddingBottom: isHighlight ? 4 : 0,
                }}
              >
                {word}
              </span>
            );
          })}
        </div>

        {data.attribution ? (
          <div
            style={{
              marginTop: 36,
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 24,
              fontWeight: 700,
              color: palette.mutedInk,
            }}
          >
            — {data.attribution}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
