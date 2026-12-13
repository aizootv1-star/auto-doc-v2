import React, { useId } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  CITY_COORDS,
  MAP_HEIGHT,
  MAP_WIDTH,
  WORLD_LAND_PATHS,
  projectLonLat,
} from '../data/worldLandPaths';
import { useChannelId } from '../theme/channelThemes';
import {
  PRAMAN_FONTS,
  PRAMAN_SPRINGS,
  PRAMAN_SURFACE,
  PRAMAN_TIMING,
  getPramanNicheTokens,
  type PramanNicheToken,
} from '../theme/pramanTokens';
import type { Beat, PramanPlateKind, PramanRevealKind } from '../types';
import {
  useBeatGridPulse,
  useViewportMetrics,
  useWordReveal,
} from './SceneShell';

function hasDevanagari(txt: string): boolean {
  return /[\u0900-\u097F]/.test(txt);
}

export function resolvePramanPlate(beat: Beat): PramanPlateKind {
  const explicit = beat.dataPraman?.plate ?? (beat.sceneData?.plate as PramanPlateKind | undefined);
  if (explicit) return explicit;
  const sd = beat.sceneData ?? {};
  if (sd.destinations || sd.origin) return 'geo-atlas';
  if (Array.isArray(sd.steps) && sd.steps.length > 0) return 'money-trail';
  if (beat.dataPraman?.receiptRows?.length || beat.dataPraman?.liquidSegments?.length || beat.dataPraman?.gaugeValue !== undefined) {
    return 'money-trail';
  }
  if (sd.leftName && sd.rightName) return 'dual-ledger';
  if (Array.isArray(sd.events) && sd.events.length > 0) return 'timeline-ledger';
  if (Array.isArray(sd.candles) || Array.isArray(sd.points) || beat.dataPraman?.series) return 'data-chart';
  if (Array.isArray(sd.facts) || sd.stamp || sd.caseId || beat.dataPraman?.loupeExtract || beat.dataPraman?.newsExcerpt) {
    return 'exhibit-loupe';
  }
  if (Array.isArray(sd.specs) && sd.specs.length > 0) return 'mechanism-cad';
  if (Array.isArray(sd.scores) || Array.isArray(beat.dataPraman?.scores)) return 'scorecard-dna';
  if (Array.isArray(sd.actions) || Array.isArray(beat.dataPraman?.actions)) return 'aapke-liye';
  if (sd.claimText || beat.dataPraman?.claimText || beat.dataPraman?.strikeText) return 'counter-flip';
  if (Array.isArray(sd.frames) || beat.dataPraman?.terminalText) return 'redflag-strip';
  if ((beat.data25d?.statTarget !== undefined || beat.dataPraman?.odometerTo !== undefined) && !beat.resolvedAssets?.photo) {
    return 'one-number';
  }
  if (beat.resolvedAssets?.photo && beat.dataQuote?.quote) return 'fullbleed-photo';
  return 'cover-monolith';
}

export function isPramanCarbonBeat(beat?: Beat): boolean {
  if (!beat || beat.style !== 'praman-rekha') return false;
  if (beat.dataPraman?.polarity) return beat.dataPraman.polarity === 'carbon';
  const plate = resolvePramanPlate(beat);
  return plate === 'counter-flip' || plate === 'redflag-strip';
}

function resolveRevealKind(beat: Beat, beatIndex: number, plate: PramanPlateKind): PramanRevealKind {
  if (beat.dataPraman?.reveal) return beat.dataPraman.reveal;
  if (plate === 'geo-atlas') return 'origami';
  if (plate === 'exhibit-loupe') return 'iris';
  if (plate === 'dual-ledger') return 'curtain-wing';
  if (plate === 'redflag-strip') return 'flash';
  const cycle: PramanRevealKind[] = ['rip', 'origami', 'polaroid', 'mask-swipe', 'iris', 'curtain-wing', 'caliper'];
  return cycle[beatIndex % cycle.length];
}

function substrateBackgroundImage(niche: PramanNicheToken, isCarbon: boolean): string {
  const foldCrease =
    'linear-gradient(90deg, transparent 49.4%, rgba(20,17,14,0.065) 50%, rgba(255,255,255,0.22) 50.4%, transparent 51%)';
  if (isCarbon) {
    return (
      'repeating-linear-gradient(0deg, rgba(242,239,233,0.03) 0 1px, transparent 1px 4px), ' +
      'radial-gradient(rgba(242,239,233,0.05) 0.8px, transparent 0.9px)'
    );
  }
  const fibre = 'repeating-linear-gradient(96deg, rgba(20,17,14,0.015) 0 1px, transparent 1px 3px)';
  if (niche.substrate === 'mm-grid') {
    return `${foldCrease}, ${fibre}, linear-gradient(to right, rgba(11,107,88,0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,107,88,0.065) 1px, transparent 1px)`;
  }
  if (niche.substrate === 'graph') {
    return `${foldCrease}, ${fibre}, linear-gradient(to right, rgba(22,91,51,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(22,91,51,0.055) 1px, transparent 1px)`;
  }
  if (niche.substrate === 'ledger') {
    return `${foldCrease}, ${fibre}, repeating-linear-gradient(to bottom, transparent 0 43px, rgba(20,17,14,0.045) 44px)`;
  }
  if (niche.substrate === 'graticule') {
    return `${foldCrease}, ${fibre}, linear-gradient(to right, rgba(21,70,192,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(21,70,192,0.05) 1px, transparent 1px)`;
  }
  return `${foldCrease}, ${fibre}, radial-gradient(rgba(20,17,14,0.04) 0.75px, transparent 0.8px)`;
}

/* ---------- Physical Desk & Dossier Props (m1, m4, m5, v4_davinci) ---------- */

const PunchHoleRail: React.FC<{ isCarbon: boolean; isVertical: boolean }> = ({ isCarbon, isVertical }) => {
  const holeCount = 6;
  const topStart = isVertical ? 220 : 120;
  const step = isVertical ? 230 : 145;
  return (
    <div style={{ position: 'absolute', left: isVertical ? 14 : 18, top: 0, bottom: 0, pointerEvents: 'none', zIndex: 25 }}>
      {Array.from({ length: holeCount }).map((_, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            top: topStart + idx * step,
            width: 14,
            height: 14,
            borderRadius: '50%',
            backgroundColor: isCarbon ? '#050607' : 'rgba(20,17,14,0.16)',
            border: `1.5px solid ${isCarbon ? 'rgba(242,239,233,0.18)' : 'rgba(20,17,14,0.28)'}`,
            boxShadow: isCarbon ? 'none' : 'inset 1px 2px 3px rgba(0,0,0,0.22)',
          }}
        />
      ))}
    </div>
  );
};

const SunlightShadowSweep: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const shift = interpolate(frame, [0, Math.max(1, durationInFrames)], [-140, 120], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      style={{
        position: 'absolute',
        inset: '-20%',
        pointerEvents: 'none',
        zIndex: 2,
        backgroundImage:
          'linear-gradient(122deg, rgba(255,248,230,0) 24%, rgba(255,250,235,0.24) 37%, rgba(20,17,14,0.05) 54%, rgba(255,248,230,0) 68%)',
        transform: `translateX(${shift}px)`,
      }}
    />
  );
};

const TapeCorner: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <div
    style={{
      position: 'absolute',
      width: 46,
      height: 15,
      backgroundColor: 'rgba(247, 240, 218, 0.85)',
      border: '1px solid rgba(20, 17, 14, 0.22)',
      boxShadow: '0 2px 4px rgba(0,0,0,0.14)',
      zIndex: 12,
      ...style,
    }}
  />
);

/* ---------- Reusable Trained Widgets (13-Video Synthesis, FPS-Normalized) ---------- */

const LithoStamp: React.FC<{ text: string; delaySec?: number; compact?: boolean }> = ({
  text,
  delaySec = 0.7,
  compact = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const delayFrames = Math.round(delaySec * fps);
  const s = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: PRAMAN_SPRINGS.stamp,
  });
  const scale = interpolate(s, [0, 1], [1.55, 1]);
  const opacity = frame < delayFrames ? 0 : Math.min(1, s * 1.4);

  return (
    <div
      style={{
        display: 'inline-block',
        fontFamily: PRAMAN_FONTS.mono,
        fontWeight: 700,
        fontSize: compact ? 14 : 18,
        letterSpacing: '0.09em',
        color: PRAMAN_SURFACE.vermilion,
        border: `2.5px solid ${PRAMAN_SURFACE.vermilion}`,
        backgroundColor: 'rgba(251, 248, 240, 0.95)',
        padding: compact ? '4px 10px' : '6px 14px',
        transform: `rotate(-3.2deg) scale(${scale})`,
        opacity,
        flexShrink: 0,
      }}
    >
      {text}
    </div>
  );
};

const AnimatedBrushCircle: React.FC<{ color?: string; delaySec?: number }> = ({
  color = PRAMAN_SURFACE.vermilion,
  delaySec = 0.45,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f0 = Math.round(delaySec * fps);
  const f1 = f0 + Math.max(10, Math.round(0.65 * fps));
  const prog = interpolate(frame, [f0, f1], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const circ = 620;
  return (
    <svg
      style={{ position: 'absolute', inset: -8, width: 'calc(100% + 16px)', height: 'calc(100% + 16px)', pointerEvents: 'none', zIndex: 14 }}
      viewBox="0 0 220 90"
      preserveAspectRatio="none"
    >
      <path
        d="M 16 44 C 14 14, 70 6, 118 8 C 178 10, 212 22, 208 46 C 204 72, 162 84, 108 82 C 52 80, 14 66, 20 38"
        fill="none"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - prog)}
        opacity={frame < f0 ? 0 : 0.92}
      />
    </svg>
  );
};

