import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Paper,
  Stack,
  Divider,
  useTheme,
  useMediaQuery,
  Avatar,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  AccessTime as TimeIcon,
  Notifications as NotificationsIcon,
  People as PeopleIcon,
  FormatPaint as PaintIcon,
  CheckCircleOutline as CheckIcon,
  School as SchoolIcon,
  DirectionsCar as CarIcon,
  SportsSoccer as SportsIcon,
  MusicNote as MusicIcon,
  Devices as DevicesIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';

// Mock testimonials
const testimonials = [
  {
    name: "Sarah J.",
    role: "Parent of 2",
    avatar: "",
    quote: "Kivity has been a lifesaver for our family schedule. No more forgotten soccer practices or double-booked piano lessons!"
  },
  {
    name: "Michael T.",
    role: "Busy Dad",
    avatar: "",
    quote: "The color-coding feature helps me instantly know which child needs to be where. Great for co-parenting coordination too."
  },
  {
    name: "Amanda L.",
    role: "Working Mom",
    avatar: "",
    quote: "I love how I can share specific activities with grandparents who help with pickups. Makes everyone's life easier!"
  }
];

const features = [
  { 
    icon: <CalendarIcon fontSize="large" color="primary" />,
    title: "Visual Calendar",
    description: "See all activities in daily, weekly, or monthly views with clear color-coding by child."
  },
  { 
    icon: <PeopleIcon fontSize="large" color="primary" />,
    title: "Co-Parent Sharing",
    description: "Seamlessly coordinate schedules with other parents and caregivers in real-time."
  },
  { 
    icon: <NotificationsIcon fontSize="large" color="primary" />,
    title: "Smart Reminders",
    description: "Never miss an activity with timely notifications and schedule alerts."
  },
  { 
    icon: <TimeIcon fontSize="large" color="primary" />,
    title: "Conflict Detection",
    description: "Automatically identify and resolve scheduling conflicts before they happen."
  },
  { 
    icon: <PaintIcon fontSize="large" color="primary" />,
    title: "Color Coding",
    description: "Instantly recognize which activities belong to which child with custom colors."
  },
  { 
    icon: <DevicesIcon fontSize="large" color="primary" />,
    title: "Works Offline",
    description: "Access your schedule anytime, even without internet connection."
  }
];

const activities = [
  { icon: <SportsIcon />, label: "Sports" },
  { icon: <MusicIcon />, label: "Music" },
  { icon: <SchoolIcon />, label: "Tutoring" },
  { icon: <CarIcon />, label: "Transportation" },
];

