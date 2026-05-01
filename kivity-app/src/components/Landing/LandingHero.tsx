import React from 'react';
import { Box, Button, Chip, Container, Typography } from '@mui/material';
import {
  ArrowForward as ArrowForwardIcon,
  PlayArrow as PlayArrowIcon,
  Star as StarIcon,
} from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import DeviceMockup from './DeviceMockup';
import CalendarSyncAnimation from './CalendarSyncAnimation';
import { motion, useReducedMotion, staggerContainer, fadeUp, fadeIn } from '../../utils/motion';

// ─── Inline CalendarPanel for the laptop mockup ─────────────────────────────

const CalendarPanel: React.FC = () => {
  const events = [
    { title: 'Soccer Practice', time: '9:00 AM', color: '#3B82F6', child: 'S' },
    { title: 'Piano Lesson', time: '2:00 PM', color: '#8B5CF6', child: 'E' },
    { title: 'Dance Class', time: '4:30 PM', color: '#EC4899', child: 'L' },
    { title: 'Swim Training', time: '6:00 PM', color: '#10B981', child: 'J' },
  ];

  return (
    <Box sx={{ background: 'rgba(30,41,59,0.95)', p: { xs: 2, md: 2.5 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5, gap: 1 }}>
        <Typography
          variant="caption"
          sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.6rem' }}
        >
          March 2026
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {events.map((event, i) => (
          <Box
            key={i}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              p: 0.75,
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.05)',
            }}
          >
            <Box sx={{ width: 3, height: 28, borderRadius: '2px', backgroundColor: event.color, flexShrink: 0 }} />
            <Box
              sx={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                backgroundColor: event.color + '33',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Typography sx={{ fontSize: '0.5rem', fontWeight: 700, color: event.color }}>{event.child}</Typography>
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#E2E8F0', lineHeight: 1.2 }}>
                {event.title}
              </Typography>
              <Typography sx={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.4)' }}>{event.time}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

// ─── Hero Section ───────────────────────────────────────────────────────────

interface LandingHeroProps {
  isDarkMode: boolean;
  language: string;
  navigate: (path: string) => void;
  scrollToFeatures: () => void;
}

const LandingHero: React.FC<LandingHeroProps> = ({
  isDarkMode,
  language,
  navigate,
  scrollToFeatures,
}) => {
  const textColor = isDarkMode ? '#ffffff' : landingPalette.charcoal;
  const subTextColor = isDarkMode ? 'rgba(255,255,255,0.7)' : landingPalette.charcoalSecondary;
  const trustTextColor = isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary;
  const prefersReducedMotion = useReducedMotion();

  return (
    <Box
      id="hero"
      sx={{
        background: isDarkMode ? landingPalette.heroWarmDark : landingPalette.heroLight,
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        pt: { xs: 10, md: 7 },
        pb: { xs: 6, md: 8 },
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: 'center',
            gap: { xs: 5, md: 6 },
          }}
        >
          {/* Left: text — staggered entrance */}
          <motion.div
            variants={staggerContainer(0.08)}
            initial={prefersReducedMotion ? 'visible' : 'hidden'}
            animate="visible"
            style={{ flex: 1 }}
          >
            <motion.div variants={fadeUp}>
              <Chip
                label={language === 'zh' ? '家庭日程管理，简单高效' : 'FAMILY SCHEDULING MADE SIMPLE'}
                size="small"
                sx={{
                  background: isDarkMode ? landingPalette.chipBgDark : landingPalette.chipBg,
                  color: isDarkMode ? landingPalette.chipColorDark : landingPalette.chipColor,
                  border: `1px solid ${isDarkMode ? landingPalette.chipBorderDark : landingPalette.chipBorder}`,
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  mb: 2.5,
                  fontSize: '0.7rem',
                }}
              />
            </motion.div>

            <motion.div variants={fadeUp}>
              <Typography
                variant="h1"
                sx={{
                  color: textColor,
                  fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
                  fontWeight: 700,
                  lineHeight: 1.15,
                  mb: 2.5,
                }}
              >
                {language === 'zh'
                  ? '每个孩子。每项活动。一个家庭日历。'
                  : 'Every kid. Every activity. One family calendar.'}
              </Typography>
            </motion.div>

            <motion.div variants={fadeUp}>
              <Typography
                variant="h6"
                sx={{
                  color: subTextColor,
                  fontWeight: 400,
                  lineHeight: 1.6,
                  mb: 3.5,
                  maxWidth: 520,
                }}
              >
                {language === 'zh'
                  ? 'Kivity 帮忙碌的家长把所有孩子的日程整合到一个日历——颜色编码、冲突检测、实时同步，一目了然。'
                  : 'Kivity brings all your children\'s schedules into one colour-coded calendar — with conflict detection, real-time sync, and nothing slipping through the cracks.'}
              </Typography>
            </motion.div>

            {/* Single primary CTA */}
            <motion.div variants={fadeUp}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 3.5, alignItems: 'flex-start' }}>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={() => navigate('/register')}
                    endIcon={<ArrowForwardIcon />}
                    sx={{
                      px: { xs: 3, sm: 4 },
                      py: { xs: 1.25, sm: 1.5 },
                      fontSize: { xs: '0.9rem', sm: '1.05rem' },
                      fontWeight: 700,
                      whiteSpace: { xs: 'normal', sm: 'nowrap' },
                      background: landingPalette.coral,
                      color: '#fff',
                      boxShadow: '0 4px 16px rgba(232,99,74,0.3)',
                      '&:hover': {
                        background: landingPalette.coralHover,
                        boxShadow: '0 6px 20px rgba(232,99,74,0.4)',
                      },
                    }}
                  >
                    {language === 'zh' ? '免费开始 — 无需信用卡' : 'Start Free — No Credit Card'}
                  </Button>
                </motion.div>

                {/* Demoted secondary — text link with play icon */}
                <Box
                  component="button"
                  onClick={scrollToFeatures}
                  sx={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                    p: 0,
                    color: isDarkMode ? 'rgba(255,255,255,0.65)' : landingPalette.charcoalSecondary,
                    fontSize: '0.9rem',
                    fontFamily: 'inherit',
                    '&:hover': {
                      color: isDarkMode ? '#fff' : landingPalette.charcoal,
                    },
                    transition: 'color 0.2s ease',
                  }}
                >
                  <PlayArrowIcon sx={{ fontSize: 18 }} />
                  {language === 'zh' ? '观看演示 — 60秒' : 'See it in action — 60s'}
                </Box>
              </Box>
            </motion.div>

            {/* Trust line */}
            <motion.div variants={fadeUp}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <StarIcon key={i} sx={{ color: '#FBBF24', fontSize: 18 }} />
                ))}
                <Typography
                  variant="body2"
                  sx={{
                    color: trustTextColor,
                    ml: 1,
                    fontSize: '0.85rem',
                    fontWeight: 500,
                  }}
                >
                  {language === 'zh'
                    ? '受到新西兰、澳大利亚及更多地区家庭的信赖 · iOS · Android · Web'
                    : 'Trusted by families in NZ, AU & beyond  ·  iOS  ·  Android  ·  Web'}
                </Typography>
              </Box>
            </motion.div>
          </motion.div>

          {/* Right: layered device mockups — fade in with delay */}
          <motion.div
            variants={fadeIn}
            initial={prefersReducedMotion ? 'visible' : 'hidden'}
            animate="visible"
            transition={{ delay: 0.3 }}
            style={{
              flex: 1,
              maxWidth: 500,
              width: '100%',
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
              minHeight: 280,
            }}
          >
            {/* Laptop mockup — background */}
            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <DeviceMockup device="laptop" isDarkMode>
                <CalendarPanel />
              </DeviceMockup>
            </Box>

            {/* Phone mockup — overlapping bottom-right, hidden on xs */}
            <Box
              sx={{
                position: 'absolute',
                bottom: { sm: -20, md: -30 },
                right: { sm: -20, md: -30 },
                zIndex: 2,
                display: { xs: 'none', sm: 'block' },
              }}
            >
              <DeviceMockup device="phone" isDarkMode>
                <CalendarSyncAnimation />
              </DeviceMockup>
            </Box>
          </motion.div>
        </Box>
      </Container>
    </Box>
  );
};

export default LandingHero;
