import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import {
  Security as SecurityIcon,
  VisibilityOff as VisibilityOffIcon,
  Devices as DevicesIcon,
} from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { MotionSection, motion, staggerContainer, fadeUp } from '../../utils/motion';

interface TrustSectionProps {
  isDarkMode: boolean;
  language: string;
}

const TrustSection: React.FC<TrustSectionProps> = ({ isDarkMode, language }) => {
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary;

  const trustSignals = [
    {
      icon: <SecurityIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '您的数据受到保护' : 'Your Data is Protected',
      desc: language === 'zh'
        ? '传输全程加密（HTTPS），数据库启用行级安全策略。您的家庭信息不会被分享或出售。'
        : 'Encrypted in transit (HTTPS) with database row-level security. Your family data is never shared or sold.',
      color: '#3B82F6',
    },
    {
      icon: <VisibilityOffIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '无广告' : 'No Ads',
      desc: language === 'zh'
        ? '我们不投放广告，也不将您的数据用于广告或出售。'
        : 'No ads. Your data is never used for advertising or sold to anyone.',
      color: '#10B981',
    },
    {
      icon: <DevicesIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '任何浏览器可用' : 'Works in Any Browser',
      desc: language === 'zh'
        ? '手机、平板、电脑的浏览器均可使用，并支持安装为PWA应用。一个账户，全设备同步。'
        : 'Use it in the browser on phone, tablet or desktop, or install it as a PWA. One account, synced everywhere.',
      color: '#8B5CF6',
    },
  ];

  return (
    <Box sx={{ backgroundColor: isDarkMode ? landingPalette.sectionB.dark : landingPalette.sectionB.light, py: { xs: 6, md: 6 } }}>
      <Container maxWidth="lg">
        <MotionSection variants={staggerContainer(0.1)}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 4,
            }}
          >
            {trustSignals.map((signal, i) => (
              <motion.div key={i} variants={fadeUp}>
                <Box sx={{ textAlign: 'center' }}>
                  <Box sx={{ color: signal.color, mb: 1.5 }}>
                    {signal.icon}
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, color: textColor }}>
                    {signal.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: subColor, lineHeight: 1.6 }}>
                    {signal.desc}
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

export default TrustSection;
