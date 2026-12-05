import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import type { WordTimestamp } from '../types';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';

interface SubtitleOverlayProps {
  captions: WordTimestamp[];
}

interface CaptionChunk {
  words: WordTimestamp[];
  startSec: number;
  endSec: number;
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const chunks = useMemo<CaptionChunk[]>(() => {
    const result: CaptionChunk[] = [];
    const chunkSize = 6;
    for (let i = 0; i < captions.length; i += chunkSize) {
      const slice = captions.slice(i, i + chunkSize);
      if (slice.length > 0) {
        result.push({
          words: slice,
          startSec: slice[0].startSec,
          endSec: slice[slice.length - 1].endSec,
        });
      }
    }
    return result;
  }, [captions]);

  const activeChunk = chunks.find(
    (c) => currentSec >= c.startSec - 0.05 && currentSec <= c.endSec + 0.15
  );

  if (!activeChunk) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 56,
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(17, 24, 39, 0.94)',
          border: '2px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 16,
          padding: '14px 30px',
          maxWidth: '82%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '6px 12px',
          boxShadow: '0 16px 38px rgba(17, 24, 39, 0.45)',
          fontFamily: EDITORIAL_FONTS.display,
        }}
      >
        {activeChunk.words.map((w, idx) => {
          const isCurrent =
            currentSec >= w.startSec - 0.02 && currentSec <= w.endSec + 0.05;
          return (
            <span
              key={`${w.text}-${idx}`}
              style={{
                fontSize: 34,
                fontWeight: isCurrent ? 800 : 600,
                color: isCurrent ? '#F59E0B' : '#FFFFFF',
                letterSpacing: 0.2,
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
