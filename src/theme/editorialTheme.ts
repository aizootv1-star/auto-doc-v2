import { staticFile } from 'remotion';
import type { BeatStyle, ChannelId, ShellMode, ZoneMode } from '../types';
import { getChannelTheme } from './channelThemes';

export interface ZonePalette {
  mode: ZoneMode;
  bg: string;
  bgGradient: string;
  dotColor: string;
  gridLineColor: string;
  ink: string;
  mutedInk: string;
  accent: string;
  accentSecondary: string;
  danger: string;
  emerald: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  isDark: boolean;
}

export const EDITORIAL_ZONES: Record<ZoneMode, ZonePalette> = {
  paper: {
    mode: 'paper',
    bg: '#F6F4EE',
    bgGradient:
      'radial-gradient(circle at 25% 20%, rgba(255, 255, 255, 0.72), transparent 60%), radial-gradient(circle at 80% 80%, rgba(216, 211, 197, 0.35), transparent 55%)',
    dotColor: '#D8D3C5',
    gridLineColor: 'rgba(180, 172, 154, 0.24)',
    ink: '#111827',
    mutedInk: '#4B5563',
    accent: '#D97706',
    accentSecondary: '#0284C7',
    danger: '#DC2626',
    emerald: '#059669',
    cardBg: '#FFFFFF',
    cardBorder: '#DFD9CA',
    cardShadow: '0 22px 48px rgba(17, 24, 39, 0.12)',
    isDark: false,
  },
  blueprint: {
    mode: 'blueprint',
    bg: '#071626',
    bgGradient:
      'radial-gradient(circle at 75% 25%, rgba(34, 211, 238, 0.16), transparent 55%), radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.10), transparent 55%)',
    dotColor: 'rgba(56, 189, 248, 0.22)',
    gridLineColor: 'rgba(34, 211, 238, 0.09)',
    ink: '#EFF6FF',
    mutedInk: '#94A3B8',
    accent: '#22D3EE',
    accentSecondary: '#38BDF8',
    danger: '#F87171',
    emerald: '#34D399',
    cardBg: 'rgba(10, 26, 46, 0.90)',
    cardBorder: 'rgba(34, 211, 238, 0.28)',
    cardShadow: '0 24px 52px rgba(2, 10, 22, 0.65)',
    isDark: true,
  },
  atlas: {
    mode: 'atlas',
    bg: '#051124',
    bgGradient:
      'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.18), transparent 62%), radial-gradient(circle at 85% 20%, rgba(245, 158, 11, 0.10), transparent 45%)',
    dotColor: 'rgba(147, 197, 253, 0.22)',
    gridLineColor: 'rgba(147, 197, 253, 0.10)',
    ink: '#F8FAFC',
    mutedInk: '#CBD5E1',
    accent: '#F59E0B',
    accentSecondary: '#38BDF8',
    danger: '#F87171',
    emerald: '#34D399',
    cardBg: 'rgba(10, 30, 62, 0.90)',
    cardBorder: 'rgba(147, 197, 253, 0.28)',
    cardShadow: '0 26px 56px rgba(3, 12, 28, 0.62)',
    isDark: true,
  },
  noir: {
    mode: 'noir',
    bg: '#090C12',
    bgGradient:
      'radial-gradient(circle at 50% 35%, rgba(239, 68, 68, 0.14), transparent 60%), radial-gradient(circle at 15% 85%, rgba(245, 158, 11, 0.08), transparent 50%)',
    dotColor: 'rgba(148, 163, 184, 0.16)',
    gridLineColor: 'rgba(148, 163, 184, 0.075)',
    ink: '#F8FAFC',
    mutedInk: '#94A3B8',
    accent: '#EF4444',
    accentSecondary: '#F59E0B',
    danger: '#EF4444',
    emerald: '#10B981',
    cardBg: 'rgba(16, 20, 28, 0.92)',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    cardShadow: '0 28px 60px rgba(0, 0, 0, 0.72)',
    isDark: true,
  },
};

