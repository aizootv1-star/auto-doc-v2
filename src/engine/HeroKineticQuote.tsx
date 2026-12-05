import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Quote } from 'lucide-react';
import type { BeatQuote } from '../types';

interface HeroKineticQuoteProps {
  data: BeatQuote;
  heroTitle: string;
}

export const HeroKineticQuote: React.FC<HeroKineticQuoteProps> = ({
  data,
  heroTitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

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
        backgroundColor: '#09090B',
        backgroundImage:
          'radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.14), transparent 65%)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '100px 150px 180px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: 1440,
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
          <Quote size={34} color="#EF4444" />
          <span
            style={{
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: '#EF4444',
            }}
          >
            {heroTitle}
          </span>
        </div>

        <div
          style={{
            fontSize: 68,
            fontWeight: 900,
            lineHeight: 1.22,
            color: '#FAFAFA',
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
                  color: isHighlight ? '#F59E0B' : '#FAFAFA',
                  borderBottom: isHighlight ? '5px solid #EF4444' : 'none',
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
              fontSize: 28,
              fontWeight: 600,
              color: '#A1A1AA',
            }}
          >
            — {data.attribution}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
