import React from 'react';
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
  getPramanNicheTokens,
  type PramanNicheToken,
} from '../theme/pramanTokens';
import type { Beat, PramanPlateKind } from '../types';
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
  if (sd.leftName && sd.rightName) return 'dual-ledger';
  if (Array.isArray(sd.events) && sd.events.length > 0) return 'timeline-ledger';
  if (Array.isArray(sd.candles) || Array.isArray(sd.points) || beat.dataPraman?.series) return 'data-chart';
  if (Array.isArray(sd.facts) || sd.stamp || sd.caseId || beat.dataPraman?.loupeExtract) return 'exhibit-loupe';
  if (Array.isArray(sd.specs) && sd.specs.length > 0) return 'mechanism-cad';
  if (Array.isArray(sd.scores) || Array.isArray(beat.dataPraman?.scores)) return 'scorecard-dna';
  if (Array.isArray(sd.actions) || Array.isArray(beat.dataPraman?.actions)) return 'aapke-liye';
  if (sd.claimText || beat.dataPraman?.claimText) return 'counter-flip';
  if (Array.isArray(sd.frames)) return 'redflag-strip';
  if (beat.data25d?.statTarget !== undefined && !beat.resolvedAssets?.photo) return 'one-number';
  if (beat.resolvedAssets?.photo && beat.dataQuote?.quote) return 'fullbleed-photo';
  return 'cover-monolith';
}

function substrateBackgroundImage(niche: PramanNicheToken, isCarbon: boolean): string {
  if (isCarbon) {
    return 'radial-gradient(rgba(242,239,233,0.045) 0.8px, transparent 0.9px)';
  }
  const fibre = 'repeating-linear-gradient(96deg, rgba(20,17,14,0.015) 0 1px, transparent 1px 3px)';
  if (niche.substrate === 'mm-grid') {
    return `${fibre}, linear-gradient(to right, rgba(11,107,88,0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,107,88,0.065) 1px, transparent 1px)`;
  }
  if (niche.substrate === 'graph') {
    return `${fibre}, linear-gradient(to right, rgba(22,91,51,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(22,91,51,0.055) 1px, transparent 1px)`;
  }
  if (niche.substrate === 'ledger') {
    return `${fibre}, repeating-linear-gradient(to bottom, transparent 0 43px, rgba(20,17,14,0.045) 44px)`;
  }
  if (niche.substrate === 'graticule') {
    return `${fibre}, linear-gradient(to right, rgba(21,70,192,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(21,70,192,0.05) 1px, transparent 1px)`;
  }
  return `${fibre}, radial-gradient(rgba(20,17,14,0.04) 0.75px, transparent 0.8px)`;
}

