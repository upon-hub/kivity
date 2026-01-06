import React from 'react';
import { Box, Container, Typography, useTheme, alpha } from '@mui/material';
import { useThemeContext } from '../../contexts/ThemeContext';
import Logo from '../Logo';

const Footer: React.FC = () => {
  const theme = useTheme();
  const { darkMode } = useThemeContext();

  return (
    <Container maxWidth="lg" sx={{ mb: 4 }}>
      <Box
        component="footer"
        sx={{
          background: 'transparent',
          borderRadius: '20px',
          p: { xs: 3, md: 4 },
          border: `1px solid ${alpha(darkMode ? '#FFFFFF' : '#000000', 0.1)}`,
        }}
      >
        {/* Single centered brand section */}
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <Logo variant="large" showText={true} />
          </Box>
          <Typography 
            variant="body2" 
            sx={{ 
              color: darkMode ? alpha('#FFFFFF', 0.8) : alpha('#000000', 0.7),
              maxWidth: '400px',
              mx: 'auto',
              lineHeight: 1.6,
              mb: 1,
            }}
          >
            Making family life easier, one schedule at a time. Transform chaos into harmony with smart parenting tools.
          </Typography>
          <Typography 
            variant="caption" 
            sx={{ 
              color: darkMode ? alpha('#FFFFFF', 0.5) : alpha('#000000', 0.45),
              display: 'block',
            }}
          >
            v 1.10.9 - Built with ❤️ for families everywhere
          </Typography>
        </Box>

        {/* Copyright Section */}
        <Box 
          sx={{ 
            pt: 2, 
            borderTop: `1px solid ${alpha(darkMode ? '#FFFFFF' : '#000000', 0.15)}`,
            textAlign: 'center',
          }}
        >
          <Typography 
            variant="body2" 
            sx={{ 
              color: darkMode ? alpha('#FFFFFF', 0.5) : alpha('#000000', 0.45),
              fontSize: '0.8rem',
            }}
          >
            © {new Date().getFullYear()} Kivity - Child Activity Manager. All rights reserved.
          </Typography>
        </Box>
      </Box>
    </Container>
  );
};

export default Footer; 
