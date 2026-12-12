import { createContext, useContext } from 'react';
import type { ChannelId } from '../types';
import type { ZonePalette } from './editorialTheme';

export interface ChannelThemeConfig {
  id: ChannelId;
  name: string;
  palette: ZonePalette;
  headlineFont: 'poster' | 'display' | 'editorial';
  bgmMood: string;
}

export const ChannelContext = createContext<ChannelId | undefined>(undefined);

export function useChannelId(): ChannelId | undefined {
  return useContext(ChannelContext);
}

/**
 * 2026 Dark-First multi-niche visual themes aligned with channels/*.json.
 * Avoids stacked CSS backdrop-filter blurs for fast --gl=swangle CI rendering.
 */
export const CHANNEL_THEMES: Record<ChannelId, ChannelThemeConfig> = {
  business: {
    id: 'business',
    name: 'Business & Corporate Forensics',
    bgmMood: 'rise_corporate',
    headlineFont: 'poster',
    palette: {
      mode: 'noir',
      bg: '#080B11',
      bgGradient:
        'radial-gradient(circle at 22% 18%, rgba(245, 158, 11, 0.14), transparent 52%), radial-gradient(circle at 82% 78%, rgba(16, 185, 129, 0.12), transparent 55%)',
      dotColor: 'rgba(148, 163, 184, 0.14)',
      gridLineColor: 'rgba(148, 163, 184, 0.065)',
      ink: '#F8FAFC',
      mutedInk: '#94A3B8',
      accent: '#F59E0B',
      accentSecondary: '#38BDF8',
      danger: '#EF4444',
      emerald: '#10B981',
      cardBg: 'rgba(15, 21, 32, 0.88)',
      cardBorder: 'rgba(255, 255, 255, 0.12)',
      cardShadow: '0 24px 56px rgba(0, 0, 0, 0.65)',
      isDark: true,
    },
  },
  geopolitics: {
    id: 'geopolitics',
    name: 'Geopolitics & Corridor Intelligence',
    bgmMood: 'suspense_crime_tension',
    headlineFont: 'poster',
    palette: {
      mode: 'atlas',
      bg: '#051124',
      bgGradient:
        'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.18), transparent 60%), radial-gradient(circle at 85% 18%, rgba(245, 158, 11, 0.12), transparent 48%)',
      dotColor: 'rgba(125, 211, 252, 0.20)',
      gridLineColor: 'rgba(56, 189, 248, 0.085)',
      ink: '#F8FAFC',
      mutedInk: '#CBD5E1',
      accent: '#F59E0B',
      accentSecondary: '#38BDF8',
      danger: '#F87171',
      emerald: '#34D399',
      cardBg: 'rgba(9, 27, 56, 0.88)',
      cardBorder: 'rgba(56, 189, 248, 0.24)',
      cardShadow: '0 26px 56px rgba(2, 8, 20, 0.68)',
      isDark: true,
    },
  },
  mystery: {
    id: 'mystery',
    name: 'True Crime & Investigative Mystery',
    bgmMood: 'suspense_crime_tension',
    headlineFont: 'poster',
    palette: {
      mode: 'noir',
      bg: '#09090D',
      bgGradient:
        'radial-gradient(circle at 50% 35%, rgba(239, 68, 68, 0.16), transparent 58%), radial-gradient(circle at 18% 82%, rgba(245, 158, 11, 0.08), transparent 48%)',
      dotColor: 'rgba(248, 113, 113, 0.14)',
      gridLineColor: 'rgba(148, 163, 184, 0.06)',
      ink: '#F8FAFC',
      mutedInk: '#9CA3AF',
      accent: '#EF4444',
      accentSecondary: '#F59E0B',
      danger: '#FF4A2E',
      emerald: '#10B981',
      cardBg: 'rgba(18, 18, 26, 0.92)',
      cardBorder: 'rgba(239, 68, 68, 0.26)',
      cardShadow: '0 28px 64px rgba(0, 0, 0, 0.78)',
      isDark: true,
    },
  },
  science: {
    id: 'science',
    name: 'Science, Engineering & Deep Explain',
    bgmMood: 'hook_mystery',
    headlineFont: 'display',
    palette: {
      mode: 'blueprint',
      bg: '#061322',
      bgGradient:
        'radial-gradient(circle at 72% 24%, rgba(34, 211, 238, 0.16), transparent 55%), radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.11), transparent 52%)',
      dotColor: 'rgba(34, 211, 238, 0.20)',
      gridLineColor: 'rgba(34, 211, 238, 0.09)',
      ink: '#EFF6FF',
      mutedInk: '#94A3B8',
      accent: '#22D3EE',
      accentSecondary: '#38BDF8',
      danger: '#F87171',
      emerald: '#34D399',
      cardBg: 'rgba(10, 26, 46, 0.90)',
      cardBorder: 'rgba(34, 211, 238, 0.26)',
      cardShadow: '0 24px 54px rgba(2, 10, 22, 0.68)',
      isDark: true,
    },
  },
  wealth: {
    id: 'wealth',
    name: 'Macro Economics, Markets & Wealth',
    bgmMood: 'climax_outro',
    headlineFont: 'poster',
    palette: {
      mode: 'noir',
      bg: '#0A0E12',
      bgGradient:
        'radial-gradient(circle at 28% 22%, rgba(16, 185, 129, 0.14), transparent 55%), radial-gradient(circle at 78% 76%, rgba(212, 175, 55, 0.12), transparent 50%)',
      dotColor: 'rgba(52, 211, 153, 0.16)',
      gridLineColor: 'rgba(212, 175, 55, 0.075)',
      ink: '#F8FAFC',
      mutedInk: '#94A3B8',
      accent: '#10B981',
      accentSecondary: '#D4AF37',
      danger: '#EF4444',
      emerald: '#34D399',
      cardBg: 'rgba(16, 22, 28, 0.90)',
      cardBorder: 'rgba(212, 175, 55, 0.24)',
      cardShadow: '0 24px 56px rgba(0, 0, 0, 0.68)',
      isDark: true,
    },
  },
  postmortem: {
    id: 'postmortem',
    name: 'Failed Unicorns & Business Postmortems',
    bgmMood: 'suspense_crime_tension',
    headlineFont: 'poster',
    palette: {
      mode: 'noir',
      bg: '#0B090C',
      bgGradient:
        'radial-gradient(circle at 25% 20%, rgba(239, 68, 68, 0.16), transparent 54%), radial-gradient(circle at 80% 78%, rgba(245, 158, 11, 0.10), transparent 52%)',
      dotColor: 'rgba(248, 113, 113, 0.15)',
      gridLineColor: 'rgba(148, 163, 184, 0.065)',
      ink: '#F8FAFC',
      mutedInk: '#9CA3AF',
      accent: '#EF4444',
      accentSecondary: '#F59E0B',
      danger: '#DC2626',
      emerald: '#10B981',
      cardBg: 'rgba(18, 15, 22, 0.92)',
      cardBorder: 'rgba(239, 68, 68, 0.25)',
      cardShadow: '0 26px 60px rgba(0, 0, 0, 0.75)',
      isDark: true,
    },
  },
};

export function getChannelTheme(channel?: ChannelId): ChannelThemeConfig {
  if (channel && CHANNEL_THEMES[channel]) {
    return CHANNEL_THEMES[channel];
  }
  return CHANNEL_THEMES.business;
}

/** Single-pass frosted Dark Bento card surface (SWANGLE-safe, zero heavy blur stack). */
export function getDarkBentoCardStyle(palette: ZonePalette): {
  background: string;
  border: string;
  boxShadow: string;
} {
  return {
    background: palette.isDark
      ? `linear-gradient(155deg, ${palette.cardBg} 0%, rgba(8, 12, 20, 0.96) 100%)`
      : palette.cardBg,
    border: `1.5px solid ${palette.cardBorder}`,
    boxShadow: palette.cardShadow,
  };
}