const PinTetherTag: React.FC<{ text: string; color: string; isCarbon?: boolean }> = ({
  text,
  color,
  isCarbon = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fStart = Math.round(0.12 * fps);
  const fEnd = Math.round(0.72 * fps);
  const chars = Math.max(
    1,
    Math.min(text.length, Math.floor(interpolate(frame, [fStart, fEnd], [1, text.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })))
  );
  const typed = text.slice(0, chars);
  const blinkPeriod = Math.max(4, Math.round(0.18 * fps));
  const pulse = Math.floor(frame / blinkPeriod) % 2 === 0 ? '_' : '';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          backgroundColor: PRAMAN_SURFACE.vermilion,
          border: `2px solid ${isCarbon ? PRAMAN_SURFACE.carbonInk : PRAMAN_SURFACE.ink}`,
          display: 'inline-block',
        }}
      />
      <span style={{ width: 22, height: 1.5, backgroundColor: color, display: 'inline-block' }} />
      <span
        style={{
          fontFamily: PRAMAN_FONTS.mono,
          fontSize: 14,
          fontWeight: 700,
          letterSpacing: '0.08em',
          padding: '4px 10px',
          backgroundColor: isCarbon ? PRAMAN_SURFACE.carbonElevated : PRAMAN_SURFACE.sheet,
          color: isCarbon ? PRAMAN_SURFACE.carbonInk : PRAMAN_SURFACE.ink,
          border: `1.5px solid ${isCarbon ? 'rgba(242,239,233,0.35)' : PRAMAN_SURFACE.ink}`,
        }}
      >
        {typed}{chars < text.length ? pulse : ''}
      </span>
    </div>
  );
};

const TerminalProgressStrip: React.FC<{ label: string; delaySec?: number; isCarbon?: boolean }> = ({
  label,
  delaySec = 0.35,
  isCarbon = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f0 = Math.round(delaySec * fps);
  const fEnd = f0 + Math.round(1.1 * fps);
  const prog = interpolate(frame, [f0, fEnd], [0, 100], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const typedCount = Math.floor(
    interpolate(frame, [Math.max(0, f0 - Math.round(0.18 * fps)), f0 + Math.round(0.6 * fps)], [1, label.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const segments = 12;
  const filledSegs = Math.round((prog / 100) * segments);

  return (
    <div
      style={{
        backgroundColor: isCarbon ? '#0E1013' : PRAMAN_SURFACE.ink,
        color: '#F2EFE9',
        border: `1.5px solid ${PRAMAN_SURFACE.vermilionBright}`,
        padding: '10px 14px',
        fontFamily: PRAMAN_FONTS.mono,
        boxShadow: '5px 5px 0 rgba(200,50,26,0.35)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
        <span>&gt; {label.slice(0, typedCount)}_</span>
        <span style={{ color: PRAMAN_SURFACE.vermilionBright }}>{Math.round(prog)}%</span>
      </div>
      <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 8,
              backgroundColor: i < filledSegs ? PRAMAN_SURFACE.vermilionBright : 'rgba(242,239,233,0.16)',
            }}
          />
        ))}
      </div>
    </div>
  );
};

const SplitFlapOdometer: React.FC<{
  from: number;
  to: number;
  prefix?: string;
  suffix?: string;
  color: string;
  fontSize: number;
  isCarbon?: boolean;
}> = ({ from, to, prefix = '', suffix = '', color, fontSize, isCarbon = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f0 = Math.round(0.18 * fps);
  const f1 = Math.round(1.25 * fps);
  const rawVal = interpolate(frame, [f0, f1], [from, to], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const isFloat = Math.abs(to - Math.round(to)) > 0.01;
  const formatted = isFloat ? rawVal.toFixed(1) : Math.round(rawVal).toLocaleString('en-IN');
  const display = `${prefix}${formatted}${suffix}`;
  const stepUnit = Math.max(2, Math.round(fps / 15));
  const flipPhase = Math.floor(frame / stepUnit) % 2 === 0 && frame < f1 ? -1.5 : 0;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        padding: '8px 14px',
        backgroundColor: isCarbon ? '#0B0C0E' : '#181512',
        border: `2px solid ${PRAMAN_SURFACE.ink}`,
        boxShadow: isCarbon ? PRAMAN_SURFACE.lithoShadowDark : PRAMAN_SURFACE.lithoShadow,
        transform: `translateY(${flipPhase}px)`,
      }}
    >
      {display.split('').map((ch, idx) => {
        const isAffix = idx < prefix.length || idx >= display.length - suffix.length;
        return (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              minWidth: ch === ' ' || ch === ',' || ch === '.' ? '0.28em' : '0.62em',
              textAlign: 'center',
              fontFamily: PRAMAN_FONTS.numeral,
              fontSize,
              lineHeight: 0.96,
              color: isAffix ? PRAMAN_SURFACE.vermilionBright : color,
              backgroundColor: ch === ' ' ? 'transparent' : 'rgba(255,255,255,0.06)',
              borderBottom: ch === ' ' ? 'none' : '1.5px solid rgba(255,255,255,0.16)',
              padding: '2px 3px',
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

const SpeedometerGauge: React.FC<{
  value: number;
  max?: number;
  label?: string;
  signalInk: string;
}> = ({ value, max = 100, label = 'MARGIN RISK INDEX', signalInk }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const prog = spring({ frame: Math.max(0, frame - Math.round(0.2 * fps)), fps, config: PRAMAN_SPRINGS.origami });
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const deg = interpolate(prog * ratio, [0, 1], [-125, 125]);
  const danger = ratio >= 0.65;

  return (
    <SpecimenSheet style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 13, fontWeight: 700, color: PRAMAN_SURFACE.inkMuted }}>
        {label}
      </div>
      <svg width={220} height={135} viewBox="0 0 220 135">
        <path d="M 30 115 A 80 80 0 0 1 190 115" fill="none" stroke={PRAMAN_SURFACE.recessed} strokeWidth={16} strokeLinecap="round" />
        <path d="M 30 115 A 80 80 0 0 1 110 35" fill="none" stroke={signalInk} strokeWidth={16} strokeLinecap="round" />
        <path d="M 110 35 A 80 80 0 0 1 190 115" fill="none" stroke={PRAMAN_SURFACE.vermilion} strokeWidth={16} strokeLinecap="round" />
        <g transform={`translate(110, 115) rotate(${deg * 0.72})`}>
          <polygon points="-4,0 4,0 0,-68" fill={PRAMAN_SURFACE.ink} />
          <circle cx={0} cy={0} r={8} fill={danger ? PRAMAN_SURFACE.vermilion : signalInk} stroke={PRAMAN_SURFACE.ink} strokeWidth={2} />
        </g>
      </svg>
      <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: 42, lineHeight: 0.95, color: danger ? PRAMAN_SURFACE.vermilion : signalInk }}>
        {Math.round(value * prog)}{max === 100 ? '%' : `/${max}`}
      </div>
    </SpecimenSheet>
  );
};

const ThermalReceiptPrinter: React.FC<{
  rows: Array<{ label: string; value: string; alert?: boolean }>;
  stampText?: string;
  signalInk: string;
}> = ({ rows, stampText, signalInk }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slide = spring({ frame: Math.max(0, frame - Math.round(0.18 * fps)), fps, config: PRAMAN_SPRINGS.caliper });
  const offsetY = interpolate(slide, [0, 1], [-120, 0]);

  return (
    <div style={{ position: 'relative', overflow: 'hidden', paddingTop: 14 }}>
      <div
        style={{
          height: 16,
          backgroundColor: PRAMAN_SURFACE.ink,
          borderRadius: 3,
          boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
          position: 'relative',
          zIndex: 5,
        }}
      />
      <div
        style={{
          margin: '0 10px',
          backgroundColor: '#FBF8F0',
          color: PRAMAN_SURFACE.ink,
          borderLeft: `1.5px solid ${PRAMAN_SURFACE.ink}`,
          borderRight: `1.5px solid ${PRAMAN_SURFACE.ink}`,
          borderBottom: `2px dashed ${PRAMAN_SURFACE.ink}`,
          padding: '18px 20px 22px',
          boxShadow: PRAMAN_SURFACE.lithoShadow,
          transform: `translateY(${offsetY}px)`,
        }}
      >
        <div
          style={{
            fontFamily: PRAMAN_FONTS.mono,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: PRAMAN_SURFACE.inkMuted,
            borderBottom: `1px dashed ${PRAMAN_SURFACE.rule}`,
            paddingBottom: 8,
            marginBottom: 10,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>AUDIT RECEIPT // LEDGER</span>
          <span>VERIFIED</span>
        </div>
        {rows.slice(0, 5).map((r, i) => {
          const itemSlide = spring({
            frame: Math.max(0, frame - Math.round((0.25 + i * 0.16) * fps)),
            fps,
            config: PRAMAN_SPRINGS.caliper,
          });
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                padding: '7px 0',
                borderBottom: `1px dotted ${PRAMAN_SURFACE.rule}`,
                opacity: Math.min(1, itemSlide * 1.3),
                transform: `translateX(${interpolate(itemSlide, [0, 1], [-12, 0])}px)`,
              }}
            >
              <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700 }}>{r.label}</span>
              <span
                style={{
                  fontFamily: PRAMAN_FONTS.numeral,
                  fontSize: 32,
                  color: r.alert ? PRAMAN_SURFACE.vermilion : signalInk,
                }}
              >
                {r.value}
              </span>
            </div>
          );
        })}
        {stampText && (
          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
            <LithoStamp text={stampText} delaySec={0.95} compact />
          </div>
        )}
      </div>
    </div>
  );
};

