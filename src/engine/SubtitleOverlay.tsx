import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { WordTimestamp } from '../types';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import { PRAMAN_FONTS, PRAMAN_SURFACE } from '../theme/pramanTokens';

interface SubtitleOverlayProps {
  captions: WordTimestamp[];
  variant?: 'classic' | 'praman-daylight' | 'praman-carbon';
}

interface CaptionChunk {
  words: WordTimestamp[];
  startSec: number;
  endSec: number;
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({ captions, variant = 'classic' }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isVertical = height > width;
  const currentSec = frame / fps;

  const chunks = useMemo<CaptionChunk[]>(() => {
    const result: CaptionChunk[] = [];
    const chunkSize = isVertical ? 4 : 6;
    let buf: WordTimestamp[] = [];
    for (let i = 0; i < captions.length; i++) {
      const w = captions[i];
      if (buf.length > 0) {
        const prev = buf[buf.length - 1];
        const gap = w.startSec - prev.endSec;
        if (buf.length >= chunkSize || gap > 0.36) {
          result.push({
            words: buf,
            startSec: buf[0].startSec,
            endSec: prev.endSec,
          });
          buf = [];
        }
      }
      buf.push(w);
    }
    if (buf.length > 0) {
      result.push({
        words: buf,
        startSec: buf[0].startSec,
        endSec: buf[buf.length - 1].endSec,
      });
    }
    return result;
  }, [captions, isVertical]);

  const activeChunk = chunks.find((c, i) => {
    const nextStart = i < chunks.length - 1 ? chunks[i + 1].startSec - 0.05 : c.endSec + 0.14;
    const maxEnd = Math.min(c.endSec + 0.14, nextStart);
    return currentSec >= c.startSec - 0.04 && currentSec <= maxEnd;
  });

  if (!activeChunk) {
    return null;
  }

  const chunkStartFrame = Math.round(activeChunk.startSec * fps);
  const pillPop = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 16, stiffness: 200 },
  });

  const isPraman = variant !== 'classic';
  const isPramanCarbon = variant === 'praman-carbon';

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: isVertical ? 148 : 56,
      }}
    >
      <div
        style={{
          backgroundColor: isPraman
            ? isPramanCarbon
              ? PRAMAN_SURFACE.paper
              : PRAMAN_SURFACE.ink
            : 'rgba(11, 15, 23, 0.90)',
          border: isPraman ? `1.5px solid ${PRAMAN_SURFACE.ink}` : '2px solid rgba(255, 255, 255, 0.18)',
          borderLeft: isPraman ? `6px solid ${PRAMAN_SURFACE.vermilion}` : undefined,
          borderRadius: isPraman ? 2 : 16,
          padding: isVertical ? '14px 26px' : '14px 30px',
          maxWidth: isVertical ? '88%' : '80%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: isVertical ? '6px 12px' : '6px 14px',
          boxShadow: isPraman ? PRAMAN_SURFACE.lithoShadow : '0 16px 38px rgba(0, 0, 0, 0.45)',
          fontFamily: isPraman ? PRAMAN_FONTS.hindiDisplay : EDITORIAL_FONTS.display,
          transform: `translateY(${interpolate(pillPop, [0, 1], [10, 0])}px) scale(${interpolate(pillPop, [0, 1], [0.96, 1])})`,
        }}
      >
        {activeChunk.words.map((w, idx) => {
          const isCurrent =
            currentSec >= w.startSec - 0.03 && currentSec <= w.endSec + 0.06;
          const baseInk = isPraman
            ? isPramanCarbon
              ? PRAMAN_SURFACE.ink
              : PRAMAN_SURFACE.paper
            : '#F8FAFC';
          const activeInk = isPraman
            ? isPramanCarbon
              ? PRAMAN_SURFACE.vermilion
              : '#F2B31B'
            : '#FACC15';
          const hasHindi = /[\u0900-\u097F]/.test(w.text);
          return (
            <span
              key={`${w.text}-${idx}`}
              style={{
                fontSize: isVertical ? 40 : 34,
                fontWeight: isCurrent ? 800 : 700,
                lineHeight: 1.32,
                color: isCurrent ? activeInk : baseInk,
                letterSpacing: hasHindi ? 0 : 0.2,
                transform: isCurrent && !isPraman ? 'scale(1.06)' : undefined,
                display: 'inline-block',
                textShadow: !isPraman && isCurrent ? '0 2px 10px rgba(250, 204, 21, 0.35)' : undefined,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
