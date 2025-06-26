import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Typography,
  Grid,
  Paper,
  useTheme,
  useMediaQuery,
  alpha,
  Card,
  CardContent,
  Chip,
} from '@mui/material';
import { glassmorphismStyles, backgroundPatterns, animations } from '../styles/glassmorphism';
import {
  CalendarMonth as CalendarIcon,
  AccessTime as TimeIcon,
  Notifications as NotificationsIcon,
  People as PeopleIcon,
  FormatPaint as PaintIcon,
  School as SchoolIcon,
  DirectionsCar as CarIcon,
  SportsSoccer as SportsIcon,
  MusicNote as MusicIcon,
  Devices as DevicesIcon,
  ChevronRight as ChevronRightIcon,
  Warning as WarningIcon,
  Schedule as ScheduleIcon,
  EventBusy as EventBusyIcon,
  Mood as MoodIcon,
  MoodBad as MoodBadIcon,
  CheckCircle as CheckCircleIcon,
  Star as StarIcon,
  Groups as GroupsIcon,
  Sync as SyncIcon,
  ChildCare as ChildCareIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';

// Pain points that parents face
const painPoints = [
  {
    icon: <MoodBadIcon fontSize="large" sx={{ color: '#EF4444' }} />,
    title: "Constant Stress & Frustration",
    description: "Juggling multiple schedules, forgetting activities, and dealing with last-minute conflicts creates overwhelming stress for busy parents.",
    visual: "😰"
  },
  {
    icon: <ScheduleIcon fontSize="large" sx={{ color: '#F59E0B' }} />,
    title: "Lost Track of Time",
    description: "Missing pickup times, arriving late to activities, and double-booking creates chaos and disappoints children.",
    visual: "⏰"
  },
  {
    icon: <EventBusyIcon fontSize="large" sx={{ color: '#DC2626' }} />,
    title: "Last-Minute Changes",
    description: "Schedule changes, cancellations, and emergency adjustments leave families scrambling and unprepared.",
    visual: "🚨"
  }
];

// Solutions that Kivity provides
const solutions = [
  {
    icon: <MoodIcon fontSize="large" sx={{ color: '#10B981' }} />,
    title: "Peace of Mind",
    description: "Automated reminders, conflict detection, and shared calendars eliminate stress and keep everyone informed.",
    visual: "😌"
  },
  {
    icon: <NotificationsIcon fontSize="large" sx={{ color: '#06B6D4' }} />,
    title: "Never Miss Again",
    description: "Smart notifications, calendar sync, and visual schedules ensure you're always on time and prepared.",
    visual: "🔔"
  },
  {
    icon: <CheckCircleIcon fontSize="large" sx={{ color: '#8B5CF6' }} />,
    title: "Seamless Coordination",
    description: "Real-time updates, co-parent sharing, and instant notifications keep everyone in sync automatically.",
    visual: "✅"
  }
];

// Feature items for the modern web3.0 look
const features = [
  { 
    icon: <CalendarIcon fontSize="large" sx={{ color: '#06B6D4' }} />,
    title: "Visual Calendar",
    description: "See all activities in daily, weekly, or monthly views with clear color-coding by child.",
    benefit: "No more confusion about who goes where when"
  },
  { 
    icon: <PeopleIcon fontSize="large" sx={{ color: '#3B82F6' }} />,
    title: "Co-Parent Sharing",
    description: "Seamlessly coordinate schedules with other parents and caregivers in real-time.",
    benefit: "Everyone stays informed automatically"
  },
  { 
    icon: <NotificationsIcon fontSize="large" sx={{ color: '#F472B6' }} />,
    title: "Smart Reminders",
    description: "Never miss an activity with timely notifications and schedule alerts.",
    benefit: "Arrive prepared and on time, every time"
  },
  { 
    icon: <TimeIcon fontSize="large" sx={{ color: '#A855F7' }} />,
    title: "Conflict Detection",
    description: "Automatically identify and resolve scheduling conflicts before they happen.",
    benefit: "Prevent double-booking disasters"
  },
  { 
    icon: <PaintIcon fontSize="large" sx={{ color: '#06B6D4' }} />,
    title: "Color Coding",
    description: "Instantly recognize which activities belong to which child with custom colors.",
    benefit: "Quick visual organization at a glance"
  },
  { 
    icon: <DevicesIcon fontSize="large" sx={{ color: '#3B82F6' }} />,
    title: "Works Offline",
    description: "Access your schedule anytime, even without internet connection.",
    benefit: "Always have your schedule available"
  }
];

const activities = [
  { icon: <SportsIcon sx={{ color: '#06B6D4' }} />, label: "Sports" },
  { icon: <MusicIcon sx={{ color: '#F472B6' }} />, label: "Music" },
  { icon: <SchoolIcon sx={{ color: '#3B82F6' }} />, label: "Tutoring" },
  { icon: <CarIcon sx={{ color: '#A855F7' }} />, label: "Transportation" },
];

const LandingPage: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isMedium = useMediaQuery(theme.breakpoints.down('md'));
  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <Box sx={{ 
      ...backgroundPatterns.meshGradient(theme),
      minHeight: '100vh',
      color: isDarkMode ? '#FFFFFF' : '#1D1D1F',
      position: 'relative',
      overflowX: 'hidden',
    }}>
      {/* Animated background overlay */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          ...backgroundPatterns.animatedGradient(theme),
          opacity: 0.1,
          zIndex: 0,
        }}
      />
      
      {/* Hero section with glassmorphism */}
      <Box 
        sx={{
          position: 'relative',
          zIndex: 1,
          py: { xs: 8, md: 12 },
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
          <Grid container spacing={6} alignItems="center" sx={{ minHeight: '80vh' }}>
            <Grid item xs={12} md={7}>
              <Box 
                sx={{ 
                  textAlign: { xs: 'center', md: 'left' },
                  ...animations.slideUp,
                }}
              >
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: { xs: 'center', md: 'flex-start' }, 
                  mb: 5,
                  ...animations.float,
                }}>
                  <Logo variant="large" color={isDarkMode ? "#0A84FF" : "#007AFF"} />
                </Box>
                <Typography 
                  variant="h1" 
                  component="h1" 
                  gutterBottom
                  sx={{ 
                    fontWeight: 700,
                    fontSize: { xs: '3rem', sm: '3.5rem', md: '4rem', lg: '4.5rem' },
                    lineHeight: 1.1,
                    letterSpacing: '-0.02em',
                    background: isDarkMode 
                      ? 'linear-gradient(135deg, #0A84FF 0%, #64D2FF 50%, #30D158 100%)'
                      : 'linear-gradient(135deg, #007AFF 0%, #5AC8FA 50%, #34C759 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    textFillColor: 'transparent',
                    mb: 3,
                    ...animations.scaleIn,
                  }}
                >
                  Stop the After-School Chaos
                </Typography>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    mb: 3, 
                    opacity: 0.85,
                    fontWeight: 400,
                    lineHeight: 1.4,
                    color: isDarkMode ? '#EBEBF5' : '#86868B',
                    maxWidth: '600px',
                    mx: { xs: 'auto', md: 0 },
                  }}
                >
                  Turn scheduling stress into seamless coordination. Never miss an activity, forget a pickup, or deal with last-minute chaos again.
                </Typography>
                                <Typography 
                  variant="body1" 
                  sx={{ 
                    mb: 5,
                    opacity: 0.75,
                    fontSize: '1.1rem',
                    lineHeight: 1.6,
                    maxWidth: '500px',
                    mx: { xs: 'auto', md: 0 },
                    color: isDarkMode ? '#EAEAEA' : '#666666'
                  }}
                >
                  Join thousands of parents who've transformed their family scheduling from overwhelming to effortless.
                </Typography>
                <Box sx={{ 
                  display: 'flex', 
                  flexDirection: { xs: 'column', sm: 'row' }, 
                  gap: 3, 
                  justifyContent: { xs: 'center', md: 'flex-start' },
                  alignItems: { xs: 'center', sm: 'flex-start' },
                  mt: 2,
                }}>
                  <Button 
                    component={RouterLink} 
                    to="/register" 
                    variant="contained" 
                    size="large"
                    endIcon={<ChevronRightIcon />}
                    sx={{ 
                      fontWeight: 600, 
                      fontSize: '1.1rem',
                      py: 2,
                      px: 6,
                      minWidth: '220px',
                      textTransform: 'none',
                      background: isDarkMode
                        ? 'linear-gradient(135deg, #0A84FF 0%, #64D2FF 100%)'
                        : 'linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%)',
                      boxShadow: isDarkMode
                        ? '0 8px 32px rgba(10, 132, 255, 0.4)'
                        : '0 8px 32px rgba(0, 122, 255, 0.4)',
                      backdropFilter: 'blur(20px)',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: isDarkMode
                          ? '0 12px 48px rgba(10, 132, 255, 0.6)'
                          : '0 12px 48px rgba(0, 122, 255, 0.6)',
                        background: isDarkMode
                          ? 'linear-gradient(135deg, #0066CC 0%, #0A84FF 100%)'
                          : 'linear-gradient(135deg, #0056CC 0%, #007AFF 100%)',
                      },
                      '&:active': {
                        transform: 'translateY(-2px)',
                      },
                      transition: 'all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                      ...animations.pulseGlow(theme),
                    }}
                  >
                    Start Free Today
                  </Button>
                  <Button 
                    component={RouterLink} 
                    to="/login" 
                    variant="outlined" 
                    size="large"
                    sx={{ 
                      fontWeight: 500,
                      fontSize: '1.1rem',
                      py: 2,
                      px: 6,
                      minWidth: '180px',
                      textTransform: 'none',
                      ...glassmorphismStyles.interactive(theme),
                      border: `2px solid ${isDarkMode ? 'rgba(10, 132, 255, 0.3)' : 'rgba(0, 122, 255, 0.3)'}`,
                      color: isDarkMode ? '#0A84FF' : '#007AFF',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        border: `2px solid ${isDarkMode ? '#0A84FF' : '#007AFF'}`,
                        background: isDarkMode
                          ? 'rgba(10, 132, 255, 0.1)'
                          : 'rgba(0, 122, 255, 0.1)',
                        color: isDarkMode ? '#64D2FF' : '#007AFF',
                      },
                      '&:active': {
                        transform: 'translateY(-2px)',
                      },
                      transition: 'all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                    }}
                  >
                    Sign In
                  </Button>
                </Box>
              </Box>
            </Grid>
            <Grid item xs={12} md={5}>
              <Box 
                sx={{ 
                  height: { xs: 350, md: 450 }, 
                  ...glassmorphismStyles.hero(theme),
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  position: 'relative',
                  ...animations.float,
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: isDarkMode
                      ? '0 20px 64px 0 rgba(0, 0, 0, 0.6)'
                      : '0 20px 64px 0 rgba(31, 38, 135, 0.5)',
                  },
                  transition: 'all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                }}
              >
                <Box sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 3, 
                  mb: 4,
                  flexWrap: 'wrap',
                  justifyContent: 'center'
                }}>
                  <Box sx={{ 
                    ...glassmorphismStyles.secondary(theme),
                    p: 2,
                    borderRadius: '20px',
                    ...animations.float,
                    animationDelay: '0s',
                  }}>
                    <ChildCareIcon sx={{ 
                      fontSize: 48, 
                      color: isDarkMode ? '#0A84FF' : '#007AFF',
                      filter: 'drop-shadow(0 4px 8px rgba(0, 122, 255, 0.3))',
                    }} />
                  </Box>
                  <Box sx={{ 
                    ...glassmorphismStyles.secondary(theme),
                    p: 2,
                    borderRadius: '20px',
                    ...animations.float,
                    animationDelay: '1s',
                  }}>
                    <CalendarIcon sx={{ 
                      fontSize: 48, 
                      color: isDarkMode ? '#64D2FF' : '#5AC8FA',
                      filter: 'drop-shadow(0 4px 8px rgba(100, 210, 255, 0.3))',
                    }} />
                  </Box>
                  <Box sx={{ 
                    ...glassmorphismStyles.secondary(theme),
                    p: 2,
                    borderRadius: '20px',
                    ...animations.float,
                    animationDelay: '2s',
                  }}>
                    <NotificationsIcon sx={{ 
                      fontSize: 48, 
                      color: isDarkMode ? '#30D158' : '#34C759',
                      filter: 'drop-shadow(0 4px 8px rgba(52, 199, 89, 0.3))',
                    }} />
                  </Box>
                </Box>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    textAlign: 'center',
                    color: isDarkMode ? '#0A84FF' : '#007AFF',
                    fontWeight: 600,
                    mb: 2,
                    background: isDarkMode 
                      ? 'linear-gradient(90deg, #0A84FF, #64D2FF, #30D158)'
                      : 'linear-gradient(90deg, #007AFF, #5AC8FA, #34C759)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Children • Calendar • Coordination
                </Typography>
                <Typography 
                  variant="body1" 
                  sx={{ 
                    textAlign: 'center',
                    color: isDarkMode ? '#EBEBF5' : '#86868B',
                    opacity: 0.8,
                    px: 3,
                    fontSize: '1.1rem',
                  }}
                >
                  Everything you need in one place
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Pain Points Section */}
      <Container sx={{ py: { xs: 8, md: 12 }, position: 'relative', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 8, ...animations.slideUp }}>
          <Typography 
            variant="h2" 
            component="h2" 
            align="center" 
            gutterBottom
            sx={{ 
              fontWeight: 700, 
              mb: 3,
              background: isDarkMode 
                ? 'linear-gradient(135deg, #FF453A 0%, #FF9F0A 100%)'
                : 'linear-gradient(135deg, #FF3B30 0%, #FF9500 100%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              lineHeight: 1.2,
            }}
          >
            Are You Tired of After-School Chaos?
          </Typography>
          <Typography 
            variant="h5" 
            align="center" 
            sx={{ 
              mb: 2,
              color: isDarkMode ? '#EBEBF5' : '#86868B',
              maxWidth: '700px',
              mx: 'auto',
              fontWeight: 400,
              lineHeight: 1.4,
            }}
          >
            You're not alone. Most parents struggle with these common scheduling nightmares:
          </Typography>
        </Box>
        
        <Grid container spacing={4} sx={{ mb: 10 }}>
          {painPoints.map((pain, index) => (
            <Grid item xs={12} md={4} key={index}>
              <Card 
                sx={{ 
                  height: '100%', 
                  ...glassmorphismStyles.primary(theme),
                  background: isDarkMode 
                    ? 'linear-gradient(135deg, rgba(255, 69, 58, 0.1) 0%, rgba(255, 159, 10, 0.1) 100%)'
                    : 'linear-gradient(135deg, rgba(255, 59, 48, 0.05) 0%, rgba(255, 149, 0, 0.05) 100%)',
                  border: `1px solid ${isDarkMode 
                    ? 'rgba(255, 69, 58, 0.2)' 
                    : 'rgba(255, 59, 48, 0.15)'}`,
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: isDarkMode
                      ? '0 16px 48px rgba(255, 69, 58, 0.3)'
                      : '0 16px 48px rgba(255, 59, 48, 0.2)',
                    border: `1px solid ${isDarkMode 
                      ? 'rgba(255, 69, 58, 0.4)' 
                      : 'rgba(255, 59, 48, 0.25)'}`,
                  },
                  transition: 'all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                  ...animations.scaleIn,
                  animationDelay: `${index * 0.2}s`,
                }}
              >
                <CardContent sx={{ p: 3, textAlign: 'center' }}>
                  <Box sx={{ fontSize: '4rem', mb: 2 }}>{pain.visual}</Box>
                  <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                    {pain.icon}
                  </Box>
                  <Typography variant="h6" component="h3" gutterBottom
                    sx={{ 
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      fontWeight: 600,
                      color: isDarkMode ? '#FFFFFF' : '#333333'
                    }}
                  >
                    {pain.title}
                  </Typography>
                  <Typography color="text.secondary"
                    sx={{ 
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      color: isDarkMode ? '#9CA3AF' : '#666666'
                    }}
                  >
                    {pain.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Solutions Section */}
        <Typography 
          variant="h4" 
          component="h2" 
          align="center" 
          gutterBottom
          sx={{ 
            fontWeight: 'bold', 
            mb: 2,
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            color: isDarkMode ? '#FFFFFF' : '#333333'
          }}
        >
          Transform Chaos into Calm
        </Typography>
        <Typography 
          variant="h6" 
          align="center" 
          sx={{ 
            mb: 6,
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            color: isDarkMode ? '#9CA3AF' : '#666666',
            maxWidth: '800px',
            mx: 'auto'
          }}
        >
          Kivity turns your scheduling stress into seamless family coordination:
        </Typography>
        
        <Grid container spacing={4}>
          {solutions.map((solution, index) => (
            <Grid item xs={12} md={4} key={index}>
              <Card 
                sx={{ 
                  height: '100%', 
                  borderRadius: '16px',
                  transition: 'transform 0.2s ease-in-out',
                  '&:hover': {
                    transform: 'translateY(-5px)'
                  },
                  background: isDarkMode 
                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(6, 182, 212, 0.15) 100%)'
                    : 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(6, 182, 212, 0.05) 100%)',
                  border: isDarkMode 
                    ? '1px solid rgba(16, 185, 129, 0.3)'
                    : '1px solid rgba(16, 185, 129, 0.1)',
                  boxShadow: isDarkMode
                    ? '0 4px 20px rgba(0, 0, 0, 0.2)'
                    : '0 4px 20px rgba(0, 0, 0, 0.05)',
                }}
              >
                <CardContent sx={{ p: 3, textAlign: 'center' }}>
                  <Box sx={{ fontSize: '4rem', mb: 2 }}>{solution.visual}</Box>
                  <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                    {solution.icon}
                  </Box>
                  <Typography variant="h6" component="h3" gutterBottom
                    sx={{ 
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      fontWeight: 600,
                      color: isDarkMode ? '#FFFFFF' : '#333333'
                    }}
                  >
                    {solution.title}
                  </Typography>
                  <Typography color="text.secondary"
                    sx={{ 
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      color: isDarkMode ? '#9CA3AF' : '#666666'
                    }}
                  >
                    {solution.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Features section with web3.0 styling */}
      <Box sx={{ 
        background: isDarkMode 
          ? 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(59, 130, 246, 0.1) 100%)' 
          : 'linear-gradient(135deg, rgba(6, 182, 212, 0.05) 0%, rgba(59, 130, 246, 0.05) 100%)',
        py: 8,
        borderTop: '1px solid',
        borderBottom: '1px solid',
        borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
      }}>
        <Container>
          <Typography 
            variant="h4" 
            component="h2" 
            align="center" 
            gutterBottom
            sx={{ 
              fontWeight: 'bold', 
              mb: 6,
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              color: isDarkMode ? '#FFFFFF' : '#333333'
            }}
          >
            Powerful Features That Actually Work
          </Typography>
          
          <Grid container spacing={4}>
            {features.map((feature, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Paper 
                  elevation={0} 
                  sx={{ 
                    p: 3, 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column',
                    borderRadius: '16px',
                    transition: 'transform 0.2s ease-in-out',
                    '&:hover': {
                      transform: 'translateY(-5px)'
                    },
                    background: isDarkMode 
                      ? index < 3 
                        ? 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)'
                        : 'linear-gradient(135deg, rgba(244, 114, 182, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)'
                      : index < 3
                        ? 'linear-gradient(135deg, rgba(6, 182, 212, 0.05) 0%, rgba(59, 130, 246, 0.05) 100%)'
                        : 'linear-gradient(135deg, rgba(244, 114, 182, 0.05) 0%, rgba(168, 85, 247, 0.05) 100%)',
                    backdropFilter: 'blur(10px)',
                    border: isDarkMode 
                      ? index < 3
                        ? '1px solid rgba(6, 182, 212, 0.3)'
                        : '1px solid rgba(244, 114, 182, 0.3)'
                      : index < 3
                        ? '1px solid rgba(6, 182, 212, 0.1)'
                        : '1px solid rgba(244, 114, 182, 0.1)',
                    boxShadow: isDarkMode
                      ? '0 4px 20px rgba(0, 0, 0, 0.2)'
                      : '0 4px 20px rgba(0, 0, 0, 0.05)',
                    backgroundColor: isDarkMode ? '#121212' : '#ffffff',
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" component="h3" align="center" gutterBottom
                    sx={{ 
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      fontWeight: 600,
                      color: isDarkMode ? '#FFFFFF' : '#333333'
                    }}
                  >
                    {feature.title}
                  </Typography>
                  <Typography align="center" color="text.secondary"
                    sx={{ 
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      color: isDarkMode ? '#9CA3AF' : '#666666',
                      mb: 2
                    }}
                  >
                    {feature.description}
                  </Typography>
                  <Chip 
                    label={feature.benefit}
                    size="small"
                    sx={{
                      mt: 'auto',
                      bgcolor: isDarkMode ? alpha('#06B6D4', 0.2) : alpha('#06B6D4', 0.1),
                      color: isDarkMode ? '#06B6D4' : '#0891B2',
                      fontWeight: 500,
                      fontSize: '0.75rem'
                    }}
                  />
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box sx={{ 
        background: isDarkMode 
          ? 'linear-gradient(90deg, rgba(244, 114, 182, 0.2) 0%, rgba(168, 85, 247, 0.2) 100%)' 
          : 'linear-gradient(90deg, rgba(244, 114, 182, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
        py: 8,
        borderTop: '1px solid',
        borderBottom: '1px solid',
        borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
      }}>
        <Container>
          <Box sx={{ 
            textAlign: 'center',
            maxWidth: '800px',
            mx: 'auto',
            px: { xs: 2, md: 0 }
          }}>
            <Typography 
              variant="h3" 
              component="h2" 
              gutterBottom
              sx={{ 
                fontWeight: 'bold',
                fontSize: { xs: '2rem', md: '2.5rem' },
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#FFFFFF' : '#333333'
              }}
            >
              Ready to simplify your family scheduling?
            </Typography>
            <Typography 
              variant="h6" 
              sx={{ 
                mb: 4,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#555555'
              }}
            >
              Join thousands of parents who have simplified their after-school activity management with Kivity.
            </Typography>
            <Button 
              component={RouterLink} 
              to="/register" 
              variant="contained" 
              size="large"
              sx={{ 
                fontWeight: 'bold', 
                fontSize: '1.1rem',
                py: 1.5,
                px: 5,
                borderRadius: '12px',
                background: 'linear-gradient(45deg, #F472B6 30%, #A855F7 90%)',
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                boxShadow: '0 4px 12px rgba(244, 114, 182, 0.3)',
                '&:hover': {
                  boxShadow: '0 6px 16px rgba(244, 114, 182, 0.45)',
                }
              }}
            >
              Get Started Free
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ 
        py: 4, 
        textAlign: 'center',
        backgroundColor: isDarkMode ? '#121212' : '#f5f5f5',
        borderTop: '1px solid',
        borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
      }}>
        <Container>
          <Typography variant="body2" sx={{ mb: 1, color: isDarkMode ? '#9CA3AF' : '#666666' }}>
            &copy; {new Date().getFullYear()} Kivity. All rights reserved.
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
            <Button 
              component={RouterLink} 
              to="/privacy" 
              size="small"
              sx={{ 
                color: isDarkMode ? '#06B6D4' : '#06B6D4',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                textTransform: 'none'
              }}
            >
              Privacy Policy
            </Button>
            <Button 
              component={RouterLink} 
              to="/terms" 
              size="small"
              sx={{ 
                color: isDarkMode ? '#06B6D4' : '#06B6D4',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                textTransform: 'none'
              }}
            >
              Terms of Service
            </Button>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default LandingPage; 