const LithoStamp: React.FC<{ text: string; delayFrames?: number; compact?: boolean }> = ({
  text,
  delayFrames = 18,
  compact = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: PRAMAN_SPRINGS.stamp,
  });
  const scale = interpolate(s, [0, 1], [1.45, 1]);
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
        backgroundColor: 'rgba(251, 248, 240, 0.94)',
        padding: compact ? '4px 10px' : '6px 14px',
        transform: `rotate(-3deg) scale(${scale})`,
        opacity,
        flexShrink: 0,
      }}
    >
      {text}
    </div>
  );
};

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
  const rev = useWordReveal(highlightToken ?? text, 0.25);
  const sweep = interpolate(rev, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const entry = spring({ frame, fps, config: PRAMAN_SPRINGS.caliper });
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

const GeoAtlasGraphic: React.FC<{
  originInput: unknown;
  destInputs: unknown[];
  signalInk: string;
}> = ({ originInput, destInputs, signalInk }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const arcDraw = interpolate(frame, [8, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const resolvePt = (raw: any, fallback: [number, number]): { label: string; pt: [number, number] } => {
    if (raw && typeof raw === 'object') {
      const label = String(raw.label || raw.name || 'HUB').toUpperCase();
      if (typeof raw.lon === 'number' && typeof raw.lat === 'number') {
        return { label, pt: projectLonLat(raw.lon, raw.lat) };
      }
      const ll = CITY_COORDS[label] ?? CITY_COORDS[label.replace(/\s+/g, '_')] ?? fallback;
      return { label, pt: projectLonLat(ll[0], ll[1]) };
    }
    const label = String(raw || 'MUMBAI').trim().toUpperCase();
    const ll = CITY_COORDS[label] ?? CITY_COORDS[label.replace(/\s+/g, '_')] ?? fallback;
    return { label, pt: projectLonLat(ll[0], ll[1]) };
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
  const baseSpanX = Math.max(220, (Math.max(...xs) - Math.min(...xs)) * 2.1);
  const baseSpanY = Math.max(160, (Math.max(...ys) - Math.min(...ys)) * 2.3);
  const zoomFactor = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 0.92], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const vbW = Math.min(MAP_WIDTH, baseSpanX * zoomFactor);
  const vbH = Math.min(MAP_HEIGHT, baseSpanY * zoomFactor);
  const vbX = Math.max(0, Math.min(MAP_WIDTH - vbW, cx - vbW / 2));
  const vbY = Math.max(0, Math.min(MAP_HEIGHT - vbH, cy - vbH / 2));

  return (
    <SpecimenSheet style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#E5E0D5' }}>
      <svg
        width="100%"
        height="100%"
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        preserveAspectRatio="xMidYMid slice"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          <pattern id="pramanOceanHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(21,70,192,0.12)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#pramanOceanHatch)" />
        {WORLD_LAND_PATHS.map((d, i) => (
          <path key={i} d={d} fill="#DED7C8" stroke="#8C8370" strokeWidth={0.95} />
        ))}
        {dests.map((dest, idx) => {
          const [ox, oy] = orig.pt;
          const [dx, dy] = dest.pt;
          const mx = (ox + dx) / 2 - 14;
          const my = (oy + dy) / 2 - 18;
          const col = idx === 0 ? PRAMAN_SURFACE.vermilion : signalInk;
          return (
            <g key={dest.label}>
              <path
                d={`M ${ox} ${oy} Q ${mx} ${my} ${dx} ${dy}`}
                fill="none"
                stroke={col}
                strokeWidth={2.2}
                strokeDasharray={600}
                strokeDashoffset={600 * (1 - arcDraw)}
              />
              <circle cx={dx} cy={dy} r={4} fill={col} />
              <text
                x={dx + 7}
                y={dy + 2}
                fontFamily={PRAMAN_FONTS.mono}
                fontSize={9}
                fontWeight={700}
                fill={PRAMAN_SURFACE.ink}
              >
                {dest.label}
              </text>
            </g>
          );
        })}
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
        NATURAL EARTH 110M • VECTOR ATLAS
      </div>
    </SpecimenSheet>
  );
};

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
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const { isVertical, padX, bottomSafe, sourceBottomPx } = useViewportMetrics();
  const channel = useChannelId();
  const niche = getPramanNicheTokens(channel);
  const beatPulse = useBeatGridPulse();

  const plate = resolvePramanPlate(beat);
  const dp = beat.dataPraman ?? {};
  const sd = beat.sceneData ?? {};
  const assets = beat.resolvedAssets;

  const isDefaultCarbonPlate = plate === 'counter-flip' || plate === 'redflag-strip';
  const isCarbon = dp.polarity ? dp.polarity === 'carbon' : isDefaultCarbonPlate;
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

  // Clean 3-tier bench parallax (zero nervous full-frame zoom wobble)
  const photoScale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.045], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cutoutRise = spring({ frame: Math.max(0, frame - 4), fps, config: PRAMAN_SPRINGS.caliper });
  const cropTickPx = Math.round(beatPulse * 3);

  const primaryStat =
    dp.statValue ??
    (beat.data25d?.statTarget !== undefined
      ? `${beat.data25d.statPrefix ?? ''}${beat.data25d.statTarget}${beat.data25d.statSuffix ?? ''}`
      : undefined) ??
    beat.displayText;

  const rightRailReserve = isVertical ? 96 : 0;
  const stageTopPad = isVertical ? 118 : 42;
  const stageBottomPad = Math.max(bottomSafe, isVertical ? 276 : 182);
  const hlToken = dp.highlightPhrase ?? beat.data25d?.highlightText ?? beat.displayText?.split(/\s+/)[0];

  const rows =
    dp.rows ??
    (Array.isArray(sd.facts)
      ? sd.facts.map((f: any) => ({ label: String(f.label ?? 'RECORD'), value: String(f.value ?? '—'), alert: Boolean(f.highlight) }))
      : undefined) ??
    (Array.isArray(sd.steps)
      ? sd.steps.map((s: any) => ({ label: String(s.label ?? 'STEP'), value: String(s.value ?? s.amount ?? '—'), alert: s.kind === 'loss' }))
      : undefined);

  const hasPhoto = Boolean(assets?.photo);
  const hasCutout = beat.allowCutout !== false && Boolean(assets?.cutout);
  const heroVisual = hasCutout ? assets?.cutout : assets?.photo;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgGround,
        backgroundImage: substrateBackgroundImage(niche, isCarbon),
        backgroundSize: niche.substrate === 'mm-grid' || niche.substrate === 'graph' || niche.substrate === 'graticule' ? 'auto, 36px 36px, 36px 36px' : isCarbon ? '6px 6px' : 'auto, 5px 5px',
        color: fgInk,
        fontFamily: PRAMAN_FONTS.hindiDisplay,
        overflow: 'hidden',
      }}
    >
      {/* Vertical Polarity Guillotine Wipe when Counter-Flip activates */}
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

      {/* Persistent Outer Plate Edge & Ticking Register Crop Marks */}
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
          padding: `${stageTopPad}px ${padX}px ${stageBottomPad}px`,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isVertical ? 18 : 22,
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
            fontSize: isVertical ? 19 : 18,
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

        {/* PLATE CONTENT SWITCHER */}
        {plate === 'fullbleed-photo' && assets?.photo ? (
          <div style={{ flex: 1, position: 'relative', border: `2px solid ${fgInk}`, overflow: 'hidden' }}>
            <Img
              src={staticFile(assets.photo)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${photoScale})`,
                filter: 'contrast(1.06) saturate(0.95)',
              }}
            />
            <SpecimenSheet
              isCarbon={isCarbon}
              style={{
                position: 'absolute',
                left: isVertical ? 24 : 42,
                right: isVertical ? 24 + rightRailReserve : undefined,
                bottom: 28,
                maxWidth: isVertical ? undefined : 780,
                padding: '22px 26px',
              }}
            >
              <MarkerHeadline text={beat.dataQuote?.quote ?? beat.hero} highlightToken={hlToken} color={PRAMAN_SURFACE.ink} fontSize={isVertical ? 40 : 46} serif />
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
                {primaryStat && (
                  <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 94 : 112, lineHeight: 0.94, color: accentAlert, marginTop: 12 }}>
                    {primaryStat}
                  </div>
                )}
              </div>
              {rows && rows.length > 0 && (
                <SpecimenSheet isCarbon={isCarbon} style={{ padding: '14px 18px', marginRight: rightRailReserve }}>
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
              <GeoAtlasGraphic
                originInput={sd.origin ?? 'MUMBAI'}
                destInputs={Array.isArray(sd.destinations) ? sd.destinations : sd.destination ? [sd.destination] : ['DELHI', 'BENGALURU']}
                signalInk={niche.signalDay}
              />
            </div>
          </div>
        ) : plate === 'counter-flip' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22, paddingRight: rightRailReserve }}>
            <div style={{ backgroundColor: PRAMAN_SURFACE.carbonElevated, border: '1px solid rgba(242,239,233,0.2)', padding: '18px 22px', position: 'relative' }}>
              <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 14, color: PRAMAN_SURFACE.carbonMuted, letterSpacing: '0.08em' }}>
                PUBLIC CLAIM (ON RECORD)
              </div>
              <div style={{ fontFamily: PRAMAN_FONTS.hindiEditorial, fontSize: isVertical ? 38 : 46, color: '#B3B0A8', marginTop: 8, position: 'relative', display: 'inline-block' }}>
                {dp.claimText ?? sd.claimText ?? beat.displayText ?? beat.hero}
                <div style={{ position: 'absolute', left: -4, right: -4, top: '52%', height: 4, backgroundColor: accentAlert, transform: 'rotate(-0.8deg)' }} />
              </div>
            </div>
            <div style={{ height: 4, width: '100%', backgroundColor: accentAlert }} />
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} markBg="rgba(240,84,56,0.34)" fontSize={isVertical ? 54 : 66} />
            <SpecimenSheet isCarbon style={{ padding: '22px 26px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 15, color: PRAMAN_SURFACE.inkMuted }}>
                  {dp.counterLabel ?? 'COUNTER-EVIDENCE // AUDIT'}
                </span>
                <LithoStamp text={dp.stamp ?? 'COUNTER-FACT'} compact />
              </div>
              {primaryStat && (
                <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 96 : 114, lineHeight: 0.94, color: PRAMAN_SURFACE.vermilion, marginTop: 10 }}>
                  {primaryStat}
                </div>
              )}
              {(dp.counterBody || sd.summary) && (
                <div style={{ fontSize: isVertical ? 26 : 30, fontWeight: 700, lineHeight: 1.32, color: PRAMAN_SURFACE.ink, marginTop: 10 }}>
                  {dp.counterBody ?? sd.summary}
                </div>
              )}
            </SpecimenSheet>
          </div>
        ) : plate === 'exhibit-loupe' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 52 : 62} />
            <div
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: isVertical ? '1fr' : '1.15fr 0.85fr',
                gap: isVertical ? 18 : 30,
                alignItems: 'center',
              }}
            >
              <SpecimenSheet isCarbon={isCarbon} style={{ padding: isVertical ? '22px' : '28px', position: 'relative', transform: 'rotate(-0.6deg)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `1.5px solid ${PRAMAN_SURFACE.ink}`, paddingBottom: 10 }}>
                  <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 14, fontWeight: 700 }}>{sd.caseId ?? 'OFFICIAL FILING RECORD'}</span>
                  <LithoStamp text={dp.stamp ?? sd.stamp ?? 'EXH-C // PG. 47'} compact />
                </div>
                <div style={{ marginTop: 16, fontFamily: PRAMAN_FONTS.mono, fontSize: 15, lineHeight: 1.75, color: PRAMAN_SURFACE.inkMuted, opacity: 0.65 }}>
                  {(rows ?? [{ label: 'FILING AUDIT', value: 'UNDER REVIEW' }, { label: 'PRIMARY RECORD', value: primaryStat ?? 'VERIFIED' }])
                    .slice(0, 4)
                    .map((r, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{String(i + 1).padStart(2, '0')}. {r.label}</span>
                        <span>{r.value}</span>
                      </div>
                    ))}
                </div>
                {/* 1.85x Optical Loupe Callout */}
                <div
                  style={{
                    marginTop: 16,
                    border: `2.5px solid ${PRAMAN_SURFACE.ink}`,
                    backgroundColor: PRAMAN_SURFACE.sheet,
                    boxShadow: '8px 8px 0 rgba(20,17,14,0.2)',
                    padding: '16px 20px',
                    transform: `translateX(${interpolate(cutoutRise, [0, 1], [-18, 0])}px)`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: PRAMAN_FONTS.mono, fontSize: 13, fontWeight: 700, color: PRAMAN_SURFACE.vermilion }}>
                    <span>+ 1.85x OPTICAL LOUPE</span>
                    <span>SMOKING GUN EXTRACT</span>
                  </div>
                  <div style={{ fontSize: isVertical ? 32 : 36, fontWeight: 800, lineHeight: 1.25, color: PRAMAN_SURFACE.ink, marginTop: 6 }}>
                    {dp.loupeExtract ?? sd.summary ?? primaryStat ?? beat.displayText ?? beat.hero}
                  </div>
                  {dp.loupeDetail && (
                    <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 14, color: PRAMAN_SURFACE.ink2, marginTop: 6 }}>
                      {dp.loupeDetail}
                    </div>
                  )}
                </div>
              </SpecimenSheet>

              {rows && rows.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingRight: rightRailReserve }}>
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
              )}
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
                paddingRight: rightRailReserve,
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
            {assets?.photo && (
              <div style={{ height: isVertical ? 320 : 220, border: `2px solid ${fgInk}`, overflow: 'hidden', marginRight: rightRailReserve }}>
                <Img src={staticFile(assets.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${photoScale})`, filter: 'contrast(1.06)' }} />
              </div>
            )}
          </div>
        ) : plate === 'redflag-strip' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22, paddingRight: rightRailReserve }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: accentAlert, letterSpacing: '0.09em' }}>
                {dp.kicker ?? 'RED-FLAG REPLAY // CONTACT SHEET'}
              </span>
              <LithoStamp text={dp.stamp ?? 'RED FLAG'} compact />
            </div>
            <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} markBg="rgba(240,84,56,0.34)" fontSize={isVertical ? 56 : 64} />
            {assets?.photo && (
              <div style={{ display: 'grid', gridTemplateColumns: isVertical ? '1fr' : '1.1fr 0.9fr', gap: 18, alignItems: 'stretch' }}>
                <div style={{ border: `2px solid ${accentAlert}`, backgroundColor: PRAMAN_SURFACE.carbonElevated, padding: 10 }}>
                  <div style={{ height: isVertical ? 400 : 310, overflow: 'hidden' }}>
                    <Img src={staticFile(assets.photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${photoScale})`, filter: 'contrast(1.08)' }} />
                  </div>
                  <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 14, color: accentAlert, marginTop: 8 }}>
                    FRAME 05 // {dp.verdictNote ?? beat.displayText ?? 'RECORD ANOMALY'}
                  </div>
                </div>
                {rows && rows.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
                    {rows.slice(0, 3).map((r, i) => (
                      <SpecimenSheet key={i} isCarbon style={{ padding: '16px 20px', borderLeft: `6px solid ${PRAMAN_SURFACE.vermilion}` }}>
                        <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 13, color: PRAMAN_SURFACE.inkMuted }}>{r.label}</div>
                        <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: 42, color: PRAMAN_SURFACE.vermilion, marginTop: 4 }}>{r.value}</div>
                      </SpecimenSheet>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (plate === 'scorecard-dna' || plate === 'aapke-liye' || plate === 'data-chart') ? (
          <div
            style={{
              flex: 1,
              display: isVertical ? 'flex' : 'grid',
              flexDirection: isVertical ? 'column' : undefined,
              justifyContent: isVertical ? 'center' : undefined,
              gridTemplateColumns: isVertical ? undefined : '1.05fr 0.95fr',
              gap: isVertical ? 34 : 28,
              alignItems: isVertical ? 'stretch' : 'center',
            }}
          >
            <div>
              <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: isVertical ? 20 : 16, fontWeight: 700, color: signalInk, letterSpacing: '0.08em' }}>
                {dp.kicker ?? plate.toUpperCase()}
              </div>
              <div style={{ marginTop: 10 }}>
                <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 62 : 64} />
              </div>
              {primaryStat && (
                <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 116 : 118, lineHeight: 0.94, color: accentAlert, marginTop: 14 }}>
                  {primaryStat}
                </div>
              )}
            </div>
            <SpecimenSheet isCarbon={isCarbon} style={{ padding: isVertical ? '28px 30px' : '24px 26px', marginRight: rightRailReserve }}>
              {plate === 'scorecard-dna' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 20 : 14 }}>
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
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: PRAMAN_FONTS.mono, fontSize: isVertical ? 22 : 16, fontWeight: 700 }}>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 22 : 14 }}>
                  {(dp.actions ?? sd.actions ?? [
                    { num: '01', text: beat.displayText ?? 'Check filings before headlines' },
                    { num: '02', text: 'Verify cash burn vs unit profit' },
                    { num: '03', text: 'Track audited cashflow disclosures' },
                  ]).slice(0, 4).map((a: any, idx: number) => (
                    <div
                      key={idx}
                      style={{
                        borderBottom: `1px solid ${PRAMAN_SURFACE.recessed}`,
                        paddingBottom: isVertical ? 16 : 10,
                        fontSize: isVertical ? 32 : 26,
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
                    const pts: Array<{ label: string; value: number }> = (dp.series ?? sd.points ?? [
                      { label: 'Y1', value: 24 },
                      { label: 'Y2', value: 46 },
                      { label: 'Y3', value: 31 },
                      { label: 'Y4', value: 84 },
                    ]).slice(0, 6);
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
          </div>
        ) : (
          /* DEFAULT FLAGSHIP MONOLITH / ONE-NUMBER / MONEY-TRAIL / DUAL / CAD / TIMELINE */
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 16, fontWeight: 700, color: signalInk, letterSpacing: '0.09em' }}>
                {dp.kicker ?? beat.data25d?.tag ?? 'VERIFIED RECORD'}
              </div>
              {primaryStat && (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 4 }}>
                  <span style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 114 : 132, lineHeight: 0.92, color: fgInk }}>
                    {primaryStat}
                  </span>
                  {beat.data25d?.statLabel && (
                    <span style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 20, fontWeight: 700, color: accentAlert }}>
                      {beat.data25d.statLabel}
                    </span>
                  )}
                </div>
              )}
              <div style={{ marginTop: 8 }}>
                <MarkerHeadline text={beat.hero} highlightToken={hlToken} color={fgInk} fontSize={isVertical ? 52 : 66} />
              </div>
            </div>

            {/* Middle Stage: Aperture Photo + 2.5D Breakout Cutout + Specimen Slip + Causal Red Line */}
            <div
              style={{
                flex: 1,
                minHeight: isVertical ? 440 : 280,
                display: isVertical ? 'flex' : 'grid',
                flexDirection: isVertical ? 'column' : undefined,
                gridTemplateColumns: !isVertical && (hasPhoto || heroVisual) ? '1.1fr 0.9fr' : '1fr',
                gap: isVertical ? 18 : 28,
                alignItems: 'stretch',
                position: 'relative',
              }}
            >
              {(hasPhoto || heroVisual || assets?.video) && (
                <div
                  style={{
                    flex: isVertical ? 1 : undefined,
                    minHeight: isVertical ? 540 : 300,
                    position: 'relative',
                    border: `2px solid ${fgInk}`,
                    backgroundColor: PRAMAN_SURFACE.recessed,
                    overflow: 'visible',
                  }}
                >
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
                          filter: 'contrast(1.06) saturate(0.95)',
                        }}
                      />
                    ) : null}
                  </div>
                  {/* 2.5D Breakout Cutout anchored to bottom floor */}
                  {hasCutout && assets?.cutout && (
                    <div
                      style={{
                        position: 'absolute',
                        right: isVertical ? 18 : 26,
                        bottom: 0,
                        height: '112%',
                        display: 'flex',
                        alignItems: 'flex-end',
                        transform: `translateY(${interpolate(cutoutRise, [0, 1], [32, 0])}px)`,
                        filter: `drop-shadow(10px 0 0 ${accentAlert}) drop-shadow(0 16px 24px rgba(20,17,14,0.34))`,
                        pointerEvents: 'none',
                      }}
                    >
                      <Img src={staticFile(assets.cutout)} style={{ height: '100%', width: 'auto', objectFit: 'contain' }} />
                    </div>
                  )}
                  {(dp.verdictNote || beat.displayText) && (
                    <SpecimenSheet
                      isCarbon={isCarbon}
                      style={{
                        position: 'absolute',
                        left: 18,
                        bottom: 18,
                        padding: '12px 18px',
                        maxWidth: isVertical ? 420 : 380,
                      }}
                    >
                      <div style={{ fontFamily: PRAMAN_FONTS.mono, fontSize: 13, color: PRAMAN_SURFACE.inkMuted }}>
                        {dp.statLabel ?? beat.data25d?.statLabel ?? 'FIG 01 // EXHIBIT'}
                      </div>
                      <div style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: 44, lineHeight: 0.98, color: PRAMAN_SURFACE.vermilion, marginTop: 4 }}>
                        {dp.verdictNote ?? beat.displayText}
                      </div>
                    </SpecimenSheet>
                  )}
                </div>
              )}

              {/* Causal Rows / Breakdown Deck */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: isVertical ? 'flex-start' : 'space-between',
                  gap: 14,
                  paddingRight: rightRailReserve,
                }}
              >
                {(rows ?? [
                  { label: 'PRIMARY RECORD', value: beat.displayText ?? 'VERIFIED', alert: false },
                  { label: 'AUDIT DELTA', value: dp.verdictNote ?? 'ACTIVE REVIEW', alert: true },
                ]).slice(0, 3).map((row, idx) => (
                  <SpecimenSheet
                    key={idx}
                    isCarbon={isCarbon}
                    style={{
                      padding: isVertical ? '20px 24px' : '16px 20px',
                      borderLeft: `6px solid ${row.alert ? PRAMAN_SURFACE.vermilion : niche.signalDay}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flex: isVertical ? undefined : 1,
                    }}
                  >
                    <span style={{ fontSize: isVertical ? 26 : 24, fontWeight: 700, color: PRAMAN_SURFACE.ink }}>
                      {row.label}
                    </span>
                    <span style={{ fontFamily: PRAMAN_FONTS.numeral, fontSize: isVertical ? 48 : 44, color: row.alert ? PRAMAN_SURFACE.vermilion : niche.signalDay }}>
                      {row.value}
                    </span>
                  </SpecimenSheet>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Source Citation Sliver (strictly above subtitle zone) */}
      {beat.sourceCitation && (
        <div
          style={{
            position: 'absolute',
            left: padX,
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
