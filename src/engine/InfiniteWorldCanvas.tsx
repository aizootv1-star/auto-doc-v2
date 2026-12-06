import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from 'remotion';
import rough from 'roughjs';
import type { Beat, BeatsDocument, WorldPos } from '../types';
import { EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';

interface InfiniteWorldCanvasProps {
  doc: BeatsDocument;
  renderBeat: (beat: Beat) => React.ReactNode;
}

const DEFAULT_PAN_HALF = 11; // 22 frames (~0.36s) smooth whip-pan between zones

function getBeatWorldPos(beat: Beat, index: number): Required<WorldPos> {
  if (beat.worldPos) {
    return {
      x: beat.worldPos.x,
      y: beat.worldPos.y,
      zoom: beat.worldPos.zoom ?? 1,
      tiltX: beat.worldPos.tiltX ?? (index % 2 === 0 ? 1.2 : -1.0),
      tiltY: beat.worldPos.tiltY ?? (index % 2 === 0 ? -1.4 : 1.4),
    };
  }
  const x = index * 2400;
  const y = index === 0 ? 0 : index % 2 === 1 ? -420 : 340;
  return {
    x,
    y,
    zoom: 1,
    tiltX: index % 2 === 0 ? 1.2 : -1.0,
    tiltY: index % 2 === 0 ? -1.4 : 1.4,
  };
}

export const InfiniteWorldCanvas: React.FC<InfiniteWorldCanvasProps> = ({
  doc,
  renderBeat,
}) => {
  const frame = useCurrentFrame();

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

  // Compute active camera state deterministically from global frame (60fps)
  const camera = useMemo(() => {
    if (timeline.length === 0) {
      return { x: 0, y: 0, zoom: 1, tiltX: 0, tiltY: 0, bg: '#F6F4EE' };
    }
    if (timeline.length === 1) {
      const only = timeline[0];
      const push = interpolate(frame, [0, only.dur], [1.0, 1.04], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        x: only.pos.x,
        y: only.pos.y,
        zoom: only.pos.zoom * push,
        tiltX: only.pos.tiltX,
        tiltY: only.pos.tiltY,
        bg: EDITORIAL_ZONES[only.zoneMode].bg,
      };
    }

    // Check if we are in a transition window between beat i and beat i+1
    for (let i = 0; i < timeline.length - 1; i++) {
      const curr = timeline[i];
      const next = timeline[i + 1];
      const panStart = Math.max(curr.start + 6, curr.end - DEFAULT_PAN_HALF);
      const panEnd = Math.min(next.end - 6, curr.end + DEFAULT_PAN_HALF);

      if (frame >= panStart && frame <= panEnd) {
        const t = interpolate(frame, [panStart, panEnd], [0, 1], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        // Subtle arc + mid-pan zoom-out so viewer sees the connecting arrow & canvas
        const zoomDip = interpolate(t, [0, 0.5, 1], [1.03, 0.78, 1.0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return {
          x: interpolate(t, [0, 1], [curr.pos.x, next.pos.x]),
          y: interpolate(t, [0, 1], [curr.pos.y, next.pos.y]),
          zoom: interpolate(t, [0, 1], [curr.pos.zoom, next.pos.zoom]) * zoomDip,
          tiltX: interpolate(t, [0, 1], [curr.pos.tiltX, next.pos.tiltX]),
          tiltY: interpolate(t, [0, 1], [curr.pos.tiltY, next.pos.tiltY]),
          bg: t < 0.5 ? EDITORIAL_ZONES[curr.zoneMode].bg : EDITORIAL_ZONES[next.zoneMode].bg,
        };
      }
    }

    // Otherwise we are inside a beat zone: gentle 60fps push-in + handheld drift
    const active =
      timeline.find((item) => frame >= item.start && frame < item.end) ??
      timeline[timeline.length - 1];

    const localProgress = interpolate(frame, [active.start, active.end], [0, 1], {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const gentlePush = interpolate(localProgress, [0, 1], [1.0, 1.045]);
    const driftX = Math.sin(frame * 0.032) * 5;
    const driftY = Math.cos(frame * 0.027) * 4;

    return {
      x: active.pos.x + driftX,
      y: active.pos.y + driftY,
      zoom: active.pos.zoom * gentlePush,
      tiltX: interpolate(localProgress, [0, 1], [active.pos.tiltX, -active.pos.tiltX * 0.5]),
      tiltY: interpolate(localProgress, [0, 1], [active.pos.tiltY, -active.pos.tiltY * 0.5]),
      bg: EDITORIAL_ZONES[active.zoneMode].bg,
    };
  }, [frame, timeline]);

  // Pre-compute rough.js hand-drawn connector arrows between consecutive beat zones
  const connectors = useMemo(() => {
    const gen = rough.generator();
    const list: Array<{
      id: string;
      paths: ReturnType<typeof gen.toPaths>;
      arrowHead: { x: number; y: number; angleDeg: number };
      startFrame: number;
    }> = [];

    for (let i = 0; i < timeline.length - 1; i++) {
      const a = timeline[i];
      const b = timeline[i + 1];
      const x1 = a.pos.x + 820;
      const y1 = a.pos.y;
      const x2 = b.pos.x - 820;
      const y2 = b.pos.y;
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2 - 140;

      const curve = gen.curve(
        [
          [x1, y1],
          [midX, midY],
          [x2, y2],
        ],
        {
          seed: 100 + i * 17,
          roughness: 1.8,
          stroke: '#D97706',
          strokeWidth: 6,
          strokeLineDash: [18, 12],
        }
      );
      const angleDeg = (Math.atan2(y2 - midY, x2 - midX) * 180) / Math.PI;
      list.push({
        id: `conn-${a.beat.id}-${b.beat.id}`,
        paths: gen.toPaths(curve),
        arrowHead: { x: x2, y: y2, angleDeg },
        startFrame: Math.max(0, a.end - 18),
      });
    }
    return list;
  }, [timeline]);

  // Compute world bounds for the SVG connector layer
  const worldBounds = useMemo(() => {
    let minX = -1500;
    let maxX = 2500;
    let minY = -1200;
    let maxY = 1200;
    for (const item of timeline) {
      minX = Math.min(minX, item.pos.x - 1400);
      maxX = Math.max(maxX, item.pos.x + 1400);
      minY = Math.min(minY, item.pos.y - 1000);
      maxY = Math.max(maxY, item.pos.y + 1000);
    }
    return {
      minX,
      minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }, [timeline]);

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
      {/* Global 60fps Continuous Camera Rig */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transformOrigin: '0 0',
          transform: `translate3d(960px, 540px, 0) scale(${camera.zoom}) rotateX(${camera.tiltX}deg) rotateY(${camera.tiltY}deg) translate3d(${-camera.x}px, ${-camera.y}px, 0)`,
        }}
      >
        {/* Windowed Zone Surfaces on the Infinite Canvas ([prev, curr, next]) */}
        {windowedTimeline.map(({ beat, pos, zoneMode }) => {
          const palette = EDITORIAL_ZONES[zoneMode];
          return (
            <div
              key={`zone-bg-${beat.id}`}
              style={{
                position: 'absolute',
                left: pos.x - 1120,
                top: pos.y - 660,
                width: 2240,
                height: 1320,
                borderRadius: 48,
                backgroundColor: palette.bg,
                backgroundImage: `${palette.bgGradient}, radial-gradient(${palette.dotColor} 2px, transparent 2px)`,
                backgroundSize: '100% 100%, 28px 28px',
                border: `3px solid ${palette.cardBorder}`,
                boxShadow: palette.cardShadow,
              }}
            />
          );
        })}

        {/* Hand-drawn rough.js Editorial Connector Arrows between Zones */}
        <svg
          width={worldBounds.width}
          height={worldBounds.height}
          viewBox={`${worldBounds.minX} ${worldBounds.minY} ${worldBounds.width} ${worldBounds.height}`}
          style={{
            position: 'absolute',
            left: worldBounds.minX,
            top: worldBounds.minY,
            pointerEvents: 'none',
            overflow: 'visible',
          }}
        >
          {connectors.map((c) => {
            const drawOpacity = interpolate(frame, [c.startFrame, c.startFrame + 16], [0.25, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <g key={c.id} opacity={drawOpacity}>
                {c.paths.map((p, idx) => (
                  <path
                    key={idx}
                    d={p.d}
                    stroke={p.stroke}
                    strokeWidth={p.strokeWidth}
                    fill="none"
                    strokeDasharray="18 12"
                    strokeLinecap="round"
                  />
                ))}
                <g
                  transform={`translate(${c.arrowHead.x}, ${c.arrowHead.y}) rotate(${c.arrowHead.angleDeg})`}
                >
                  <polygon points="0,0 -28,-14 -22,0 -28,14" fill="#D97706" />
                </g>
              </g>
            );
          })}
        </svg>

        {/* Windowed Beat Content Zones ([prev, curr, next] for 15-min zero-OOM) */}
        {windowedTimeline.map(({ beat, start, dur, pos }) => (
          <Sequence
            key={beat.id}
            from={start}
            durationInFrames={dur + 18}
            layout="none"
          >
            <div
              style={{
                position: 'absolute',
                left: pos.x - 960,
                top: pos.y - 540,
                width: 1920,
                height: 1080,
                overflow: 'hidden',
              }}
            >
              {renderBeat(beat)}
            </div>
          </Sequence>
        ))}
      </div>
    </AbsoluteFill>
  );
};
