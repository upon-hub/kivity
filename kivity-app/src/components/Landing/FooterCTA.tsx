import React from 'react';
import { Box, Button, Container, Typography } from '@mui/material';
import { ArrowForward as ArrowForwardIcon } from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { MotionSection, motion } from '../../utils/motion';

interface FooterCTAProps {
  isDarkMode: boolean;
  language: string;
  navigate: (path: string) => void;
}

const FooterCTA: React.FC<FooterCTAProps> = ({ isDarkMode, language, navigate }) => {
  const bgGradient = isDarkMode ? landingPalette.footerCtaDark : landingPalette.footerCtaLight;
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.65)' : landingPalette.charcoalSecondary;

  return (
    <Box
      sx={{
        background: bgGradient,
        py: { xs: 8, md: 10 },
        textAlign: 'center',
      }}
    >
      <Container maxWidth="md">
        <MotionSection>
          <Typography
            variant="h2"
            sx={{ color: textColor, fontWeight: 700, mb: 2, fontSize: { xs: '1.75rem', md: '2.5rem' } }}
          >
            {language === 'zh'
              ? '两个家，从此用一个日历'
              : 'Two houses, finally on one calendar'}
          </Typography>

          <Typography
            variant="h6"
            sx={{ color: subColor, fontWeight: 400, mb: 4 }}
          >
            {language === 'zh'
              ? '邀请另一方，两边实时同步 · 核心功能免费 · 无需信用卡'
              : 'Invite the other household, both sync in real time · Core features free · No credit card'}
          </Typography>

          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} style={{ display: 'inline-block' }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/register')}
              endIcon={<ArrowForwardIcon />}
              sx={{
                px: { xs: 3, sm: 4 },
                py: { xs: 1.5, sm: 1.75 },
                fontSize: { xs: '1rem', sm: '1.1rem' },
                fontWeight: 700,
                background: landingPalette.coral,
                color: '#fff',
                boxShadow: '0 4px 16px rgba(232,99,74,0.3)',
                '&:hover': {
                  background: landingPalette.coralHover,
                  boxShadow: '0 6px 20px rgba(232,99,74,0.4)',
                },
              }}
            >
              {language === 'zh' ? '免费开始使用' : 'Get Started Free'}
            </Button>
          </motion.div>
        </MotionSection>
      </Container>
    </Box>
  );
};

export default FooterCTA;