const STYLE_ZONE_OVERRIDES: Partial<Record<BeatStyle, ZoneMode>> = {
  '2d': 'blueprint', spreadsheet: 'blueprint', 'spreadsheet-film': 'blueprint',
  unitecon: 'blueprint', isometric: 'blueprint', 'iso-infographic': 'blueprint',
  teardown: 'blueprint', 'hardcore-info': 'blueprint', 'precise-mechanism': 'blueprint',
  'instruction-manual': 'blueprint', 'pen-plotter': 'blueprint', 'assembly-line-diagram': 'blueprint',
  blueprint: 'blueprint', saas: 'blueprint', 'desktop-flythrough': 'blueprint',
  'living-screencast': 'blueprint', 'transit-map': 'blueprint', 'pip-simulation': 'blueprint',
  'flat-space-explainer': 'blueprint', 'swiss-motion': 'paper', whiteboard: 'blueprint',
  'ipad-sketch': 'blueprint',

  network: 'atlas', '3d': 'atlas', geomap: 'atlas', 'satellite-briefing': 'atlas',
  'map-explainer': 'atlas', 'lowpoly-island': 'atlas', 'lidar-survey': 'atlas',
  'hologram-hud': 'atlas', 'circuit-board': 'atlas', 'flow-field': 'atlas',
  'oscilloscope-math': 'atlas', 'briefing-board': 'atlas', 'data-physical': 'atlas',

  evidence: 'noir', 'visual-investigation': 'noir', candlestick: 'noir',
  archival: 'noir', terminal: 'noir', 'ascii-crt': 'noir', backrooms: 'noir',
  'silent-film': 'noir', 'scratch-film': 'noir', 'double-exposure': 'noir',
  newsreel: 'noir', 'dark-keynote': 'noir', 'dark-documentary': 'noir',
  'security-xray': 'noir', 'thermal-camera': 'noir', 'neon-tubes': 'noir',
  'firefly-pointillism': 'noir', chalkboard: 'noir', 'shadow-puppet': 'noir',
  'paper-lantern': 'noir', 'stained-glass': 'noir', 'spy-titles': 'noir',
  'art-deco': 'noir', 'pixel-rpg': 'noir', 'hd-2d': 'noir', 'microgame': 'noir',
  countdown: 'noir', 'news-package': 'noir', 'kino-montage': 'noir', 'text-flash-cuts': 'noir',
};

export function resolveBeatZone(zone?: ZoneMode, style?: BeatStyle): ZoneMode {
  if (zone && EDITORIAL_ZONES[zone]) {
    return zone;
  }
  if (style && STYLE_ZONE_OVERRIDES[style]) {
    return STYLE_ZONE_OVERRIDES[style]!;
  }
  return 'noir';
}

/**
 * 2026 Dark-First multi-niche palette resolver.
 * Keeps warm cream 'paper' strictly for intentional editorial-contrast beats;
 * defaults to the active channel theme from channels/*.json otherwise.
 */
export function resolveChannelAwarePalette(
  channel?: ChannelId,
  zone?: ZoneMode,
  style?: BeatStyle,
  shellMode?: ShellMode
): ZonePalette {
  if (zone === 'paper' && shellMode === 'editorial') {
    return EDITORIAL_ZONES.paper;
  }
  if (zone && zone !== 'paper' && EDITORIAL_ZONES[zone]) {
    return EDITORIAL_ZONES[zone];
  }
  if (style && STYLE_ZONE_OVERRIDES[style] && STYLE_ZONE_OVERRIDES[style] !== 'paper') {
    const mapped = STYLE_ZONE_OVERRIDES[style]!;
    if (mapped === 'atlas' || mapped === 'blueprint') {
      return EDITORIAL_ZONES[mapped];
    }
  }
  return getChannelTheme(channel).palette;
}

export const EDITORIAL_FONTS = {
  display: "'Space Grotesk', 'Inter', 'Noto Sans Devanagari', 'Noto Sans', system-ui, -apple-system, sans-serif",
  body: "'Inter', 'Noto Sans Devanagari', 'Noto Sans', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', 'Noto Sans Devanagari', ui-monospace, SFMono-Regular, monospace",
  editorial: "'Playfair Display', 'Noto Sans Devanagari', Georgia, serif",
  poster: "'Anton', 'Noto Sans Devanagari', sans-serif",
  hand: "'Kalam', 'Noto Sans Devanagari', cursive",
};

export const FONT_FACE_CSS = `
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 500;
  src: url('${staticFile('vault_fonts/Inter-500.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 700;
  src: url('${staticFile('vault_fonts/Inter-700.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 800;
  src: url('${staticFile('vault_fonts/Inter-800.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 900;
  src: url('${staticFile('vault_fonts/Inter-900.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Space Grotesk';
  font-style: normal;
  font-weight: 600;
  src: url('${staticFile('vault_fonts/SpaceGrotesk-600.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Space Grotesk';
  font-style: normal;
  font-weight: 700;
  src: url('${staticFile('vault_fonts/SpaceGrotesk-700.ttf')}') format('truetype');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 600;
  src: url('${staticFile('vault_fonts/JetBrainsMono-600.ttf')}') format('truetype');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url('${staticFile('vault_fonts/JetBrainsMono-700.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Anton';
  font-style: normal;
  font-weight: 400;
  src: url('${staticFile('vault_fonts/Anton-Regular.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Playfair Display';
  font-style: normal;
  font-weight: 700;
  src: url('${staticFile('vault_fonts/PlayfairDisplay-Bold.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Kalam';
  font-style: normal;
  font-weight: 700;
  src: url('${staticFile('vault_fonts/Kalam-Bold.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Noto Sans Devanagari';
  font-style: normal;
  font-weight: 600;
  src: url('${staticFile('vault_fonts/NotoSansDevanagari-600.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Noto Sans Devanagari';
  font-style: normal;
  font-weight: 700;
  src: url('${staticFile('vault_fonts/NotoSansDevanagari-700.ttf')}') format('truetype');
}
@font-face {
  font-family: 'Noto Sans Devanagari';
  font-style: normal;
  font-weight: 800;
  src: url('${staticFile('vault_fonts/NotoSansDevanagari-800.ttf')}') format('truetype');
}
`;
