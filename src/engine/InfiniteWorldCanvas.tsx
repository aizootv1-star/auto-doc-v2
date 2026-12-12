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
import { getChannelTheme } from '../theme/channelThemes';
import { resolveChannelAwarePalette } from '../theme/editorialTheme';
import { resolveShellMode, WordSyncContext } from './SceneShell';
import { buildDeterministicTimeline } from './transitionUtils';

interface InfiniteWorldCanvasProps {
  doc: BeatsDocument;
  renderBeat: (beat: Beat) => React.ReactNode;
}

const PAN_OFFSETS: Array<[number, number]> = [
  [2100, 0],
  [1850, 720],
  [2100, -640],
  [1950, 480],
  [2100, -480],
];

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

  const overlapFrames = Math.max(0, doc.transitionFrames ?? 12);

  const timeline = useMemo(() => {
    const base = buildDeterministicTimeline(doc.beats, overlapFrames);
    let curX = 0;
    let curY = 0;

    return base.map((seg, idx) => {
      if (idx > 0) {
        const prev = base[idx - 1];
        if (prev.transitionOut === 'zoom-in') {
          // Keep exact (x, y) anchor for seamless Z-axis push-through crossfade
        } else if (prev.transitionOut === 'pan') {
          const [dx, dy] = PAN_OFFSETS[idx % PAN_OFFSETS.length];
          curX += dx;
          curY += dy;
        } else {
          // Hard cut: instant jump to clean next spatial slot
          curX += 2100;
          curY = (idx % 2 === 0 ? 1 : -1) * 320;
        }
      }

      const wp: WorldPos | undefined = seg.beat.worldPos;
      const pos: Required<WorldPos> = {
        x: curX,
        y: curY,
        zoom: wp?.zoom ?? 1,
        tiltX: wp?.tiltX ?? 0,
        tiltY: wp?.tiltY ?? 0,
      };

      return {
        ...seg,
        pos,
        bgColor: resolveChannelAwarePalette(
          doc.channel,
          seg.beat.zone,
          seg.beat.style,
          resolveShellMode(seg.beat.shellMode, seg.beat.style)
        ).bg,
      };
    });
  }, [doc.beats, doc.channel, overlapFrames]);

  const fallbackBg = getChannelTheme(doc.channel).palette.bg;

  const camera = useMemo(() => {
    if (timeline.length === 0) {
      return { x: 0, y: 0, zoom: 1, tiltX: 0, tiltY: 0, bg: fallbackBg };
    }
    if (timeline.length === 1) {
      const only = timeline[0];
      const push = interpolate(frame, [0, only.dur], [1.0, 1.045], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        x: only.pos.x,
        y: only.pos.y,
        zoom: only.pos.zoom * push,
        tiltX: 0,
        tiltY: 0,
        bg: only.bgColor,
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
    const panOutStart =
      segIdx < timeline.length - 1 && curr.stepOverlap > 0
        ? curr.end - curr.stepOverlap
        : curr.end;
    const soloStart = segIdx > 0 ? curr.start + prev.stepOverlap : curr.start;
    const ease = Easing.inOut(Easing.cubic);

    let x = curr.pos.x;
    let y = curr.pos.y;
    let zoom = curr.pos.zoom;
    let tiltX = curr.pos.tiltX;
    let tiltY = curr.pos.tiltY;

    if (
      segIdx < timeline.length - 1 &&
      curr.stepOverlap > 0 &&
      curr.transitionOut === 'pan' &&
      frame >= panOutStart
    ) {
      const t = interpolate(frame, [panOutStart, curr.end], [0, 1], {
        easing: ease,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      x = curr.pos.x + (next.pos.x - curr.pos.x) * t;
      y = curr.pos.y + (next.pos.y - curr.pos.y) * t;
      zoom = curr.pos.zoom + (next.pos.zoom - curr.pos.zoom) * t;
      tiltX = curr.pos.tiltX + (next.pos.tiltX - curr.pos.tiltX) * t;
      tiltY = curr.pos.tiltY + (next.pos.tiltY - curr.pos.tiltY) * t;
    } else if (curr.transitionOut !== 'zoom-in' || frame < panOutStart) {
      const settleT = interpolate(frame, [soloStart, Math.max(soloStart + 1, panOutStart)], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const localPush =
        curr.transitionOut === 'hard-cut'
          ? 1.0 + 0.035 * settleT
          : 1.0 + 0.02 * Math.sin(Math.PI * settleT);
      zoom = curr.pos.zoom * localPush;
    }

    return {
      x,
      y,
      zoom,
      tiltX,
      tiltY,
      bg: curr.bgColor,
    };
  }, [fallbackBg, frame, timeline]);

  const activeIndex = useMemo(() => {
    const idx = timeline.findIndex((item) => frame >= item.start && frame < item.end);
    return idx === -1 ? Math.max(0, timeline.length - 1) : idx;
  }, [frame, timeline]);

  const windowedTimeline = useMemo(
    () =>
      timeline.filter(
        (item) =>
          (frame >= item.start - 1 && frame <= item.end) ||
          (item.idx >= activeIndex - 1 && item.idx <= activeIndex + 1)
      ),
    [timeline, activeIndex, frame]
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: camera.bg,
        perspective: 1800,
        overflow: 'hidden',
      }}
    >
      {/* Global 60fps Camera Rig supporting Hard-Cut, Z-Axis Zoom-In, and Spatial Pan */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transformOrigin: '0 0',
          transform: `translate3d(960px, 540px, 0) scale(${camera.zoom}) rotateX(${camera.tiltX}deg) rotateY(${camera.tiltY}deg) translate3d(${-camera.x}px, ${-camera.y}px, 0)`,
        }}
      >
        {windowedTimeline.map(({ beat, idx, start, end, dur, stepOverlap, transitionOut, pos }) => {
          const prevSeg = idx > 0 ? timeline[idx - 1] : null;
          let zOpacity = 1;
          let zScale = 1;
          let zIndex = idx;

          if (transitionOut === 'zoom-in' && stepOverlap > 0 && frame >= end - stepOverlap) {
            const p = interpolate(frame, [end - stepOverlap, end], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            zOpacity = 1 - p;
            zScale = interpolate(p, [0, 1], [1.0, 1.18]);
            zIndex = idx + 1;
          } else if (
            prevSeg &&
            prevSeg.transitionOut === 'zoom-in' &&
            prevSeg.stepOverlap > 0 &&
            frame < start + prevSeg.stepOverlap
          ) {
            const p = interpolate(frame, [start, start + prevSeg.stepOverlap], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            zOpacity = p;
            zScale = interpolate(p, [0, 1], [0.92, 1.0]);
          }

          return (
            <div
              key={beat.id}
              style={{
                position: 'absolute',
                left: pos.x - 960,
                top: pos.y - 540,
                width: 1920,
                height: 1080,
                overflow: 'hidden',
                opacity: zOpacity,
                zIndex,
                transform: zScale !== 1 ? `scale(${zScale})` : undefined,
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
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
