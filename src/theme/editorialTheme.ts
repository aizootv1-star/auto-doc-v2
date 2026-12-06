import { staticFile } from 'remotion';
import type { BeatStyle, ZoneMode } from '../types';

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
    bg: '#EEF3F9',
    bgGradient:
      'radial-gradient(circle at 75% 25%, rgba(56, 189, 248, 0.12), transparent 55%), radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.10), transparent 55%)',
    dotColor: '#CBD5E1',
    gridLineColor: 'rgba(15, 23, 42, 0.065)',
    ink: '#0F172A',
    mutedInk: '#475569',
    accent: '#D97706',
    accentSecondary: '#0284C7',
    danger: '#DC2626',
    emerald: '#059669',
    cardBg: '#FFFFFF',
    cardBorder: '#CBD5E1',
    cardShadow: '0 22px 46px rgba(15, 23, 42, 0.10)',
    isDark: false,
  },
  atlas: {
    mode: 'atlas',
    bg: '#0B2545',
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
    cardBg: 'rgba(15, 42, 78, 0.90)',
    cardBorder: 'rgba(147, 197, 253, 0.28)',
    cardShadow: '0 26px 56px rgba(3, 12, 28, 0.55)',
    isDark: true,
  },
  noir: {
    mode: 'noir',
    bg: '#141619',
    bgGradient:
      'radial-gradient(circle at 50% 35%, rgba(220, 38, 38, 0.14), transparent 60%), radial-gradient(circle at 15% 85%, rgba(245, 158, 11, 0.08), transparent 50%)',
    dotColor: 'rgba(148, 163, 184, 0.16)',
    gridLineColor: 'rgba(148, 163, 184, 0.08)',
    ink: '#F8FAFC',
    mutedInk: '#94A3B8',
    accent: '#EF4444',
    accentSecondary: '#F59E0B',
    danger: '#EF4444',
    emerald: '#10B981',
    cardBg: 'rgba(24, 27, 32, 0.94)',
    cardBorder: 'rgba(239, 68, 68, 0.30)',
    cardShadow: '0 28px 60px rgba(0, 0, 0, 0.65)',
    isDark: true,
  },
};

export function resolveBeatZone(zone?: ZoneMode, style?: BeatStyle): ZoneMode {
  if (zone && EDITORIAL_ZONES[zone]) {
    return zone;
  }
  switch (style) {
    case '2d':
    case 'spreadsheet':
    case 'unitecon':
    case 'isometric':
    case 'saas':
      return 'blueprint';
    case 'network':
    case '3d':
    case 'geomap':
    case 'terminal':
      return 'atlas';
    case 'evidence':
    case 'candlestick':
    case 'archival':
      return 'noir';
    case '2.5d':
    case 'quote':
    case 'dossier':
    case 'rivalry':
    case 'newswall':
    case 'chapter':
    case 'timeline':
    default:
      return 'paper';
  }
}

export const EDITORIAL_FONTS = {
  display: "'Space Grotesk', 'Inter', 'Noto Sans Devanagari', 'Noto Sans', system-ui, -apple-system, sans-serif",
  body: "'Inter', 'Noto Sans Devanagari', 'Noto Sans', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', 'Noto Sans Devanagari', ui-monospace, SFMono-Regular, monospace",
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
`;
