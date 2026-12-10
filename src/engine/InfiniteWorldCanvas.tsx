import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Beat, BeatsDocument, WorldPos } from '../types';
import { EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import { WordSyncContext } from './SceneShell';

interface InfiniteWorldCanvasProps {
  doc: BeatsDocument;
  renderBeat: (beat: Beat) => React.ReactNode;
}

const DEFAULT_PAN_HALF = 11; // 22 frames (~0.36s) smooth whip-pan between scenes

function getBeatWorldPos(beat: Beat, index: number): Required<WorldPos> {
  if (beat.worldPos) {
    return {
      x: beat.worldPos.x,
      y: beat.worldPos.y,
      zoom: beat.worldPos.zoom ?? 1,
      tiltX: beat.worldPos.tiltX ?? 0,
      tiltY: beat.worldPos.tiltY ?? 0,
    };
  }
  const x = index * 2100;
  const y = 0;
  return { x, y, zoom: 1, tiltX: 0, tiltY: 0 };
}

export const InfiniteWorldCanvas: React.FC<InfiniteWorldCanvasProps> = ({
  doc,
  renderBeat,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const words = useMemo(
    () => (doc.wordTimestamps && doc.wordTimestamps.length > 0 ? doc.wordTimestamps : doc.captions ?? []),
    [doc.wordTimestamps, doc.captions]
  );

  const timeline = useMemo(() => {
    let cursor = 0;
    return doc.beats.map((beat, idx) => {
      const start = cursor;
      const dur = Math.max(1, beat.durationInFrames);
      const end = start + dur;
      cursor = end;
      const pos = getBeatWorldPos(beat, idx);
      const zoneMode = resolveBeatZone(beat.zone, beat.style);
      return { beat, idx, start, end, dur, pos, zoneMode };
    });
  }, [doc.beats]);

  const camera = useMemo(() => {
    if (timeline.length === 0) {
      return { x: 0, y: 0, zoom: 1, tiltX: 0, tiltY: 0, bg: '#F6F4EE' };
    }
    if (timeline.length === 1) {
      const only = timeline[0];
      const push = interpolate(frame, [0, only.dur], [1.0, 1.03], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        x: only.pos.x,
        y: only.pos.y,
        zoom: only.pos.zoom * push,
        tiltX: 0,
        tiltY: 0,
        bg: EDITORIAL_ZONES[only.zoneMode].bg,
      };
    }

    let segIdx = timeline.length - 1;
    for (let i = 0; i < timeline.length; i++) {
      if (frame < timeline[i].end) {
        segIdx = i;
        break;
      }
    }

    const curr = timeline[segIdx];
    const prev = segIdx > 0 ? timeline[segIdx - 1] : curr;
    const next = segIdx < timeline.length - 1 ? timeline[segIdx + 1] : curr;
    const panInEnd = curr.start + Math.min(DEFAULT_PAN_HALF, Math.floor(curr.dur * 0.25));
    const panOutStart = curr.end - Math.min(DEFAULT_PAN_HALF, Math.floor(curr.dur * 0.25));
    const ease = Easing.inOut(Easing.cubic);

    let x = curr.pos.x;
    let y = curr.pos.y;
    let zoom = curr.pos.zoom;
    let tiltX = curr.pos.tiltX;
    let tiltY = curr.pos.tiltY;

    if (segIdx > 0 && frame < panInEnd) {
      const t = interpolate(frame, [curr.start - DEFAULT_PAN_HALF, panInEnd], [0, 1], {
        easing: ease,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      x = prev.pos.x + (curr.pos.x - prev.pos.x) * t;
      y = prev.pos.y + (curr.pos.y - prev.pos.y) * t;
      zoom = (prev.pos.zoom + (curr.pos.zoom - prev.pos.zoom) * t) * (1 - 0.04 * Math.sin(Math.PI * t));
      tiltX = prev.pos.tiltX + (curr.pos.tiltX - prev.pos.tiltX) * t;
      tiltY = prev.pos.tiltY + (curr.pos.tiltY - prev.pos.tiltY) * t;
    } else if (segIdx < timeline.length - 1 && frame > panOutStart) {
      const t = interpolate(frame, [panOutStart, curr.end + DEFAULT_PAN_HALF], [0, 1], {
        easing: ease,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      x = curr.pos.x + (next.pos.x - curr.pos.x) * t;
      y = curr.pos.y + (next.pos.y - curr.pos.y) * t;
      zoom = (curr.pos.zoom + (next.pos.zoom - curr.pos.zoom) * t) * (1 - 0.04 * Math.sin(Math.PI * t));
      tiltX = curr.pos.tiltX + (next.pos.tiltX - curr.pos.tiltX) * t;
      tiltY = curr.pos.tiltY + (next.pos.tiltY - curr.pos.tiltY) * t;
    } else {
      const localPush = interpolate(frame, [curr.start, curr.end], [1.0, 1.03], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      zoom = curr.pos.zoom * localPush;
    }

    return {
      x,
      y,
      zoom,
      tiltX,
      tiltY,
      bg: EDITORIAL_ZONES[curr.zoneMode].bg,
    };
  }, [frame, timeline]);

  const activeIndex = useMemo(() => {
    const idx = timeline.findIndex((item) => frame >= item.start && frame < item.end);
    return idx === -1 ? Math.max(0, timeline.length - 1) : idx;
  }, [frame, timeline]);

  const windowedTimeline = useMemo(
    () =>
      timeline.filter(
        (item) => item.idx >= activeIndex - 1 && item.idx <= activeIndex + 1
      ),
    [timeline, activeIndex]
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: camera.bg,
        perspective: 1800,
        overflow: 'hidden',
      }}
    >
      {/* Global 60fps Continuous Camera Rig (Full-Bleed Scenes, Zero PPT Boxes, Zero Orange Arrows) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transformOrigin: '0 0',
          transform: `translate3d(960px, 540px, 0) scale(${camera.zoom}) rotateX(${camera.tiltX}deg) rotateY(${camera.tiltY}deg) translate3d(${-camera.x}px, ${-camera.y}px, 0)`,
        }}
      >
        {windowedTimeline.map(({ beat, start, dur, pos }) => (
          <div
            key={beat.id}
            style={{
              position: 'absolute',
              left: pos.x - 960,
              top: pos.y - 540,
              width: 1920,
              height: 1080,
              overflow: 'hidden',
            }}
          >
            <Sequence from={start} durationInFrames={dur} layout="none">
              <WordSyncContext.Provider
                value={{ words, beatStartSec: start / fps }}
              >
                {renderBeat(beat)}
              </WordSyncContext.Provider>
            </Sequence>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
