import React from 'react';
import { Box, Container, Typography, Chip } from '@mui/material';
import { CheckCircle as CheckCircleIcon } from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import DeviceMockup from './DeviceMockup';
import { MotionSection, motion, fadeUp, fadeIn, slideInLeft, slideInRight } from '../../utils/motion';

// ─── Mini CalendarPanel for the "After" side ────────────────────────────────

const MiniCalendar: React.FC = () => {
  const events = [
    { title: 'Soccer Practice', time: 'Sat 10 AM', color: '#3B82F6', child: 'S' },
    { title: 'Piano Lesson', time: 'Sat 2 PM', color: '#8B5CF6', child: 'E' },
    { title: 'Dance Class', time: 'Sun 4 PM', color: '#EC4899', child: 'L' },
  ];

  return (
    <Box sx={{ background: 'rgba(30,41,59,0.95)', p: 2 }}>
      <Typography sx={{ fontSize: '0.55rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)', mb: 1.5 }}>
        This Weekend
      </Typography>
      {events.map((event, i) => (
        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, p: 0.75, borderRadius: '8px', background: 'rgba(255,255,255,0.05)', mb: 0.5 }}>
          <Box sx={{ width: 3, height: 22, borderRadius: 1, background: event.color, flexShrink: 0 }} />
          <Box sx={{ width: 18, height: 18, borderRadius: '50%', background: event.color + '33', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Typography sx={{ fontSize: '0.45rem', fontWeight: 700, color: event.color }}>{event.child}</Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: '0.6rem', fontWeight: 600, color: '#E2E8F0', lineHeight: 1.2 }}>{event.title}</Typography>
            <Typography sx={{ fontSize: '0.5rem', color: 'rgba(255,255,255,0.4)' }}>{event.time}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
};

// ─── Chaotic chat messages for the "Before" side ────────────────────────────

const ChaoticChat: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const bgBase = isDarkMode ? '#2A2023' : '#FFF5F5';
  const bubbleLeft = isDarkMode ? 'rgba(255,255,255,0.08)' : '#F3F4F6';
  const bubbleRight = isDarkMode ? 'rgba(239,68,68,0.15)' : '#FEE2E2';
  const textColor = isDarkMode ? '#E2E8F0' : '#374151';
  const timeColor = isDarkMode ? 'rgba(255,255,255,0.3)' : '#9CA3AF';

  const messages = [
    { text: 'Did you pick her up??', align: 'right' as const, bubble: bubbleRight },
    { text: 'I thought YOU were picking her up', align: 'left' as const, bubble: bubbleLeft },
    { text: 'The schedule said 3pm!', align: 'right' as const, bubble: bubbleRight },
    { text: 'I never got that message', align: 'left' as const, bubble: bubbleLeft },
  ];

  return (
    <Box
      sx={{
        background: bgBase,
        borderRadius: '16px',
        p: { xs: 2.5, md: 3 },
        border: `1px solid ${isDarkMode ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.15)'}`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: '#EF4444', letterSpacing: '0.08em', textTransform: 'uppercase', mb: 2 }}>
        Group Chat
      </Typography>

      {/* Messages */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {messages.map((msg, i) => (
          <Box key={i} sx={{ display: 'flex', justifyContent: msg.align === 'right' ? 'flex-end' : 'flex-start' }}>
            <Box
              sx={{
                background: msg.bubble,
                borderRadius: msg.align === 'right' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                px: 1.5,
                py: 0.75,
                maxWidth: '80%',
              }}
            >
              <Typography sx={{ fontSize: '0.75rem', color: textColor, lineHeight: 1.4 }}>{msg.text}</Typography>
            </Box>
          </Box>
        ))}
      </Box>

      {/* Missed badge */}
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
        <Chip
          label="Missed pickup!"
          size="small"
          sx={{
            background: 'rgba(239,68,68,0.15)',
            color: '#EF4444',
            fontWeight: 700,
            fontSize: '0.65rem',
            border: '1px solid rgba(239,68,68,0.3)',
          }}
        />
      </Box>

      {/* Timestamp */}
      <Typography sx={{ fontSize: '0.6rem', color: timeColor, textAlign: 'center', mt: 1 }}>
        3 unread messages
      </Typography>
    </Box>
  );
};

// ─── BeforeAfter Section ────────────────────────────────────────────────────

interface BeforeAfterProps {
  isDarkMode: boolean;
  language: string;
}

const BeforeAfter: React.FC<BeforeAfterProps> = ({ isDarkMode, language }) => {
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.7)' : landingPalette.charcoalSecondary;

  return (
    <Box sx={{ backgroundColor: isDarkMode ? landingPalette.sectionA.dark : landingPalette.sectionA.light, py: { xs: 8, md: 10 } }}>
      <Container maxWidth="lg">
        {/* Section heading */}
        <MotionSection>
          <Typography
            variant="h3"
            sx={{
              textAlign: 'center',
              fontWeight: 700,
              mb: 1.5,
              color: textColor,
              fontSize: { xs: '1.5rem', md: '2rem' },
            }}
          >
            {language === 'zh'
              ? '给那些宁愿陪伴孩子、而非忙于安排的父母'
              : 'For parents who\'d rather be present than logistical.'}
          </Typography>

          {/* Loss aversion stat */}
          <Typography
            variant="body1"
            sx={{
              textAlign: 'center',
              color: subColor,
              mb: { xs: 5, md: 6 },
              maxWidth: 600,
              mx: 'auto',
            }}
          >
            {language === 'zh'
              ? '共同家长平均每周发送47条行程协调短信。Kivity一次全替你搞定。'
              : 'The average co-parent sends 47 logistics texts per week. Kivity replaces them all.'}
          </Typography>
        </MotionSection>

        {/* Two columns — slide in from opposite sides */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: { xs: 4, md: 6 },
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Before — slide in from left */}
          <MotionSection variants={slideInLeft}>
            <Box sx={{ maxWidth: { xs: '100%', md: 400 }, width: '100%' }}>
              <Typography
                sx={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#EF4444',
                  mb: 1.5,
                  textAlign: 'center',
                }}
              >
                {language === 'zh' ? '之前' : 'Before'}
              </Typography>
              <ChaoticChat isDarkMode={isDarkMode} />
            </Box>
          </MotionSection>

          {/* Arrow / divider */}
          <MotionSection variants={fadeIn}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2rem',
                color: isDarkMode ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.15)',
                transform: { xs: 'rotate(90deg)', md: 'none' },
              }}
            >
              &rarr;
            </Box>
          </MotionSection>

          {/* After — slide in from right */}
          <MotionSection variants={slideInRight}>
            <Box sx={{ maxWidth: { xs: '100%', md: 400 }, width: '100%' }}>
              <Typography
                sx={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#10B981',
                  mb: 1.5,
                  textAlign: 'center',
                }}
              >
                {language === 'zh' ? '之后' : 'After'}
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
                <DeviceMockup device="phone" isDarkMode>
                  <MiniCalendar />
                </DeviceMockup>
                <Chip
                  icon={<CheckCircleIcon sx={{ fontSize: 14, color: '#10B981 !important' }} />}
                  label={language === 'zh' ? '全部同步' : 'All synced'}
                  size="small"
                  sx={{
                    background: 'rgba(16,185,129,0.12)',
                    color: '#10B981',
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    border: '1px solid rgba(16,185,129,0.25)',
                  }}
                />
              </Box>
            </Box>
          </MotionSection>
        </Box>
      </Container>
    </Box>
  );
};

export default BeforeAfter;
