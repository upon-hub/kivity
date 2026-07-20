import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import { landingPalette } from './landingPalette';
import { MotionSection, fadeUp } from '../../utils/motion';

interface PurposeProps {
  isDarkMode: boolean;
  language: string;
}

/**
 * Plain statement of what Kivity is and why it exists. Deliberately free of
 * marketing claims — no ratings, no statistics, no testimonials.
 */
const Purpose: React.FC<PurposeProps> = ({ isDarkMode, language }) => {
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.7)' : landingPalette.charcoalSecondary;

  return (
    <Box
      sx={{
        backgroundColor: isDarkMode ? landingPalette.sectionA.dark : landingPalette.sectionA.light,
        py: { xs: 7, md: 8 },
        borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}`,
      }}
    >
      <Container maxWidth="md">
        <MotionSection variants={fadeUp}>
          <Typography
            variant="h2"
            sx={{ textAlign: 'center', fontWeight: 700, mb: 2.5, color: textColor }}
          >
            {language === 'zh' ? 'Kivity 是什么' : 'What Kivity is'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: subColor, lineHeight: 1.8, mb: 2 }}
          >
            {language === 'zh'
              ? 'Kivity 是一个家庭活动管理工具：把所有孩子的课程、训练和约定放进一个共享日历，按孩子颜色区分，自动提示时间冲突，并可与共同抚养的另一方实时同步。'
              : 'Kivity is a family activity manager: it puts all your children\'s lessons, practices and appointments into one shared calendar, colour-coded per child, with conflict warnings and real-time sync between co-parents.'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: subColor, lineHeight: 1.8 }}
          >
            {language === 'zh'
              ? '我们做这个网站的目的很简单：让分处两个家庭（或一个忙碌家庭）的家长不必再靠群聊和截图来对日程。核心功能免费，没有广告，也不出售您的数据。'
              : 'It exists for one simple reason: parents across two households — or one busy one — shouldn\'t have to coordinate schedules through group chats and screenshots. The core features are free, there are no ads, and your data is not sold.'}
          </Typography>
        </MotionSection>
      </Container>
    </Box>
  );
};

export default Purpose;
