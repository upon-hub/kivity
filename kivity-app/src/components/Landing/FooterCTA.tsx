import React from 'react';
import { Avatar, Box, Button, Container, Typography } from '@mui/material';
import { ArrowForward as ArrowForwardIcon } from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { MotionSection, motion, fadeIn, fadeUp } from '../../utils/motion';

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
        {/* Featured testimonial — emotional close */}
        <MotionSection variants={fadeIn}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              mb: 5,
            }}
          >
            <Avatar
              src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=128&h=128&fit=crop&crop=face"
              sx={{ width: 64, height: 64, mb: 2 }}
            >
              M
            </Avatar>
            <Typography
              variant="body1"
              sx={{
                fontStyle: 'italic',
                color: subColor,
                maxWidth: 480,
                lineHeight: 1.7,
                mb: 1,
                fontSize: '1rem',
              }}
            >
              {language === 'zh'
                ? '\u201cKivity 不只是整理了我们的日程——它让我们的周末回来了。\u201d'
                : '"Kivity didn\'t just organise our schedules — it gave us back our weekends."'}
            </Typography>
            <Typography variant="caption" sx={{ color: subColor, fontWeight: 600 }}>
              — Michelle R., {language === 'zh' ? '墨尔本' : 'Melbourne'}
            </Typography>
          </Box>
        </MotionSection>

        <MotionSection>
          <Typography
            variant="h2"
            sx={{ color: textColor, fontWeight: 700, mb: 2, fontSize: { xs: '1.75rem', md: '2.5rem' } }}
          >
            {language === 'zh' ? '准备好终结日程混乱了吗？' : 'Ready to end the scheduling chaos?'}
          </Typography>

          <Typography
            variant="h6"
            sx={{ color: subColor, fontWeight: 400, mb: 4 }}
          >
            {language === 'zh'
              ? '无需信用卡 · 随时取消 · 全设备可用'
              : 'No credit card · Cancel anytime · Works on every device'}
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
              {language === 'zh' ? '立即免费开始' : 'Start Free Today'}
            </Button>
          </motion.div>
        </MotionSection>
      </Container>
    </Box>
  );
};

export default FooterCTA;