const LiquidBreakdownRig: React.FC<{
  segments: Array<{ label: string; pct: number; value?: string; color?: string }>;
  signalInk: string;
}> = ({ segments, signalInk }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const waveShift = Math.sin(frame / Math.max(4, fps * 0.18)) * 3;
  const palette = [PRAMAN_SURFACE.vermilion, signalInk, '#1D4E5F', '#D97724', '#165B33'];

  return (
    <SpecimenSheet style={{ padding: '18px 20px', display: 'grid', gridTemplateColumns: '84px 1fr', gap: 18, alignItems: 'stretch' }}>
      {/* Bottle/Vessel Silhouette Stack with animated meniscus */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: 32, height: 14, border: `2px solid ${PRAMAN_SURFACE.ink}`, borderBottom: 'none', backgroundColor: PRAMAN_SURFACE.vermilion }} />
        <div
          style={{
            width: 78,
            flex: 1,
            minHeight: 215,
            border: `2px solid ${PRAMAN_SURFACE.ink}`,
            borderRadius: '10px 10px 4px 4px',
            backgroundColor: PRAMAN_SURFACE.recessed,
            display: 'flex',
            flexDirection: 'column-reverse',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {segments.slice(0, 5).map((seg, i) => {
            const segFill = spring({
              frame: Math.max(0, frame - Math.round((0.18 + i * 0.16) * fps)),
              fps,
              config: PRAMAN_SPRINGS.origami,
            });
            return (
              <div
                key={i}
                style={{
                  height: `${Math.max(8, seg.pct * segFill)}%`,
                  backgroundColor: seg.color || palette[i % palette.length],
                  borderTop: '2px solid rgba(251,248,240,0.9)',
                  transform: `skewY(${i === segments.length - 1 ? waveShift * 0.35 : 0}deg)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FBF8F0',
                  fontFamily: PRAMAN_FONTS.mono,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {Math.round(seg.pct)}%
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
        {segments.slice(0, 5).map((seg, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${PRAMAN_SURFACE.recessed}`, paddingBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: PRAMAN_FONTS.mono, fontSize: 15, fontWeight: 700 }}>
              <span style={{ width: 10, height: 10, backgroundColor: seg.color || palette[i % palette.length], display: 'inline-block' }} />
              {seg.label}
            </span>
            <span style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: 28, color: seg.color || palette[i % palette.length] }}>
              {seg.value ?? `${seg.pct}%`}
            </span>
          </div>
        ))}
      </div>
    </SpecimenSheet>
  );
};

const NewsClippingCard: React.FC<{
  outlet: string;
  date?: string;
  excerpt: string;
  highlights?: string[];
}> = ({ outlet, date, excerpt, highlights = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entry = spring({ frame, fps, config: PRAMAN_SPRINGS.origami });
  const words = excerpt.split(/\s+/).filter(Boolean);
  const hlLower = highlights.map((h) => h.toLowerCase());

  return (
    <SpecimenSheet
      style={{
        padding: '20px 24px',
        position: 'relative',
        transform: `rotate(${interpolate(entry, [0, 1], [-3, -0.7])}deg) scale(${interpolate(entry, [0, 1], [0.94, 1])})`,
      }}
    >
      <TapeCorner style={{ top: -8, right: 24, transform: 'rotate(7deg)' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `2px solid ${PRAMAN_SURFACE.ink}`, paddingBottom: 8, marginBottom: 12 }}>
        <span style={{ fontFamily: PRAMAN_FONTS.hindiEditorial, fontSize: 20, fontWeight: 800, color: PRAMAN_SURFACE.vermilion }}>
          {outlet}
        </span>
        <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 13, fontWeight: 700, color: PRAMAN_SURFACE.inkMuted }}>
          {date ?? 'ARCHIVAL CLIPPING'}
        </span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 6px', fontSize: 21, lineHeight: 1.48, fontWeight: 600, color: PRAMAN_SURFACE.ink }}>
        {words.map((w, idx) => {
          const isHit = hlLower.some((h) => w.toLowerCase().includes(h));
          const sweep = interpolate(
            frame,
            [Math.round(0.35 * fps) + idx * 1.5, Math.round(0.65 * fps) + idx * 1.5],
            [0, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          );
          return (
            <span key={idx} style={{ position: 'relative', display: 'inline-block', zIndex: 1 }}>
              {isHit && (
                <span
                  style={{
                    position: 'absolute',
                    left: -2,
                    right: -2,
                    top: 2,
                    bottom: 2,
                    backgroundColor: PRAMAN_SURFACE.amberMark,
                    transformOrigin: 'left center',
                    transform: `scaleX(${sweep})`,
                    zIndex: -1,
                  }}
                />
              )}
              {w}
            </span>
          );
        })}
      </div>
    </SpecimenSheet>
  );
};

/* ---------- 8 Pro Reveal Transitions Wrapper (Rip, Origami, Iris, Mask, Flash, Polaroid, Curtain-Wing, Caliper) ---------- */

