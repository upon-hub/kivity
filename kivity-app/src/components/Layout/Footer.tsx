import React from 'react';
import {
  Box,
  Container,
  Typography,
  Stack,
  Link,
  useTheme,
  Divider,
  Grid,
  Chip,
} from '@mui/material';
import { useThemeContext } from '../../contexts/ThemeContext';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Logo from '../Logo';

const Footer: React.FC = () => {
  const theme = useTheme();
  const { darkMode } = useThemeContext();
  const navigate = useNavigate();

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
        color: darkMode ? '#94a3b8' : '#64748b',
      }}
    >
      <Container maxWidth="xl">
        {/* Main columns grid — 3-col desktop, stacked on mobile */}
        <Grid container spacing={4}>
          {/* Column 1: Logo and Tagline */}
          <Grid item xs={12} sm={4}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: { xs: 'center', sm: 'flex-start' },
                gap: 1,
              }}
            >
              <Logo variant="small" showText={true} />
              <Typography
                variant="body2"
                sx={{
                  mt: 1,
                  color: 'inherit',
                  maxWidth: '300px',
                  textAlign: { xs: 'center', sm: 'left' },
                }}
              >
                Making family life easier, one app at a time.
              </Typography>
            </Box>
          </Grid>

          {/* Column 2: Company + Legal */}
          <Grid item xs={12} sm={4}>
            <Stack
              direction="row"
              spacing={4}
              sx={{
                justifyContent: { xs: 'center', sm: 'flex-start' },
                flexWrap: 'wrap',
                gap: 2,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  alignItems: { xs: 'center', sm: 'flex-start' },
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{ color: darkMode ? '#fff' : '#0f172a', fontWeight: 600 }}
                >
                  Company
                </Typography>
                <Link component={RouterLink} to="/about" color="inherit" underline="hover">
                  About
                </Link>
                <Link href="mailto:support@kivity.app" color="inherit" underline="hover">
                  Contact
                </Link>
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  alignItems: { xs: 'center', sm: 'flex-start' },
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{ color: darkMode ? '#fff' : '#0f172a', fontWeight: 600 }}
                >
                  Legal
                </Typography>
                <Link component={RouterLink} to="/privacy" color="inherit" underline="hover">
                  Privacy
                </Link>
                <Link component={RouterLink} to="/terms" color="inherit" underline="hover">
                  Terms
                </Link>
              </Box>
            </Stack>
          </Grid>

          {/* Column 3: App links */}
          <Grid item xs={12} sm={4}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                alignItems: { xs: 'center', sm: 'flex-start' },
              }}
            >
              <Typography
                variant="subtitle2"
                sx={{ color: darkMode ? '#fff' : '#0f172a', fontWeight: 600 }}
              >
                App
              </Typography>
              <Link component={RouterLink} to="/dashboard" color="inherit" underline="hover">
                Dashboard
              </Link>
              <Link component={RouterLink} to="/activities" color="inherit" underline="hover">
                Activities
              </Link>
              <Link component={RouterLink} to="/calendar" color="inherit" underline="hover">
                Calendar
              </Link>
            </Box>
          </Grid>
        </Grid>

        {/* Co-parent CTA */}
        <Box
          onClick={() => navigate('/co-parent')}
          sx={{
            mt: 3,
            py: 1.5,
            px: 2,
            borderRadius: '8px',
            border: `1px solid ${darkMode ? '#1e293b' : '#e2e8f0'}`,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            color: theme.palette.primary.main,
            fontWeight: 500,
            fontSize: '0.875rem',
            transition: 'background-color 0.15s ease',
            '&:hover': {
              backgroundColor: darkMode
                ? 'rgba(255,255,255,0.04)'
                : 'rgba(0,0,0,0.03)',
            },
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate('/co-parent');
            }
          }}
        >
          Family coordination made easy — invite your co-parent →
        </Box>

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
          <Chip
            label="v1.10.9"
            size="small"
            variant="outlined"
            sx={{
              fontSize: '0.7rem',
              height: 22,
              borderColor: darkMode ? '#334155' : '#cbd5e1',
              color: 'inherit',
              '& .MuiChip-label': {
                px: 1,
              },
            }}
          />
        </Stack>
      </Container>
    </Box>
  );
};

export default Footer;
