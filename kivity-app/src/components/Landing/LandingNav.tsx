import React from 'react';
import { Box, Button, Container, IconButton } from '@mui/material';
import { PersonOutline as PersonOutlineIcon } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../Logo';
import LanguageSwitcher from '../LanguageSwitcher';
import { landingPalette } from './landingPalette';

interface LandingNavProps {
  scrolled: boolean;
  isDarkMode: boolean;
  language: string;
  scrollToPricing: () => void;
}

const LandingNav: React.FC<LandingNavProps> = ({ scrolled, isDarkMode, language, scrollToPricing }) => {
  // When not scrolled, hero is warm/light — use charcoal text.
  // When scrolled, use standard dark/light theme colors.
  const unscrolledTextColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const scrolledTextColor = isDarkMode ? '#fff' : '#1e293b';
  const textColor = scrolled ? scrolledTextColor : unscrolledTextColor;
  const hoverBg = scrolled
    ? isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)'
    : isDarkMode ? 'rgba(255,255,255,0.12)' : landingPalette.navHoverLight;

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1100,
        transition: 'all 0.3s ease',
        background: scrolled
          ? isDarkMode
            ? 'rgba(26, 22, 20, 0.92)'
            : 'rgba(255, 255, 255, 0.92)'
          : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled
          ? `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`
          : 'none',
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 1.5,
          }}
        >
          <Logo variant="large" showText />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
            <Button
              onClick={scrollToPricing}
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                color: textColor,
                fontWeight: 500,
                fontSize: '0.9rem',
                textTransform: 'none',
                '&:hover': { background: hoverBg },
              }}
            >
              {language === 'zh' ? '价格' : 'Pricing'}
            </Button>

            <LanguageSwitcher
              color={scrolled ? (isDarkMode ? '#fff' : '#374151') : (isDarkMode ? '#fff' : '#374151')}
              hoverBg={hoverBg}
            />

            <IconButton
              component={RouterLink}
              to="/login"
              size="small"
              sx={{
                display: { xs: 'flex', sm: 'none' },
                color: textColor,
                '&:hover': { background: hoverBg },
              }}
            >
              <PersonOutlineIcon fontSize="small" />
            </IconButton>

            <Button
              component={RouterLink}
              to="/login"
              variant="outlined"
              size="small"
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                borderColor: landingPalette.coral,
                color: landingPalette.coral,
                '&:hover': {
                  borderColor: landingPalette.coralHover,
                  background: 'rgba(232,99,74,0.08)',
                },
              }}
            >
              {language === 'zh' ? '登录' : 'Login'}
            </Button>

            <Button
              component={RouterLink}
              to="/register"
              variant="contained"
              size="small"
              sx={{
                fontWeight: 600,
                whiteSpace: 'nowrap',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                px: { xs: 1.5, sm: 2 },
                py: { xs: 0.5, sm: 0.75 },
                background: landingPalette.coral,
                '&:hover': { background: landingPalette.coralHover },
              }}
            >
              {language === 'zh' ? '免费注册' : 'Sign Up Free'}
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default LandingNav;