const RevealStage: React.FC<{
  kind: PramanRevealKind;
  children: React.ReactNode;
}> = ({ kind, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: PRAMAN_SPRINGS.origami });

  let clipPath: string | undefined;
  let extraStyle: React.CSSProperties = {};
  if (kind === 'rip') {
    const spread = interpolate(p, [0, 1], [4, 56], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const l = Math.max(0, 50 - spread);
    const r = Math.min(100, 50 + spread);
    const t = Math.max(0, 50 - spread);
    const b = Math.min(100, 50 + spread);
    clipPath = `polygon(${l}% ${t}%, ${l + 18}% ${Math.max(0, t - 3)}%, 50% ${t}%, ${r - 16}% ${Math.max(0, t - 2)}%, ${r}% ${t}%, ${Math.min(100, r + 2)}% 50%, ${r}% ${b}%, 52% ${Math.min(100, b + 2)}%, ${l}% ${b}%, ${Math.max(0, l - 2)}% 48%)`;
  } else if (kind === 'origami') {
    const diag = interpolate(p, [0, 1], [0, 200], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    clipPath = `polygon(0 0, ${Math.min(100, diag)}% 0, ${Math.max(0, diag - 100)}% 100%, 0 ${Math.min(100, diag)}%)`;
  } else if (kind === 'iris') {
    const rad = interpolate(p, [0, 1], [6, 85], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    clipPath = `circle(${rad}% at 50% 50%)`;
  } else if (kind === 'mask-swipe') {
    const topInset = interpolate(p, [0, 1], [100, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    clipPath = `inset(${topInset}% 0 0 0)`;
  } else if (kind === 'curtain-wing') {
    const curtainFrames = Math.max(3, Math.round(PRAMAN_TIMING.curtainWipeSec * fps));
    const cp = interpolate(frame, [0, curtainFrames], [50, 0], {
      easing: Easing.out(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    clipPath = `inset(0 ${cp}% 0 ${cp}%)`;
  } else if (kind === 'caliper') {
    const cal = spring({ frame, fps, config: PRAMAN_SPRINGS.caliper });
    const hInset = interpolate(cal, [0, 1], [35, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    clipPath = `inset(${hInset}% 0 ${hInset}% 0)`;
  } else if (kind === 'polaroid') {
    extraStyle = {
      transform: `rotate(${interpolate(p, [0, 1], [-4.5, -1.1])}deg) scale(${interpolate(p, [0, 1], [0.92, 1])})`,
    };
  }

  const flashFrames = Math.max(2, Math.round(PRAMAN_TIMING.flashPulseSec * fps));
  const flashAlpha =
    kind === 'flash'
      ? interpolate(frame, [0, flashFrames], [0.82, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', clipPath, ...extraStyle }}>
      {children}
      {flashAlpha > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#FFFDF8',
            opacity: flashAlpha,
            pointerEvents: 'none',
            zIndex: 25,
          }}
        />
      )}
    </div>
  );
};

/* ---------- Marker Headline ---------- */

const MarkerHeadline: React.FC<{
  text: string;
  highlightToken?: string;
  color: string;
  markBg?: string;
  fontSize: number;
  serif?: boolean;
}> = ({ text, highlightToken, color, markBg = PRAMAN_SURFACE.amberMark, fontSize, serif = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rev = useWordReveal(highlightToken ?? text, 0.2);
  const sweep = interpolate(rev, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const entry = spring({ frame: Math.max(0, frame - Math.round(0.1 * fps)), fps, config: PRAMAN_SPRINGS.caliper });
  const isHindi = hasDevanagari(text);
  const words = text.split(/\s+/).filter(Boolean);
  const hlLower = (highlightToken ?? '').trim().toLowerCase();

  return (
    <div
      style={{
        fontFamily: serif ? PRAMAN_FONTS.hindiEditorial : PRAMAN_FONTS.hindiDisplay,
        fontSize,
        fontWeight: isHindi ? 800 : 700,
        lineHeight: isHindi ? 1.24 : 1.08,
        letterSpacing: isHindi ? 0 : '-0.01em',
        textTransform: isHindi ? 'none' : undefined,
        color,
        paddingTop: isHindi ? '0.12em' : 0,
        transform: `translateY(${interpolate(entry, [0, 1], [16, 0])}px)`,
        opacity: Math.min(1, entry * 1.4),
        display: 'flex',
        flexWrap: 'wrap',
        gap: `0 ${Math.round(fontSize * 0.22)}px`,
      }}
    >
      {words.map((w, idx) => {
        const clean = w.replace(/[^a-zA-Z0-9\u0900-\u097F₹%.-]/g, '').toLowerCase();
        const isHit =
          Boolean(hlLower) &&
          (clean.includes(hlLower) || hlLower.split(/\s+/).some((t) => t.length >= 2 && clean.includes(t)));
        return (
          <span key={idx} style={{ position: 'relative', display: 'inline-block', zIndex: 1 }}>
            {isHit && (
              <span
                style={{
                  position: 'absolute',
                  left: -4,
                  right: -4,
                  bottom: Math.round(fontSize * 0.1),
                  height: Math.round(fontSize * 0.34),
                  backgroundColor: markBg,
                  transformOrigin: 'left center',
                  transform: `scaleX(${sweep}) rotate(-0.6deg)`,
                  zIndex: -1,
                }}
              />
            )}
            {w}
          </span>
        );
      })}
    </div>
  );
};

const SpecimenSheet: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  isCarbon?: boolean;
}> = ({ children, style, isCarbon = false }) => (
  <div
    style={{
      backgroundColor: PRAMAN_SURFACE.sheet,
      color: PRAMAN_SURFACE.ink,
      border: `1.5px solid ${PRAMAN_SURFACE.ink}`,
      boxShadow: isCarbon ? PRAMAN_SURFACE.lithoShadowDark : PRAMAN_SURFACE.lithoShadow,
      borderRadius: 2,
      ...style,
    }}
  >
    {children}
  </div>
);

/* ---------- Upgraded Continuous 3D Map Flight (GeoLayers + Natural Earth 110m + Scoped IDs) ---------- */

const EXTRA_CITY_ALIASES: Record<string, string> = {
  'DELHI NCR': 'DELHI',
  'NEW DELHI': 'DELHI',
  'JAIPUR TIER-2': 'JAIPUR',
  'BENGALURU TECH': 'BENGALURU',
  BANGALORE: 'BENGALURU',
  BOMBAY: 'MUMBAI',
  CALCUTTA: 'KOLKATA',
  MADRAS: 'CHENNAI',
};

const GeoAtlasGraphic: React.FC<{
  originInput: unknown;
  destInputs: unknown[];
  signalInk: string;
}> = ({ originInput, destInputs, signalInk }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const hatchPatternId = useId().replace(/:/g, '_');
  const arcDraw = interpolate(frame, [Math.round(0.2 * fps), Math.round(1.35 * fps)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dashPhase = -(frame * (42 / Math.max(1, fps)));
  const pulsePeriod = Math.max(12, Math.round(1.1 * fps));
  const pulseRadius = 6 + ((frame % pulsePeriod) / pulsePeriod) * 14;
  const pulseOpacity = 1 - (frame % pulsePeriod) / pulsePeriod;

  const lookupCity = (rawLabel: string, fallback: [number, number]): [number, number] => {
    const up = rawLabel.trim().toUpperCase();
    const aliased = EXTRA_CITY_ALIASES[up] ?? up;
    if (CITY_COORDS[aliased]) return CITY_COORDS[aliased];
    const firstWord = aliased.split(/\s+/)[0];
    return CITY_COORDS[firstWord] ?? fallback;
  };

  const resolvePt = (raw: any, fallback: [number, number]): { label: string; pt: [number, number] } => {
    if (raw && typeof raw === 'object') {
      const label = String(raw.label || raw.name || 'HUB').toUpperCase();
      if (typeof raw.lon === 'number' && typeof raw.lat === 'number') {
        return { label, pt: projectLonLat(raw.lon, raw.lat) };
      }
      return { label, pt: projectLonLat(...lookupCity(label, fallback)) };
    }
    const label = String(raw || 'MUMBAI').trim().toUpperCase();
    return { label, pt: projectLonLat(...lookupCity(label, fallback)) };
  };

  const orig = resolvePt(originInput, [72.88, 19.08]);
  const dests = (destInputs.length > 0 ? destInputs : ['DELHI', 'BENGALURU']).map((d, idx) =>
    resolvePt(d, idx === 0 ? [77.21, 28.61] : [77.59, 12.97])
  );
  const allPts = [orig.pt, ...dests.map((d) => d.pt)];
  const xs = allPts.map((p) => p[0]);
  const ys = allPts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const spanX = Math.max(1, Math.max(...xs) - Math.min(...xs));
  const spanY = Math.max(1, Math.max(...ys) - Math.min(...ys));
  const baseSpanX = Math.max(260, spanX * 2.55);
  const baseSpanY = Math.max(180, spanY * 2.55);
  const zoomFactor = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.04, 0.95], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panShift = interpolate(frame, [0, Math.max(1, durationInFrames)], [-4, 4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const vbW = Math.min(MAP_WIDTH, baseSpanX * zoomFactor);
  const vbH = Math.min(MAP_HEIGHT, baseSpanY * zoomFactor);
  const vbX = Math.max(0, Math.min(MAP_WIDTH - vbW, cx - vbW / 2 + panShift));
  const vbY = Math.max(0, Math.min(MAP_HEIGHT - vbH, cy - vbH / 2));

  return (
    <SpecimenSheet style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#E5E0D5' }}>
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: `perspective(1000px) rotateX(${interpolate(frame, [0, Math.max(1, durationInFrames)], [6, 10], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}deg) scale(1.02)`,
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <defs>
            <pattern id={hatchPatternId} width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(21,70,192,0.12)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill={`url(#${hatchPatternId})`} />
          {WORLD_LAND_PATHS.map((d, i) => (
            <path key={i} d={d} fill="#DED7C8" stroke="#7A7262" strokeWidth={0.95} />
          ))}
          {dests.map((dest, idx) => {
            const [ox, oy] = orig.pt;
            const [dx, dy] = dest.pt;
            const mx = (ox + dx) / 2 - 14;
            const my = (oy + dy) / 2 - 18;
            const col = idx === 0 ? PRAMAN_SURFACE.vermilion : signalInk;
            const t = arcDraw;
            const cometX = (1 - t) * (1 - t) * ox + 2 * (1 - t) * t * mx + t * t * dx;
            const cometY = (1 - t) * (1 - t) * oy + 2 * (1 - t) * t * my + t * t * dy;
            const destVis = frame > Math.round((0.35 + idx * 0.25) * fps);
            return (
              <g key={dest.label}>
                <path
                  d={`M ${ox} ${oy} Q ${mx} ${my} ${dx} ${dy}`}
                  fill="none"
                  stroke={col}
                  strokeWidth={2.4}
                  strokeDasharray={600}
                  strokeDashoffset={600 * (1 - arcDraw)}
                />
                <path
                  d={`M ${ox} ${oy} Q ${mx} ${my} ${dx} ${dy}`}
                  fill="none"
                  stroke="#FBF8F0"
                  strokeWidth={1.1}
                  strokeDasharray="4 6"
                  strokeDashoffset={dashPhase}
                  opacity={arcDraw}
                />
                {arcDraw > 0.05 && arcDraw < 0.99 && (
                  <circle cx={cometX} cy={cometY} r={3.5} fill="#FBF8F0" stroke={col} strokeWidth={1.5} />
                )}
                <circle cx={dx} cy={dy} r={4.2} fill={col} opacity={destVis ? 1 : 0.25} />
                {destVis && (
                  <g>
                    <rect
                      x={dx + 6}
                      y={dy - 9}
                      width={Math.max(36, dest.label.length * 6.4)}
                      height={14}
                      fill="#FBF8F0"
                      stroke={col}
                      strokeWidth={0.9}
                    />
                    <text
                      x={dx + 9}
                      y={dy + 1}
                      fontFamily={PRAMAN_FONTS.mono}
                      fontSize={8.5}
                      fontWeight={700}
                      fill={PRAMAN_SURFACE.ink}
                    >
                      {dest.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          <circle
            cx={orig.pt[0]}
            cy={orig.pt[1]}
            r={pulseRadius}
            fill="none"
            stroke={PRAMAN_SURFACE.vermilion}
            strokeWidth={1.1}
            opacity={pulseOpacity}
          />
          <circle cx={orig.pt[0]} cy={orig.pt[1]} r={8.5} fill="none" stroke={PRAMAN_SURFACE.vermilion} strokeWidth={1.2} />
          <circle cx={orig.pt[0]} cy={orig.pt[1]} r={4} fill={PRAMAN_SURFACE.vermilion} />
          <text
            x={orig.pt[0] + 10}
            y={orig.pt[1] - 6}
            fontFamily={PRAMAN_FONTS.mono}
            fontSize={9.5}
            fontWeight={700}
            fill={PRAMAN_SURFACE.vermilion}
          >
            {orig.label}
          </text>
        </svg>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 12,
          top: 12,
          backgroundColor: PRAMAN_SURFACE.ink,
          color: PRAMAN_SURFACE.sheet,
          fontFamily: PRAMAN_FONTS.mono,
          fontSize: 12,
          fontWeight: 700,
          padding: '4px 10px',
          letterSpacing: '0.07em',
        }}
      >
        NATURAL EARTH 110M • 3D FLIGHT ATLAS
      </div>
    </SpecimenSheet>
  );
};

/* ---------- Main HeroPramanRekha Orchestrator (14 Complete Plates + Trained Mechanics) ---------- */

export interface HeroPramanRekhaProps {
  beat: Beat;
  beatIndex?: number;
  totalBeats?: number;
}

export const HeroPramanRekha: React.FC<HeroPramanRekhaProps> = ({
  beat,
  beatIndex = 0,
  totalBeats = 1,
}) => {
  const frame = useCurrentFrame();
  const { height, fps, durationInFrames } = useVideoConfig();
  const { isVertical, padX, bottomSafe, sourceBottomPx } = useViewportMetrics();
  const channel = useChannelId();
  const niche = getPramanNicheTokens(channel);
  const beatPulse = useBeatGridPulse();

  const plate = resolvePramanPlate(beat);
  const dp = beat.dataPraman ?? {};
  const sd = beat.sceneData ?? {};
  const assets = beat.resolvedAssets;
  const revealKind = resolveRevealKind(beat, beatIndex, plate);
  const isCarbon = isPramanCarbonBeat(beat);
  const isCrisisIsolation =
    beat.reactionMood === 'shock' ||
    beat.reactionMood === 'warning' ||
    plate === 'redflag-strip' ||
    plate === 'counter-flip';

  const guillotineProg =
    isCarbon && plate === 'counter-flip'
      ? spring({ frame, fps, config: PRAMAN_SPRINGS.guillotine })
      : 1;

  const bgGround = isCarbon ? PRAMAN_SURFACE.carbon : niche.paperGround;
  const fgInk = isCarbon ? PRAMAN_SURFACE.carbonInk : PRAMAN_SURFACE.ink;
  const mutedInk = isCarbon ? PRAMAN_SURFACE.carbonMuted : PRAMAN_SURFACE.inkMuted;
  const signalInk = isCarbon ? niche.signalCarbon : niche.signalDay;
  const accentAlert = isCarbon ? PRAMAN_SURFACE.vermilionBright : PRAMAN_SURFACE.vermilion;

  const fileTag = dp.fileNumber ?? `FILE ${String(beatIndex + 1).padStart(3, '0')} // ${niche.nicheTag}`;
  const exhibitTag = dp.exhibitTag ?? sd.caseId ?? `BEAT ${String(beatIndex + 1).padStart(2, '0')}/${String(totalBeats).padStart(2, '0')}`;
  const progressPct =
    typeof dp.progressRatio === 'number'
      ? Math.round(dp.progressRatio * 100)
      : Math.round(((beatIndex + interpolate(frame, [0, Math.max(1, durationInFrames)], [0.05, 1], { extrapolateRight: 'clamp' })) / Math.max(1, totalBeats)) * 100);

  // FPS-normalized staggered micro-beat motion (anti-static <= 2.0s threshold)
  const photoScale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.07], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cutoutRise = spring({ frame: Math.max(0, frame - Math.round(0.12 * fps)), fps, config: PRAMAN_SPRINGS.caliper });
  const maxStaticFrames = Math.round(PRAMAN_TIMING.maxStaticHoldSec * fps);
  const punchScale =
    durationInFrames > maxStaticFrames
      ? interpolate(frame, [maxStaticFrames, maxStaticFrames + Math.round(0.45 * fps)], [1.0, 1.035], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1.0;
  const cropTickPx = Math.round(beatPulse * 3);

  const primaryStat =
    dp.statValue ??
    (dp.odometerTo !== undefined
      ? `${dp.odometerPrefix ?? ''}${dp.odometerTo}${dp.odometerSuffix ?? ''}`
      : undefined) ??
    (beat.data25d?.statTarget !== undefined
      ? `${beat.data25d.statPrefix ?? ''}${beat.data25d.statTarget}${beat.data25d.statSuffix ?? ''}`
      : undefined) ??
    beat.displayText;

  const stageTopPad = isVertical ? 118 : 42;
  const stageBottomPad = Math.max(bottomSafe, isVertical ? 286 : 182);
  const hlToken = dp.highlightPhrase ?? beat.data25d?.highlightText ?? beat.displayText?.split(/\s+/)[0];

  const rows =
    dp.receiptRows ??
    dp.rows ??
    (Array.isArray(sd.facts)
      ? sd.facts.map((f: any) => ({ label: String(f.label ?? 'RECORD'), value: String(f.value ?? '—'), alert: Boolean(f.highlight) }))
      : undefined) ??
    (Array.isArray(sd.steps)
      ? sd.steps.map((s: any) => ({ label: String(s.label ?? 'STEP'), value: String(s.value ?? s.amount ?? '—'), alert: s.kind === 'loss' }))
      : undefined) ??
    (Array.isArray(sd.specs)
      ? sd.specs.map((sp: any) => ({ label: String(sp.label ?? sp.name ?? 'SPEC'), value: String(sp.value ?? 'VERIFIED'), alert: Boolean(sp.alert) }))
      : undefined) ??
    (Array.isArray(sd.events)
      ? sd.events.map((ev: any) => ({ label: String(ev.year ?? ev.date ?? 'DATE'), value: String(ev.label ?? ev.title ?? 'EVENT'), alert: Boolean(ev.alert) }))
      : undefined);

  const hasPhoto = Boolean(assets?.photo);
  const hasCutout = beat.allowCutout !== false && Boolean(assets?.cutout);
  const photoFilter = isCrisisIsolation
    ? 'grayscale(1) contrast(1.22)'
    : 'contrast(1.06) saturate(0.96)';

  const strikeDraw = interpolate(frame, [Math.round(0.45 * fps), Math.round(1.05 * fps)], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const renderBreakoutCutout = (compact = false) =>
    hasCutout && assets?.cutout ? (
      <div
        style={{
          position: 'absolute',
          right: isVertical ? 12 : 20,
          bottom: 0,
          height: compact ? '96%' : '115%',
          zIndex: dp.behindHeadline ? 14 : 9,
          display: 'flex',
          alignItems: 'flex-end',
          transform: `translateY(${interpolate(cutoutRise, [0, 1], [34, 0])}px)`,
          filter: `drop-shadow(8px 0 0 ${accentAlert}) drop-shadow(0 14px 22px rgba(20,17,14,0.34))`,
          pointerEvents: 'none',
        }}
      >
        <Img src={staticFile(assets.cutout)} style={{ height: '100%', width: 'auto', objectFit: 'contain' }} />
      </div>
    ) : null;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgGround,
        backgroundImage: substrateBackgroundImage(niche, isCarbon),
        backgroundSize:
          niche.substrate === 'mm-grid' || niche.substrate === 'graph' || niche.substrate === 'graticule'
            ? 'auto, auto, 36px 36px, 36px 36px'
            : isCarbon
              ? '100% 4px, 6px 6px'
              : 'auto, auto, 5px 5px',
        color: fgInk,
        fontFamily: PRAMAN_FONTS.hindiDisplay,
        overflow: 'hidden',
      }}
    >
      <PunchHoleRail isCarbon={isCarbon} isVertical={isVertical} />
      {!isCarbon && dp.showSunSweep !== false && <SunlightShadowSweep />}

      {isCarbon && plate === 'counter-flip' && guillotineProg < 0.999 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: niche.paperGround,
            transform: `translateY(${interpolate(guillotineProg, [0, 1], [0, -height])}px)`,
            borderBottom: `6px solid ${PRAMAN_SURFACE.vermilionBright}`,
            zIndex: 1,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Outer Plate Frame & Crop Marks */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          border: `2px solid ${isCarbon ? 'rgba(242,239,233,0.18)' : PRAMAN_SURFACE.ink}`,
          pointerEvents: 'none',
          zIndex: 30,
        }}
      >
        {[
          { top: (isVertical ? 84 : 26) - cropTickPx, left: (isVertical ? 24 : 36) - cropTickPx, bw: '2px 0 0 2px' },
          { top: (isVertical ? 84 : 26) - cropTickPx, right: (isVertical ? 24 : 36) - cropTickPx, bw: '2px 2px 0 0' },
          { bottom: (isVertical ? 228 : 34) - cropTickPx, left: (isVertical ? 24 : 36) - cropTickPx, bw: '0 0 2px 2px' },
          { bottom: (isVertical ? 228 : 34) - cropTickPx, right: (isVertical ? 24 : 36) - cropTickPx, bw: '0 2px 2px 0' },
        ].map((c, idx) => (
          <span
            key={idx}
            style={{
              position: 'absolute',
              width: 24,
              height: 24,
              borderStyle: 'solid',
              borderColor: isCarbon ? 'rgba(242,239,233,0.42)' : 'rgba(20,17,14,0.45)',
              borderWidth: c.bw,
              top: c.top,
              left: c.left,
              right: c.right,
              bottom: c.bottom,
            }}
          />
        ))}
      </div>

      {/* Main Content Stage */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          width: '100%',
          height: '100%',
          padding: `${stageTopPad}px ${padX + 12}px ${stageBottomPad}px`,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isVertical ? 16 : 20,
          transform: `scale(${punchScale})`,
        }}
      >
        {/* Top Persistent Masthead Rail */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: `2px solid ${fgInk}`,
            borderBottom: `1.5px solid ${fgInk}`,
            padding: '10px 0',
            position: 'relative',
            fontFamily: PRAMAN_FONTS.mono,
            fontSize: isVertical ? 18 : 17,
            fontWeight: 700,
            letterSpacing: '0.08em',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 12, height: 12, backgroundColor: accentAlert, display: 'inline-block' }} />
            <span>{fileTag}</span>
          </span>
          <span style={{ color: mutedInk }}>{exhibitTag}</span>
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: -2,
              height: 3.5,
              width: `${Math.min(100, Math.max(8, progressPct))}%`,
              backgroundColor: accentAlert,
            }}
          />
        </div>

        {/* PLATE SWITCHER (All 14 Plates Covered Explicitly) */}
        {plate === 'fullbleed-photo' && assets?.photo ? (
          <div style={{ flex: 1, position: 'relative', border: `2px solid ${fgInk}`, overflow: 'visible' }}>
            <RevealStage kind={revealKind}>
              <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}>
                <Img
                  src={staticFile(assets.photo)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${photoScale})`, filter: photoFilter }}
                />
                {isCrisisIsolation && (
                  <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(200,50,26,0.22)', pointerEvents: 'none' }} />
                )}
              </div>
            </RevealStage>
            {renderBreakoutCutout()}
            <SpecimenSheet
              isCarbon={isCarbon}
              style={{
                position: 'absolute',
                left: isVertical ? 24 : 42,
                right: isVertical ? 24 : undefined,
                bottom: 24,
                maxWidth: isVertical ? undefined : 780,
                padding: '20px 24px',
                transform: 'rotate(-0.8deg)',
                zIndex: 12,
              }}
            >
              <TapeCorner style={{ top: -8, right: 20, transform: 'rotate(8deg)' }} />
              <MarkerHeadline text={beat.dataQuote?.quote ?? beat.hero} highlightToken={hlToken} color={PRAMAN_SURFACE.ink} fontSize={isVertical ? 38 : 44} serif />
              {beat.dataQuote?.attribution && (
                <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: PRAMAN_SURFACE.vermilion, marginTop: 10 }}>
                  — {beat.dataQuote.attribution}
                </div>
              )}
            </SpecimenSheet>
          </div>
        ) : plate === 'geo-atlas' ? (
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : '0.86fr 1.14fr',
              gap: isVertical ? 18 : 28,
              alignItems: 'stretch',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: signalInk, letterSpacing: '0.08em' }}>
                  {dp.kicker ?? 'CORRIDOR INTELLIGENCE'}
                </div>
                <div style={{ marginTop: 8 }}>
                  <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 54 : 62} />
                </div>
                {dp.odometerTo !== undefined ? (
                  <div style={{ marginTop: 12 }}>
                    <SplitFlapOdometer
                      from={dp.odometerFrom ?? 0}
                      to={dp.odometerTo}
                      prefix={dp.odometerPrefix}
                      suffix={dp.odometerSuffix}
                      color={accentAlert}
                      fontSize={isVertical ? 68 : 78}
                      isCarbon={isCarbon}
                    />
                  </div>
                ) : primaryStat ? (
                  <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 94 : 112, lineHeight: 0.94, color: accentAlert, marginTop: 12 }}>
                    {primaryStat}
                  </div>
                ) : null}
              </div>
              {rows && rows.length > 0 && (
                <SpecimenSheet isCarbon={isCarbon} style={{ padding: '14px 18px' }}>
                  {rows.slice(0, 3).map((r, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px 0',
                        borderBottom: i < Math.min(2, rows.length - 1) ? `1px solid ${PRAMAN_SURFACE.recessed}` : undefined,
                        fontFamily: PRAMAN_FONTS.mono,
                        fontSize: 17,
                        fontWeight: 700,
                      }}
                    >
                      <span>{r.label}</span>
                      <span style={{ color: r.alert ? PRAMAN_SURFACE.vermilion : niche.signalDay }}>{r.value}</span>
                    </div>
                  ))}
                </SpecimenSheet>
              )}
            </div>
            <div style={{ minHeight: isVertical ? 420 : 0 }}>
              <RevealStage kind="origami">
                <GeoAtlasGraphic
                  originInput={sd.origin ?? 'MUMBAI'}
                  destInputs={Array.isArray(sd.destinations) ? sd.destinations : sd.destination ? [sd.destination] : ['DELHI', 'BENGALURU']}
                  signalInk={niche.signalDay}
                />
              </RevealStage>
            </div>
          </div>
        ) : plate === 'counter-flip' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 18, position: 'relative' }}>
            <div style={{ backgroundColor: PRAMAN_SURFACE.carbonElevated, border: '1px solid rgba(242,239,233,0.2)', padding: '18px 22px', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: PRAMAN_FONTS.mono, fontSize: 14, color: PRAMAN_SURFACE.carbonMuted, letterSpacing: '0.08em' }}>
                <span>PUBLIC CLAIM (ON RECORD)</span>
                {dp.tetherTag && <span>{dp.tetherTag}</span>}
              </div>
              <div style={{ fontFamily: PRAMAN_FONTS.hindiEditorial, fontSize: isVertical ? 36 : 44, color: '#B3B0A8', marginTop: 8, position: 'relative', display: 'inline-block' }}>
                {dp.strikeText ?? dp.claimText ?? sd.claimText ?? beat.displayText ?? beat.hero}
                <svg style={{ position: 'absolute', left: -6, right: -6, top: '38%', width: 'calc(100% + 12px)', height: 22, overflow: 'visible', pointerEvents: 'none' }} viewBox="0 0 200 22" preserveAspectRatio="none">
                  <path
                    d="M 0 7 Q 100 3 200 8"
                    fill="none"
                    stroke={accentAlert}
                    strokeWidth={3.5}
                    strokeDasharray={220}
                    strokeDashoffset={220 * (1 - strikeDraw)}
                  />
                  <path
                    d="M 4 16 Q 104 12 198 17"
                    fill="none"
                    stroke={accentAlert}
                    strokeWidth={2.8}
                    strokeDasharray={220}
                    strokeDashoffset={220 * (1 - Math.max(0, strikeDraw - 0.15) / 0.85)}
                  />
                </svg>
              </div>
            </div>
            <div style={{ height: 4, width: '100%', backgroundColor: accentAlert }} />
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} markBg="rgba(240,84,56,0.34)" fontSize={isVertical ? 50 : 62} />
            {dp.terminalText && <TerminalProgressStrip label={dp.terminalText} isCarbon />}
            <SpecimenSheet isCarbon style={{ padding: '20px 24px', position: 'relative' }}>
              <TapeCorner style={{ top: -8, left: 22, transform: 'rotate(-6deg)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 15, color: PRAMAN_SURFACE.inkMuted }}>
                  {dp.counterLabel ?? 'COUNTER-EVIDENCE // AUDIT'}
                </span>
                <LithoStamp text={dp.stamp ?? 'COUNTER-FACT'} compact />
              </div>
              {dp.odometerTo !== undefined ? (
                <div style={{ marginTop: 10 }}>
                  <SplitFlapOdometer
                    from={dp.odometerFrom ?? 0}
                    to={dp.odometerTo}
                    prefix={dp.odometerPrefix}
                    suffix={dp.odometerSuffix}
                    color={PRAMAN_SURFACE.vermilionBright}
                    fontSize={isVertical ? 72 : 84}
                    isCarbon
                  />
                </div>
              ) : primaryStat ? (
                <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 88 : 106, lineHeight: 0.94, color: PRAMAN_SURFACE.vermilion, marginTop: 10 }}>
                  {primaryStat}
                </div>
              ) : null}
              {(dp.counterBody || sd.summary) && (
                <div style={{ fontSize: isVertical ? 26 : 30, fontWeight: 700, lineHeight: 1.32, color: PRAMAN_SURFACE.ink, marginTop: 10 }}>
                  {dp.counterBody ?? sd.summary}
                </div>
              )}
              {renderBreakoutCutout(true)}
            </SpecimenSheet>
          </div>
        ) : plate === 'exhibit-loupe' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 50 : 60} />
              {dp.tetherTag && <PinTetherTag text={dp.tetherTag} color={accentAlert} isCarbon={isCarbon} />}
            </div>
            <div
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: isVertical ? '1fr' : '1.12fr 0.88fr',
                gap: isVertical ? 18 : 30,
                alignItems: 'center',
              }}
            >
              {dp.newsExcerpt ? (
                <NewsClippingCard
                  outlet={dp.newsOutlet ?? 'FILING RECORD'}
                  date={dp.newsDate ?? beat.sourceCitation}
                  excerpt={dp.newsExcerpt}
                  highlights={dp.newsHighlights ?? (hlToken ? [hlToken] : [])}
                />
              ) : (
                <SpecimenSheet isCarbon={isCarbon} style={{ padding: isVertical ? '22px' : '28px', position: 'relative', transform: 'rotate(-0.7deg)' }}>
                  <TapeCorner style={{ top: -8, left: 26, transform: 'rotate(-5deg)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `1.5px solid ${PRAMAN_SURFACE.ink}`, paddingBottom: 10 }}>
                    <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 14, fontWeight: 700 }}>{sd.caseId ?? 'OFFICIAL FILING RECORD'}</span>
                    <LithoStamp text={dp.stamp ?? sd.stamp ?? 'EXH-C // PG. 47'} compact />
                  </div>
                  <div style={{ marginTop: 14, fontFamily: PRAMAN_FONTS.mono, fontSize: 15, lineHeight: 1.75, color: PRAMAN_SURFACE.inkMuted, opacity: 0.72 }}>
                    {(rows ?? [{ label: 'FILING AUDIT', value: 'ON RECORD' }, { label: 'KEY FIGURE', value: primaryStat ?? 'VERIFIED' }])
                      .slice(0, 4)
                      .map((r, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>{String(i + 1).padStart(2, '0')}. {r.label}</span>
                          <span>{r.value}</span>
                        </div>
                      ))}
                  </div>
                  <div
                    style={{
                      marginTop: 16,
                      border: `2.5px solid ${PRAMAN_SURFACE.ink}`,
                      backgroundColor: PRAMAN_SURFACE.sheet,
                      boxShadow: '8px 8px 0 rgba(20,17,14,0.2)',
                      padding: '16px 20px',
                      position: 'relative',
                      transform: `translateX(${interpolate(cutoutRise, [0, 1], [-18, 0])}px)`,
                    }}
                  >
                    {dp.brushCircle !== false && <AnimatedBrushCircle color={accentAlert} />}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: PRAMAN_FONTS.mono, fontSize: 13, fontWeight: 700, color: PRAMAN_SURFACE.vermilion }}>
                      <span>+ 1.85x OPTICAL LOUPE</span>
                      <span>SMOKING GUN EXTRACT</span>
                    </div>
                    <div style={{ fontSize: isVertical ? 30 : 34, fontWeight: 800, lineHeight: 1.25, color: PRAMAN_SURFACE.ink, marginTop: 6 }}>
                      {dp.loupeExtract ?? sd.summary ?? primaryStat ?? beat.displayText ?? beat.hero}
                    </div>
                    {dp.loupeDetail && (
                      <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 14, color: PRAMAN_SURFACE.ink2, marginTop: 6 }}>
                        {dp.loupeDetail}
                      </div>
                    )}
                  </div>
                </SpecimenSheet>
              )}

              {dp.receiptRows && dp.receiptRows.length > 0 ? (
                <ThermalReceiptPrinter rows={dp.receiptRows} stampText={dp.verdictNote ?? dp.stamp} signalInk={niche.signalDay} />
              ) : dp.gaugeValue !== undefined ? (
                <SpeedometerGauge value={dp.gaugeValue} max={dp.gaugeMax} label={dp.gaugeLabel} signalInk={niche.signalDay} />
              ) : rows && rows.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {rows.slice(0, 4).map((r, i) => (
                    <SpecimenSheet
                      key={i}
                      isCarbon={isCarbon}
                      style={{
                        padding: '14px 18px',
                        borderLeft: `6px solid ${r.alert ? PRAMAN_SURFACE.vermilion : niche.signalDay}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: isVertical ? 22 : 24, fontWeight: 700 }}>{r.label}</span>
                      <span style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 38 : 42, color: r.alert ? PRAMAN_SURFACE.vermilion : niche.signalDay }}>
                        {r.value}
                      </span>
                    </SpecimenSheet>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : plate === 'dual-ledger' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 54 : 62} />
            <div
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: isVertical ? '1fr' : '1fr 1fr',
                gap: isVertical ? 16 : 28,
                alignItems: 'stretch',
              }}
            >
              <SpecimenSheet
                isCarbon={isCarbon}
                style={{
                  padding: isVertical ? '22px 24px' : '28px',
                  borderTop: `6px solid ${niche.signalDay}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 15, fontWeight: 700, color: niche.signalDay }}>
                  SIDE A // {String(sd.leftName ?? 'SIDE A').toUpperCase()}
                </div>
                <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 74 : 88, lineHeight: 0.94, color: PRAMAN_SURFACE.ink, marginTop: 10 }}>
                  {sd.leftStat ?? 'LEADING'}
                </div>
              </SpecimenSheet>
              <SpecimenSheet
                isCarbon={isCarbon}
                style={{
                  padding: isVertical ? '22px 24px' : '28px',
                  borderTop: `6px solid ${PRAMAN_SURFACE.vermilion}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 15, fontWeight: 700, color: PRAMAN_SURFACE.vermilion }}>
                  SIDE B // {String(sd.rightName ?? 'SIDE B').toUpperCase()}
                </div>
                <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 74 : 88, lineHeight: 0.94, color: PRAMAN_SURFACE.vermilion, marginTop: 10 }}>
                  {sd.rightStat ?? 'CHALLENGER'}
                </div>
              </SpecimenSheet>
            </div>
            {(assets?.photo || hasCutout) && (
              <div style={{ height: isVertical ? 320 : 220, border: `2px solid ${fgInk}`, overflow: 'visible', position: 'relative' }}>
                <RevealStage kind={revealKind}>
                  {assets?.photo && (
                    <Img src={staticFile(assets.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${photoScale})`, filter: photoFilter }} />
                  )}
                </RevealStage>
                {renderBreakoutCutout(true)}
              </div>
            )}
          </div>
        ) : plate === 'redflag-strip' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: accentAlert, letterSpacing: '0.09em' }}>
                {dp.kicker ?? 'RED-FLAG REPLAY // CONTACT SHEET'}
              </span>
              <LithoStamp text={dp.stamp ?? 'RED FLAG'} compact />
            </div>
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} markBg="rgba(240,84,56,0.34)" fontSize={isVertical ? 52 : 60} />
            {dp.terminalText && <TerminalProgressStrip label={dp.terminalText} isCarbon={isCarbon} />}
            <div style={{ display: 'grid', gridTemplateColumns: isVertical || !assets?.photo ? '1fr' : '1.08fr 0.92fr', gap: 18, alignItems: 'stretch' }}>
              {assets?.photo && (
                <div style={{ border: `2px solid ${accentAlert}`, backgroundColor: PRAMAN_SURFACE.carbonElevated, padding: 10, position: 'relative' }}>
                  <div style={{ height: isVertical ? 340 : 280, overflow: 'hidden', position: 'relative' }}>
                    <RevealStage kind={revealKind}>
                      <Img src={staticFile(assets.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${photoScale})`, filter: photoFilter }} />
                    </RevealStage>
                    <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(200,50,26,0.22)', pointerEvents: 'none' }} />
                  </div>
                  {renderBreakoutCutout(true)}
                  <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 14, color: accentAlert, marginTop: 8 }}>
                    FRAME 05 // {dp.verdictNote ?? beat.displayText ?? 'RECORD ANOMALY'}
                  </div>
                </div>
              )}
              {rows && rows.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
                  {rows.slice(0, 4).map((r, i) => (
                    <SpecimenSheet key={i} isCarbon style={{ padding: '16px 20px', borderLeft: `6px solid ${PRAMAN_SURFACE.vermilion}` }}>
                      <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 13, color: PRAMAN_SURFACE.inkMuted }}>{r.label}</div>
                      <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: 40, color: PRAMAN_SURFACE.vermilion, marginTop: 4 }}>{r.value}</div>
                    </SpecimenSheet>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : plate === 'timeline-ledger' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
            <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: signalInk, letterSpacing: '0.09em' }}>
              {dp.kicker ?? 'CHRONOLOGY // CASE TIMELINE'}
            </div>
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 54 : 62} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, borderLeft: `4px solid ${accentAlert}`, paddingLeft: 22, position: 'relative' }}>
              {(rows ?? [{ label: 'YEAR 01', value: beat.displayText ?? beat.hero }]).slice(0, 4).map((ev, idx) => {
                const evSlide = spring({ frame: Math.max(0, frame - Math.round((0.15 + idx * 0.16) * fps)), fps, config: PRAMAN_SPRINGS.caliper });
                return (
                  <SpecimenSheet
                    key={idx}
                    isCarbon={isCarbon}
                    style={{
                      padding: '16px 20px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      opacity: Math.min(1, evSlide * 1.4),
                      transform: `translateX(${interpolate(evSlide, [0, 1], [-18, 0])}px)`,
                    }}
                  >
                    <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 18, fontWeight: 800, color: accentAlert }}>{ev.label}</span>
                    <span style={{ fontSize: isVertical ? 26 : 24, fontWeight: 700, color: PRAMAN_SURFACE.ink }}>{ev.value}</span>
                  </SpecimenSheet>
                );
              })}
            </div>
          </div>
        ) : plate === 'mechanism-cad' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: signalInk, letterSpacing: '0.09em' }}>
                {dp.kicker ?? 'SYSTEM BLUEPRINT // 01-04'}
              </span>
              {dp.tetherTag && <PinTetherTag text={dp.tetherTag} color={signalInk} isCarbon={isCarbon} />}
            </div>
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 52 : 60} />
            <div style={{ display: 'grid', gridTemplateColumns: isVertical ? '1fr' : '1fr 1fr', gap: 14, flex: 1, alignContent: 'center' }}>
              {(rows ?? [{ label: 'STAGE 01', value: beat.displayText ?? 'SYSTEM ACTIVE' }]).slice(0, 4).map((sp, i) => (
                <SpecimenSheet key={i} isCarbon={isCarbon} style={{ padding: '18px 20px', borderTop: `4px solid ${sp.alert ? accentAlert : signalInk}` }}>
                  <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 13, fontWeight: 700, color: sp.alert ? accentAlert : signalInk }}>
                    NODE {String(i + 1).padStart(2, '0')} // {sp.label}
                  </div>
                  <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: 38, color: PRAMAN_SURFACE.ink, marginTop: 8 }}>
                    {sp.value}
                  </div>
                </SpecimenSheet>
              ))}
            </div>
          </div>
        ) : (plate === 'scorecard-dna' || plate === 'aapke-liye' || plate === 'data-chart') ? (
          <div
            style={{
              flex: 1,
              display: isVertical ? 'flex' : 'grid',
              flexDirection: isVertical ? 'column' : undefined,
              justifyContent: isVertical ? 'center' : undefined,
              gridTemplateColumns: isVertical ? undefined : '1.05fr 0.95fr',
              gap: isVertical ? 28 : 26,
              alignItems: isVertical ? 'stretch' : 'center',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: isVertical ? 20 : 16, fontWeight: 700, color: signalInk, letterSpacing: '0.08em' }}>
                  {dp.kicker ?? plate.toUpperCase()}
                </span>
                {dp.tetherTag && <PinTetherTag text={dp.tetherTag} color={accentAlert} isCarbon={isCarbon} />}
              </div>
              <div style={{ marginTop: 10 }}>
                <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 58 : 62} />
              </div>
              {dp.odometerTo !== undefined ? (
                <div style={{ marginTop: 14 }}>
                  <SplitFlapOdometer
                    from={dp.odometerFrom ?? 0}
                    to={dp.odometerTo}
                    prefix={dp.odometerPrefix}
                    suffix={dp.odometerSuffix}
                    color={accentAlert}
                    fontSize={isVertical ? 76 : 84}
                    isCarbon={isCarbon}
                  />
                </div>
              ) : primaryStat ? (
                <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 108 : 114, lineHeight: 0.94, color: accentAlert, marginTop: 14 }}>
                  {primaryStat}
                </div>
              ) : null}
            </div>
            {dp.liquidSegments && dp.liquidSegments.length > 0 ? (
              <LiquidBreakdownRig segments={dp.liquidSegments} signalInk={niche.signalDay} />
            ) : dp.receiptRows && dp.receiptRows.length > 0 ? (
              <ThermalReceiptPrinter rows={dp.receiptRows} stampText={dp.stamp} signalInk={niche.signalDay} />
            ) : dp.gaugeValue !== undefined ? (
              <SpeedometerGauge value={dp.gaugeValue} max={dp.gaugeMax} label={dp.gaugeLabel} signalInk={niche.signalDay} />
            ) : (
              <SpecimenSheet isCarbon={isCarbon} style={{ padding: isVertical ? '26px 28px' : '22px 24px' }}>
                {plate === 'scorecard-dna' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 18 : 14 }}>
                    {(dp.scores ?? sd.scores ?? [
                      { axis: 'UNIT ECONOMICS', score: 3, max: 10 },
                      { axis: 'CASH DISCIPLINE', score: 4, max: 10 },
                      { axis: 'GOVERNANCE', score: 5, max: 10 },
                    ]).slice(0, 5).map((sc: any, idx: number) => {
                      const max = sc.max || 10;
                      const pct = Math.min(100, Math.round(((sc.score || 5) / max) * 100));
                      const col = pct <= 45 ? PRAMAN_SURFACE.vermilion : niche.signalDay;
                      return (
                        <div key={idx}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: PRAMAN_FONTS.mono, fontSize: isVertical ? 20 : 16, fontWeight: 700 }}>
                            <span>{sc.axis}</span>
                            <span style={{ color: col }}>{sc.score}/{max}</span>
                          </div>
                          <div style={{ height: isVertical ? 14 : 10, backgroundColor: PRAMAN_SURFACE.recessed, marginTop: 6 }}>
                            <div style={{ width: `${Math.round(pct * cutoutRise)}%`, height: '100%', backgroundColor: col }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {plate === 'aapke-liye' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 20 : 14 }}>
                    {(dp.actions ?? sd.actions ?? [
                      { num: '01', text: beat.displayText ?? 'Check filings before headlines' },
                      { num: '02', text: 'Verify cash burn vs unit profit' },
                      { num: '03', text: 'Track audited cashflow disclosures' },
                    ]).slice(0, 4).map((a: any, idx: number) => (
                      <div
                        key={idx}
                        style={{
                          borderBottom: `1px solid ${PRAMAN_SURFACE.recessed}`,
                          paddingBottom: isVertical ? 14 : 10,
                          fontSize: isVertical ? 30 : 25,
                          fontWeight: 700,
                          lineHeight: 1.32,
                        }}
                      >
                        <span style={{ fontFamily: PRAMAN_FONTS.mono, color: idx === 1 ? PRAMAN_SURFACE.vermilion : niche.signalDay, marginRight: 12 }}>
                          {a.num ?? String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>— {a.text}</span>
                      </div>
                    ))}
                  </div>
                )}
                {plate === 'data-chart' && (
                  <div style={{ width: '100%' }}>
                    {(() => {
                      const rawPts =
                        dp.series ??
                        sd.points ??
                        (Array.isArray(sd.candles)
                          ? sd.candles.map((c: any, idx: number) => ({
                              label: String(c.label ?? c.date ?? `P${idx + 1}`),
                              value: Number(c.close ?? c.value ?? c.high ?? 50),
                            }))
                          : null);
                      const pts: Array<{ label: string; value: number }> = (rawPts && rawPts.length > 0
                        ? rawPts
                        : [
                            { label: 'Q1', value: 24 },
                            { label: 'Q2', value: 46 },
                            { label: 'Q3', value: 31 },
                            { label: 'Q4', value: 84 },
                          ]
                      ).slice(0, 6);
                      const maxV = Math.max(1, ...pts.map((p) => Math.abs(p.value)));
                      const coords = pts.map((p, i) => [
                        40 + (i / Math.max(1, pts.length - 1)) * 380,
                        190 - (Math.abs(p.value) / maxV) * 145,
                      ]);
                      const dStr = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
                      return (
                        <svg width="100%" height={230} viewBox="0 0 490 230">
                          <line x1={32} y1={196} x2={440} y2={196} stroke={PRAMAN_SURFACE.ink} strokeWidth={1.5} />
                          <path
                            d={dStr}
                            fill="none"
                            stroke={niche.signalDay}
                            strokeWidth={4}
                            strokeDasharray={900}
                            strokeDashoffset={900 * (1 - cutoutRise)}
                          />
                          {coords.map(([x, y], idx) => (
                            <g key={idx}>
                              <circle cx={x} cy={y} r={5} fill={idx === coords.length - 1 ? PRAMAN_SURFACE.vermilion : niche.signalDay} />
                              <text x={x} y={216} textAnchor="middle" fontFamily={PRAMAN_FONTS.mono} fontSize={12} fill={PRAMAN_SURFACE.inkMuted}>
                                {pts[idx].label}
                              </text>
                            </g>
                          ))}
                          <text
                            x={coords[coords.length - 1][0] + 10}
                            y={coords[coords.length - 1][1] + 5}
                            fontFamily={PRAMAN_FONTS.mono}
                            fontSize={14}
                            fontWeight={700}
                            fill={PRAMAN_SURFACE.vermilion}
                          >
                            {pts[pts.length - 1].value}
                          </text>
                        </svg>
                      );
                    })()}
                  </div>
                )}
              </SpecimenSheet>
            )}
          </div>
        ) : (
          /* COVER-MONOLITH / ONE-NUMBER / MONEY-TRAIL */
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: signalInk, letterSpacing: '0.09em' }}>
                  {dp.kicker ?? beat.data25d?.tag ?? 'VERIFIED RECORD'}
                </span>
                {dp.tetherTag && <PinTetherTag text={dp.tetherTag} color={accentAlert} isCarbon={isCarbon} />}
              </div>
              {dp.odometerTo !== undefined ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
                  <SplitFlapOdometer
                    from={dp.odometerFrom ?? 0}
                    to={dp.odometerTo}
                    prefix={dp.odometerPrefix}
                    suffix={dp.odometerSuffix}
                    color={isCarbon ? PRAMAN_SURFACE.carbonInk : '#FFFFFF'}
                    fontSize={isVertical ? 82 : 96}
                    isCarbon={isCarbon}
                  />
                  {beat.data25d?.statLabel && (
                    <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 19, fontWeight: 700, color: accentAlert }}>
                      {beat.data25d.statLabel}
                    </span>
                  )}
                </div>
              ) : primaryStat ? (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 4 }}>
                  <span style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 108 : 124, lineHeight: 0.92, color: fgInk }}>
                    {primaryStat}
                  </span>
                  {beat.data25d?.statLabel && (
                    <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 20, fontWeight: 700, color: accentAlert }}>
                      {beat.data25d.statLabel}
                    </span>
                  )}
                </div>
              ) : null}
              <div style={{ marginTop: 6, position: 'relative', zIndex: dp.behindHeadline ? 2 : 12 }}>
                <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 50 : 62} />
              </div>
            </div>

            {dp.terminalText && <TerminalProgressStrip label={dp.terminalText} isCarbon={isCarbon} />}

            <div
              style={{
                flex: 1,
                minHeight: isVertical ? 400 : 280,
                display: isVertical ? 'flex' : 'grid',
                flexDirection: isVertical ? 'column' : undefined,
                gridTemplateColumns:
                  !isVertical && ((hasPhoto || assets?.video) && (dp.receiptRows || dp.liquidSegments || dp.gaugeValue !== undefined || (rows && rows.length > 0)))
                    ? '1.08fr 0.92fr'
                    : '1fr',
                gap: isVertical ? 18 : 26,
                alignItems: 'stretch',
                position: 'relative',
              }}
            >
              {(hasPhoto || assets?.video) ? (
                <div
                  style={{
                    flex: isVertical ? 1 : undefined,
                    minHeight: isVertical ? 460 : 290,
                    position: 'relative',
                    border: `2px solid ${fgInk}`,
                    backgroundColor: PRAMAN_SURFACE.recessed,
                    overflow: 'visible',
                  }}
                >
                  {revealKind === 'polaroid' && (
                    <>
                      <TapeCorner style={{ top: -8, left: 16, transform: 'rotate(-9deg)' }} />
                      <TapeCorner style={{ top: -8, right: 16, transform: 'rotate(7deg)' }} />
                    </>
                  )}
                  <RevealStage kind={revealKind}>
                    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
                      {assets?.video ? (
                        <OffthreadVideo src={staticFile(assets.video)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : assets?.photo ? (
                        <Img
                          src={staticFile(assets.photo)}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            transform: `scale(${photoScale})`,
                            filter: photoFilter,
                          }}
                        />
                      ) : null}
                      {isCrisisIsolation && (
                        <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(200,50,26,0.2)', pointerEvents: 'none' }} />
                      )}
                    </div>
                  </RevealStage>
                  {renderBreakoutCutout()}
                  {(dp.verdictNote || dp.stamp) && (
                    <SpecimenSheet
                      isCarbon={isCarbon}
                      style={{
                        position: 'absolute',
                        left: 16,
                        bottom: 16,
                        padding: '10px 16px',
                        maxWidth: isVertical ? 400 : 360,
                        zIndex: 11,
                      }}
                    >
                      <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 12, color: PRAMAN_SURFACE.inkMuted }}>
                        {dp.statLabel ?? beat.data25d?.statLabel ?? 'FIG 01 // EXHIBIT'}
                      </div>
                      <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: 38, lineHeight: 0.98, color: PRAMAN_SURFACE.vermilion, marginTop: 3 }}>
                        {dp.verdictNote ?? dp.stamp}
                      </div>
                    </SpecimenSheet>
                  )}
                </div>
              ) : hasCutout ? (
                <div style={{ position: 'relative', minHeight: isVertical ? 360 : 280 }}>
                  {renderBreakoutCutout()}
                </div>
              ) : null}

              {dp.receiptRows && dp.receiptRows.length > 0 ? (
                <ThermalReceiptPrinter rows={dp.receiptRows} stampText={dp.stamp} signalInk={niche.signalDay} />
              ) : dp.liquidSegments && dp.liquidSegments.length > 0 ? (
                <LiquidBreakdownRig segments={dp.liquidSegments} signalInk={niche.signalDay} />
              ) : dp.gaugeValue !== undefined ? (
                <SpeedometerGauge value={dp.gaugeValue} max={dp.gaugeMax} label={dp.gaugeLabel} signalInk={niche.signalDay} />
              ) : rows && rows.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: isVertical ? 'flex-start' : 'space-between', gap: 12 }}>
                  {rows.slice(0, 3).map((row, idx) => (
                    <SpecimenSheet
                      key={idx}
                      isCarbon={isCarbon}
                      style={{
                        padding: isVertical ? '18px 22px' : '15px 18px',
                        borderLeft: `6px solid ${row.alert ? PRAMAN_SURFACE.vermilion : niche.signalDay}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flex: isVertical ? undefined : 1,
                      }}
                    >
                      <span style={{ fontSize: isVertical ? 24 : 22, fontWeight: 700, color: PRAMAN_SURFACE.ink }}>
                        {row.label}
                      </span>
                      <span style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 44 : 40, color: row.alert ? PRAMAN_SURFACE.vermilion : niche.signalDay }}>
                        {row.value}
                      </span>
                    </SpecimenSheet>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Source Citation Sliver (strictly above subtitle zone) */}
      {beat.sourceCitation && (
        <div
          style={{
            position: 'absolute',
            left: padX + 12,
            bottom: sourceBottomPx + (isVertical ? 14 : 6),
            zIndex: 18,
            fontFamily: PRAMAN_FONTS.mono,
            fontSize: 15,
            fontWeight: 700,
            color: mutedInk,
            letterSpacing: '0.06em',
          }}
        >
          SOURCE: {beat.sourceCitation}
        </div>
      )}
    </AbsoluteFill>
  );
};
