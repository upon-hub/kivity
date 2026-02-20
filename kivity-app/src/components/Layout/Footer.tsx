import React from 'react';
import { Box, Container, Typography, Stack, Link, useTheme, alpha, useMediaQuery, Divider } from '@mui/material';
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
        py: 4,
        px: { xs: 2, md: 4 },
        mt: 'auto',
        backgroundColor: darkMode ? '#0f172a' : '#f8fafc',
        borderTop: `1px solid ${darkMode ? '#1e293b' : '#e2e8f0'}`,
        color: darkMode ? '#94a3b8' : '#64748b'
      }}
    >
      <Container maxWidth="xl">
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 4, md: 0 }}
          justifyContent="space-between"
          alignItems={{ xs: 'center', md: 'flex-start' }}
        >
          {/* Logo and Tagline */}
          <Box sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: { xs: 'center', md: 'flex-start' },
            gap: 1
          }}>
            <Logo variant="small" showText={true} />
            <Typography variant="body2" sx={{ mt: 1, color: 'inherit', maxWidth: '300px', textAlign: { xs: 'center', md: 'left' } }}>
              Making family life easier, one app at a time.
            </Typography>
          </Box>

          {/* Quick Links */}
          <Stack
            direction="row"
            spacing={4}
            sx={{
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 2
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: { xs: 'center', md: 'flex-start' } }}>
              <Typography variant="subtitle2" sx={{ color: darkMode ? '#fff' : '#0f172a', fontWeight: 600 }}>
                Company
              </Typography>
              <Link component={RouterLink} to="/about" color="inherit" underline="hover">About</Link>
              <Link href="mailto:support@kivity.app" color="inherit" underline="hover">Contact</Link>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: { xs: 'center', md: 'flex-start' } }}>
              <Typography variant="subtitle2" sx={{ color: darkMode ? '#fff' : '#0f172a', fontWeight: 600 }}>
                Legal
              </Typography>
              <Link component={RouterLink} to="/privacy" color="inherit" underline="hover">Privacy</Link>
              <Link component={RouterLink} to="/terms" color="inherit" underline="hover">Terms</Link>
            </Box>
          </Stack>
        </Stack>

        <Divider sx={{ my: 4, borderColor: darkMode ? '#1e293b' : '#e2e8f0' }} />

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems="center"
          spacing={2}
        >
          <Typography variant="caption" color="inherit">
            © {new Date().getFullYear()} Kivity. All rights reserved.
          </Typography>
          <Typography variant="caption" color="inherit">
            v1.10.9
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
};

export default Footer; 
