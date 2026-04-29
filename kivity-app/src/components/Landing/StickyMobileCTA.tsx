import React, { useState, useEffect } from 'react';
import { Box, Button } from '@mui/material';
import { ArrowForward as ArrowForwardIcon } from '@mui/icons-material';
import { landingPalette } from './landingPalette';

interface StickyMobileCTAProps {
  isDarkMode: boolean;
  language: string;
  navigate: (path: string) => void;
}

const StickyMobileCTA: React.FC<StickyMobileCTAProps> = ({ isDarkMode, language, navigate }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const heroEl = document.getElementById('hero');
      const pricingEl = document.getElementById('pricing');

      if (!heroEl) return;

      const heroRect = heroEl.getBoundingClientRect();
      const pastHero = heroRect.bottom < 0;

      let atPricing = false;
      if (pricingEl) {
        const pricingRect = pricingEl.getBoundingClientRect();
        atPricing = pricingRect.top < window.innerHeight && pricingRect.bottom > 0;
      }

      setVisible(pastHero && !atPricing);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1099,
        display: { xs: 'flex', md: 'none' },
        justifyContent: 'center',
        px: 2,
        py: 1.5,
        pb: 'calc(12px + env(safe-area-inset-bottom, 0px))',
        background: isDarkMode ? 'rgba(26,22,20,0.95)' : 'rgba(255,255,255,0.95)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
        transform: visible ? 'translateY(0)' : 'translateY(100%)',
        transition: 'transform 0.3s ease',
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <Button
        variant="contained"
        fullWidth
        onClick={() => navigate('/register')}
        endIcon={<ArrowForwardIcon />}
        sx={{
          maxWidth: 400,
          py: 1.25,
          fontWeight: 700,
          fontSize: '0.95rem',
          background: landingPalette.coral,
          color: '#fff',
          boxShadow: '0 4px 16px rgba(232,99,74,0.3)',
          '&:hover': { background: landingPalette.coralHover },
        }}
      >
        {language === 'zh' ? '免费开始' : 'Start Free Today'}
      </Button>
    </Box>
  );
};

export default StickyMobileCTA;
