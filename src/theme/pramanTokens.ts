import type { ChannelId } from '../types';

export const PRAMAN_SURFACE = {
  paper: '#F2EDE2',
  atlas: '#EFE9DA',
  tech: '#F3F4EC',
  folio: '#F4EFE4',
  wealth: '#F5F0E5',
  sheet: '#FBF8F0',
  recessed: '#E2DDD1',
  carbon: '#111215',
  carbonElevated: '#1A1C20',
  carbonRecessed: '#0B0C0E',
  ink: '#14110E',
  ink2: '#3B352B',
  inkMuted: '#6E6555',
  carbonInk: '#F2EFE9',
  carbonMuted: '#9CA3AF',
  rule: '#C6BCA6',
  vermilion: '#C8321A',
  vermilionBright: '#F05438',
  amberMark: 'rgba(242, 179, 27, 0.46)',
  lithoShadow: '6px 6px 0 rgba(20, 17, 14, 0.16)',
  lithoShadowDark: '6px 6px 0 rgba(0, 0, 0, 0.48)',
} as const;

export type PramanSubstrate = 'ledger' | 'graticule' | 'mm-grid' | 'ruler' | 'graph' | 'blackbox';

export interface PramanNicheToken {
  id: ChannelId;
  paperGround: string;
  signalDay: string;
  signalCarbon: string;
  secondaryInk: string;
  substrate: PramanSubstrate;
  nicheTag: string;
}

export const PRAMAN_NICHE_TOKENS: Record<ChannelId, PramanNicheToken> = {
  business: {
    id: 'business',
    paperGround: PRAMAN_SURFACE.paper,
    signalDay: '#1D4E5F',
    signalCarbon: '#38BDF8',
    secondaryInk: PRAMAN_SURFACE.vermilion,
    substrate: 'ledger',
    nicheTag: 'BUSINESS',
  },
  geopolitics: {
    id: 'geopolitics',
    paperGround: PRAMAN_SURFACE.atlas,
    signalDay: '#1546C0',
    signalCarbon: '#4C82FF',
    secondaryInk: PRAMAN_SURFACE.vermilion,
    substrate: 'graticule',
    nicheTag: 'GEOPOLITICS',
  },
  science: {
    id: 'science',
    paperGround: PRAMAN_SURFACE.tech,
    signalDay: '#0B6B58',
    signalCarbon: '#2EC4A6',
    secondaryInk: '#B45309',
    substrate: 'mm-grid',
    nicheTag: 'SCIENCE',
  },
  mystery: {
    id: 'mystery',
    paperGround: PRAMAN_SURFACE.folio,
    signalDay: '#8C6A2B',
    signalCarbon: '#E05252',
    secondaryInk: '#9E2A2B',
    substrate: 'ruler',
    nicheTag: 'MYSTERY',
  },
  wealth: {
    id: 'wealth',
    paperGround: PRAMAN_SURFACE.wealth,
    signalDay: '#165B33',
    signalCarbon: '#38B764',
    secondaryInk: '#98763B',
    substrate: 'graph',
    nicheTag: 'WEALTH',
  },
  postmortem: {
    id: 'postmortem',
    paperGround: PRAMAN_SURFACE.folio,
    signalDay: '#C2410C',
    signalCarbon: '#FB6D2C',
    secondaryInk: '#475569',
    substrate: 'blackbox',
    nicheTag: 'POST-MORTEM',
  },
};

export function getPramanNicheTokens(channel?: ChannelId): PramanNicheToken {
  return (channel && PRAMAN_NICHE_TOKENS[channel]) || PRAMAN_NICHE_TOKENS.business;
}

export const PRAMAN_FONTS = {
  hindiDisplay: "'Noto Sans Devanagari', 'Inter', system-ui, -apple-system, sans-serif",
  hindiEditorial: "'Playfair Display', 'Noto Sans Devanagari', Georgia, serif",
  numeral: "'Anton', 'Noto Sans Devanagari', sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
} as const;

export const PRAMAN_SPRINGS = {
  caliper: { damping: 24, stiffness: 260, mass: 0.85 },
  stamp: { damping: 18, stiffness: 420, mass: 0.65 },
  guillotine: { damping: 22, stiffness: 240, mass: 0.9 },
  origami: { damping: 20, stiffness: 210, mass: 0.95 },
} as const;

export const PRAMAN_TIMING = {
  hookSubBeatSec: 0.6, // 0.6s sub-beats inside first 6s hook (m1/m5/m6/m8/v1)
  maxStaticHoldSec: 2.0, // 2.0s max static threshold before micro-interrupt
  maxBeatSec: 5.5, // hard max beat duration to prevent >5.5s stalls
  flashPulseSec: 0.23, // crisp ~0.23s white exposure flash (m2)
  curtainWipeSec: 0.14, // crisp symmetric wing/curtain wipe (m6/m8)
  whipSec: 0.45, // fast continuous map/camera flyover
} as const;
