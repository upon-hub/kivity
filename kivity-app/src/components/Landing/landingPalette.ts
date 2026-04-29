// Warm landing page palette — scoped to landing page only, does not affect the authenticated app theme.

export const landingPalette = {
  // Hero backgrounds
  heroLight: 'linear-gradient(135deg, #FAF7F2 0%, #FDE8D8 30%, #EDE4FF 70%, #E0F0FF 100%)',
  heroWarmDark: 'linear-gradient(135deg, #1A1614 0%, #1F1A18 30%, #1C1820 70%, #171C24 100%)',

  // CTA coral
  coral: '#E8634A',
  coralHover: '#D4532F',

  // Text
  charcoal: '#2D2D2D',
  charcoalSecondary: '#5A5A5A',

  // Section alternating backgrounds
  sectionA: { light: '#FAF7F2', dark: '#1A1614' },
  sectionB: { light: '#FFFFFF', dark: '#1E1E22' },

  // Chip / badge for light hero
  chipBg: 'rgba(59,130,246,0.12)',
  chipColor: '#2563EB',
  chipBorder: 'rgba(59,130,246,0.25)',

  // Dark-mode chip
  chipBgDark: 'rgba(59,130,246,0.2)',
  chipColorDark: '#93c5fd',
  chipBorderDark: 'rgba(59,130,246,0.3)',

  // Nav (unscrolled on light hero)
  navTextLight: '#2D2D2D',
  navHoverLight: 'rgba(0,0,0,0.06)',

  // Footer CTA warm gradient
  footerCtaLight: 'linear-gradient(135deg, #FAF7F2 0%, #FDE8D8 50%, #EDE4FF 100%)',
  footerCtaDark: 'linear-gradient(135deg, #1A1614 0%, #1F1A18 50%, #1C1820 100%)',

  // Before/After
  chatBubbleStress: '#FEE2E2',
  chatBubbleNeutral: '#F3F4F6',
  missedBadge: '#EF4444',
  syncedBadge: '#10B981',
} as const;
