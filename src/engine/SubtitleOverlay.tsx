import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import type { WordTimestamp } from '../types';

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
        paddingBottom: 64,
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(9, 11, 16, 0.78)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: 14,
          padding: '14px 28px',
          maxWidth: '82%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '6px 12px',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
          fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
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
                color: isCurrent ? '#F59E0B' : '#F8FAFC',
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