const LandingPage: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isMedium = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      {/* Hero section */}
      <Box 
        sx={{
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          py: { xs: 6, md: 10 },
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={7}>
              <Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
                <Box sx={{ display: 'flex', justifyContent: { xs: 'center', md: 'flex-start' }, mb: 4 }}>
                  <Logo variant="large" color="#fff" />
                </Box>
                <Typography 
                  variant="h2" 
                  component="h1" 
                  gutterBottom
                  sx={{ 
                    fontWeight: 'bold',
                    fontSize: { xs: '2.5rem', sm: '3rem', md: '3.5rem' } 
                  }}
                >
                  Simplify After-School Activities
                </Typography>
                <Typography 
                  variant="h5" 
                  sx={{ mb: 4, opacity: 0.9 }}
                >
                  Manage your children's schedules, coordinate with co-parents, and never miss an activity again.
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, justifyContent: { xs: 'center', md: 'flex-start' } }}>
                  <Button 
                    component={RouterLink} 
                    to="/register" 
                    variant="contained" 
                    size="large"
                    color="secondary"
                    endIcon={<ChevronRightIcon />}
                    sx={{ 
                      fontWeight: 'bold', 
                      fontSize: '1.1rem',
                      py: 1.5,
                      px: 3
                    }}
                  >
                    Get Started Free
                  </Button>
                  <Button 
                    component={RouterLink} 
                    to="/login" 
                    variant="outlined" 
                    size="large"
                    sx={{ 
                      fontWeight: 'bold',
                      color: 'white',
                      borderColor: 'white',
                      '&:hover': {
                        borderColor: 'white',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)'
                      }
                    }}
                  >
                    Sign In
                  </Button>
                </Box>
              </Box>
            </Grid>
            <Grid item xs={12} md={5} sx={{ display: { xs: 'none', md: 'block' } }}>
              <Box 
                sx={{ 
                  height: 400, 
                  bgcolor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 3
                }}
              >
                <CalendarIcon sx={{ fontSize: 200, opacity: 0.8 }} />
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features section */}
      <Container sx={{ py: 8 }}>
        <Typography 
          variant="h4" 
          component="h2" 
          align="center" 
          gutterBottom
          sx={{ fontWeight: 'bold', mb: 6 }}
        >
          Key Features
        </Typography>
        
        <Grid container spacing={4}>
          <Grid item xs={12} sm={6} md={4}>
            <Paper 
              elevation={2} 
              sx={{ 
                p: 3, 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                borderRadius: 2,
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-5px)'
                }
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                <CalendarIcon color="primary" sx={{ fontSize: 60 }} />
              </Box>
              <Typography variant="h5" component="h3" align="center" gutterBottom>
                Activity Scheduling
              </Typography>
              <Typography align="center" color="text.secondary">
                Create and manage activity schedules for each child with color-coding and recurring events.
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={4}>
            <Paper 
              elevation={2} 
              sx={{ 
                p: 3, 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                borderRadius: 2,
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-5px)'
                }
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                <NotificationsIcon color="primary" sx={{ fontSize: 60 }} />
              </Box>
              <Typography variant="h5" component="h3" align="center" gutterBottom>
                Reminders & Alerts
              </Typography>
              <Typography align="center" color="text.secondary">
                Never miss an activity with timely reminders and real-time alerts for schedule changes.
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={4}>
            <Paper 
              elevation={2} 
              sx={{ 
                p: 3, 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                borderRadius: 2,
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-5px)'
                }
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                <PeopleIcon color="primary" sx={{ fontSize: 60 }} />
              </Box>
              <Typography variant="h5" component="h3" align="center" gutterBottom>
                Co-Parent Coordination
              </Typography>
              <Typography align="center" color="text.secondary">
                Seamlessly share and coordinate schedules with co-parents and caregivers (Premium).
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Container>

      {/* Call to action */}
      <Box sx={{ bgcolor: 'primary.light', py: 8 }}>
        <Container>
          <Grid container justifyContent="center">
            <Grid item xs={12} md={10} lg={8}>
              <Paper 
                elevation={3} 
                sx={{ 
                  p: 4,
                  textAlign: 'center',
                  borderRadius: 2
                }}
              >
                <Typography variant="h4" component="h2" gutterBottom sx={{ fontWeight: 'bold' }}>
                  Ready to Simplify Your Family's Schedule?
                </Typography>
                <Typography variant="subtitle1" sx={{ mb: 4 }}>
                  Join thousands of parents who are reducing stress and staying organized with Kivity.
                </Typography>
                <Button 
                  component={RouterLink} 
                  to="/register" 
                  variant="contained" 
                  color="primary"
                  size="large"
                  sx={{ 
                    py: 1.5, 
                    px: 4,
                    fontWeight: 'bold'
                  }}
                >
                  Create Your Free Account
                </Button>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ bgcolor: 'background.paper', py: 4, borderTop: 1, borderColor: 'divider' }}>
        <Container>
          <Grid container spacing={2} justifyContent="space-between">
            <Grid item xs={12} sm={6}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Logo variant="small" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                © {new Date().getFullYear()} Kivity App. All rights reserved.
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' }, mt: { xs: 2, sm: 0 } }}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button component={RouterLink} to="/terms" color="inherit" size="small">
                  Terms of Service
                </Button>
                <Button component={RouterLink} to="/privacy" color="inherit" size="small">
                  Privacy Policy
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>
    </Box>
  );
};

export default LandingPage; 