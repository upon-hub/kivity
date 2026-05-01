import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import {
  Star as StarIcon,
  Devices as DevicesIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { MotionSection, fadeIn } from '../../utils/motion';

interface SocialProofStripProps {
  isDarkMode: boolean;
  language: string;
}

const SocialProofStrip: React.FC<SocialProofStripProps> = ({ isDarkMode, language }) => (
  <MotionSection variants={fadeIn}>
    <Box
      sx={{
        backgroundColor: isDarkMode ? landingPalette.sectionA.dark : '#F5F0EB',
        py: { xs: 2.5, md: 3 },
        borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}`,
        borderBottom: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}`,
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: { xs: 2, sm: 4, md: 6 },
            flexWrap: 'wrap',
          }}
        >
          {/* Stars + trust text */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <StarIcon key={i} sx={{ color: '#FBBF24', fontSize: 14 }} />
            ))}
            <Typography
              variant="body2"
              sx={{
                color: isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary,
                fontWeight: 600,
                fontSize: '0.8rem',
                ml: 0.5,
              }}
            >
              {language === 'zh' ? '受到新西兰、澳大利亚及更多地区家庭的信赖' : 'Trusted by families in NZ, AU & beyond'}
            </Typography>
          </Box>

          {/* Divider dot */}
          <Box sx={{ width: 4, height: 4, borderRadius: '50%', background: isDarkMode ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)', display: { xs: 'none', sm: 'block' } }} />

          {/* Multi-platform */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <DevicesIcon sx={{ fontSize: 16, color: isDarkMode ? 'rgba(255,255,255,0.5)' : '#64748b' }} />
            <Typography
              variant="body2"
              sx={{
                color: isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary,
                fontWeight: 600,
                fontSize: '0.8rem',
              }}
            >
              {language === 'zh' ? '支持 iOS、Android、Web' : 'Works on iOS, Android & Web'}
            </Typography>
          </Box>

          {/* Divider dot */}
          <Box sx={{ width: 4, height: 4, borderRadius: '50%', background: isDarkMode ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)', display: { xs: 'none', sm: 'block' } }} />

          {/* Zero ads */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <VisibilityOffIcon sx={{ fontSize: 16, color: isDarkMode ? 'rgba(255,255,255,0.5)' : '#64748b' }} />
            <Typography
              variant="body2"
              sx={{
                color: isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary,
                fontWeight: 600,
                fontSize: '0.8rem',
              }}
            >
              {language === 'zh' ? '零广告。永远' : 'Zero ads. Ever.'}
            </Typography>
          </Box>
        </Box>
      </Container>
    </Box>
  </MotionSection>
);

export default SocialProofStrip;
