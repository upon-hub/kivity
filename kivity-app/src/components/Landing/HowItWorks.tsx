import React from 'react';
import { Box, Container, Typography, alpha } from '@mui/material';
import {
  ChildCare as ChildCareIcon,
  CalendarToday as CalendarTodayIcon,
  SyncAlt as SyncAltIcon,
} from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { MotionSection, motion, staggerContainer, fadeUp } from '../../utils/motion';

interface HowItWorksProps {
  isDarkMode: boolean;
  language: string;
}

const HowItWorks: React.FC<HowItWorksProps> = ({ isDarkMode, language }) => {
  const steps = [
    {
      icon: <ChildCareIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '添加孩子' : 'Add Your Children',
      desc: language === 'zh'
        ? '为每个孩子创建彩色编码的档案，以便快速识别。'
        : 'Create colour-coded profiles for each child for instant visual recognition.',
      color: '#3B82F6',
    },
    {
      icon: <CalendarTodayIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '安排活动' : 'Schedule Activities',
      desc: language === 'zh'
        ? '添加一次性或重复活动，并自动检测时间冲突。'
        : 'Add one-time or recurring activities with automatic conflict detection built in.',
      color: '#10B981',
    },
    {
      icon: <SyncAltIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '与共同家长同步' : 'Sync with Co-Parent',
      desc: language === 'zh'
        ? '邀请共同家长，两个家庭实时共享日程——无需额外沟通。'
        : 'Invite your co-parent and both households share the schedule in real time.',
      color: '#8B5CF6',
    },
  ];

  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary;

  return (
    <Box sx={{ backgroundColor: isDarkMode ? landingPalette.sectionB.dark : landingPalette.sectionB.light, py: { xs: 7, md: 8 } }}>
      <Container maxWidth="lg">
        <MotionSection>
          <Typography
            variant="h2"
            sx={{ textAlign: 'center', fontWeight: 700, mb: 1, color: textColor }}
          >
            {language === 'zh' ? '如何使用' : 'How It Works'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: subColor, mb: 5 }}
          >
            {language === 'zh' ? '三步开始，几分钟内搞定。' : 'Three steps. Up and running in minutes.'}
          </Typography>
        </MotionSection>

        <MotionSection variants={staggerContainer(0.15)}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 3,
            }}
          >
            {steps.map((step, i) => (
              <motion.div key={i} variants={fadeUp}>
                <Box sx={{ textAlign: 'center', px: 2 }}>
                  <Box
                    sx={{
                      width: 72,
                      height: 72,
                      borderRadius: '50%',
                      background: alpha(step.color, 0.12),
                      border: `2px solid ${alpha(step.color, 0.3)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                      color: step.color,
                    }}
                  >
                    {step.icon}
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: textColor }}>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: subColor, lineHeight: 1.6 }}>
                    {step.desc}
                  </Typography>
                </Box>
              </motion.div>
            ))}
          </Box>
        </MotionSection>
      </Container>
    </Box>
  );
};

export default HowItWorks;
