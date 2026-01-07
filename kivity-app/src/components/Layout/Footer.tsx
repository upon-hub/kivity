import React from 'react';
import { Box, Container, Typography, Stack, Link, useTheme, alpha, useMediaQuery } from '@mui/material';
import { useThemeContext } from '../../contexts/ThemeContext';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../Logo';

const Footer: React.FC = () => {
  const theme = useTheme();
  const { darkMode } = useThemeContext();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Box
      component="footer"
      sx={{
        width: '100%',
        py: { xs: 3, md: 4 },
        px: { xs: 2, md: 0 },
        mt: 'auto',
        borderTop: `1px solid ${alpha(darkMode ? '#FFFFFF' : '#000000', 0.1)}`,
        backgroundColor: darkMode ? alpha('#000000', 0.2) : alpha('#f5f5f5', 0.5),
      }}
    >
      <Container maxWidth="xl">
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 3, md: 4 }}
          justifyContent="space-between"
          alignItems={{ xs: 'center', md: 'flex-start' }}
          sx={{ textAlign: { xs: 'center', md: 'left' } }}
        >
          {/* Logo and Tagline */}
          <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 auto' }, minWidth: { md: 200 } }}>
            <Box sx={{ display: 'flex', justifyContent: { xs: 'center', md: 'flex-start' }, mb: 1 }}>
              <Logo variant="small" showText={true} />
            </Box>
            <Typography
              variant="caption"
              sx={{
                color: darkMode ? alpha('#FFFFFF', 0.6) : alpha('#000000', 0.6),
                fontSize: '0.75rem',
                display: 'block',
              }}
            >
              Making family life easier, one schedule at a time.
            </Typography>
          </Box>

          {/* Quick Links */}
          <Stack
            direction={{ xs: 'row', md: 'column' }}
            spacing={{ xs: 2, md: 1 }}
            sx={{
              flex: { xs: '1 1 100%', md: '0 0 auto' },
              justifyContent: { xs: 'center', md: 'flex-start' },
              flexWrap: 'wrap',
            }}
          >
            <Link
              component={RouterLink}
              to="/about"
              sx={{
                color: darkMode ? alpha('#FFFFFF', 0.7) : alpha('#000000', 0.7),
                textDecoration: 'none',
                fontSize: '0.875rem',
                '&:hover': {
                  color: '#06B6D4',
                },
              }}
            >
              About
            </Link>
            <Link
              component={RouterLink}
              to="/privacy"
              sx={{
                color: darkMode ? alpha('#FFFFFF', 0.7) : alpha('#000000', 0.7),
                textDecoration: 'none',
                fontSize: '0.875rem',
                '&:hover': {
                  color: '#06B6D4',
                },
              }}
            >
              Privacy
            </Link>
            <Link
              component={RouterLink}
              to="/terms"
              sx={{
                color: darkMode ? alpha('#FFFFFF', 0.7) : alpha('#000000', 0.7),
                textDecoration: 'none',
                fontSize: '0.875rem',
                '&:hover': {
                  color: '#06B6D4',
                },
              }}
            >
              Terms
            </Link>
            <Link
              href="mailto:support@kivity.app"
              sx={{
                color: darkMode ? alpha('#FFFFFF', 0.7) : alpha('#000000', 0.7),
                textDecoration: 'none',
                fontSize: '0.875rem',
                '&:hover': {
                  color: '#06B6D4',
                },
              }}
            >
              Support
            </Link>
          </Stack>

          {/* Copyright */}
          <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 auto' }, minWidth: { md: 200 } }}>
            <Typography
              variant="caption"
              sx={{
                color: darkMode ? alpha('#FFFFFF', 0.5) : alpha('#000000', 0.5),
                fontSize: '0.75rem',
                display: 'block',
                textAlign: { xs: 'center', md: 'right' },
              }}
            >
              © {new Date().getFullYear()} Kivity
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: darkMode ? alpha('#FFFFFF', 0.4) : alpha('#000000', 0.4),
                fontSize: '0.7rem',
                display: 'block',
                textAlign: { xs: 'center', md: 'right' },
                mt: 0.5,
              }}
            >
              v 1.10.9
            </Typography>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
};

export default Footer; 
