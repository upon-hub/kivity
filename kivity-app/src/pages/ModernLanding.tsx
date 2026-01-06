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
  Avatar,
  useTheme,
  useMediaQuery,
  alpha,
  Stack,
  Chip,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Notifications as NotificationsIcon,
  People as PeopleIcon,
  ChildCare as ChildCareIcon,
  Star as StarIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  ShoppingCart as ShoppingCartIcon,
  NewReleases as NewReleasesIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';

// Modern, relevant testimonials with better photos
const testimonials = [
  {
    key: 'sarah',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face&auto=format',
    rating: 5
  },
  {
    key: 'david', 
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face&auto=format',
    rating: 5
  },
  {
    key: 'emma',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&h=150&fit=crop&crop=face&auto=format', 
    rating: 5
  }
];

// Modern feature set
interface Feature {
  key: string;
  icon: React.ReactNode;
  image: string;
  highlight?: boolean;
}

const features: Feature[] = [
  {
    key: 'calendar',
    icon: <CalendarIcon sx={{ fontSize: 40, color: '#06B6D4' }} />,
    image: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=300&fit=crop&auto=format'
  },
  {
    key: 'reminders', 
    icon: <NotificationsIcon sx={{ fontSize: 40, color: '#10B981' }} />,
    image: 'https://images.unsplash.com/photo-1551836022-deb4988cc6c0?w=400&h=300&fit=crop&auto=format'
  },
  {
    key: 'sharing',
    icon: <PeopleIcon sx={{ fontSize: 40, color: '#8B5CF6' }} />, 
    image: 'https://images.unsplash.com/photo-1609220136736-443140cffec6?w=400&h=300&fit=crop&auto=format',
    highlight: true
  },
  {
    key: 'children',
    icon: <ChildCareIcon sx={{ fontSize: 40, color: '#F59E0B' }} />,
    image: 'https://images.unsplash.com/photo-1544776527-6ca31cad9a74?w=400&h=300&fit=crop&auto=format'
  }
];

const newFeatures: Feature[] = [
  {
    key: 'chores',
    icon: <AssignmentIcon sx={{ fontSize: 40, color: '#EC4899' }} />,
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=300&fit=crop&auto=format'
  },
  {
    key: 'tasks',
    icon: <CheckCircleIcon sx={{ fontSize: 40, color: '#3B82F6' }} />,
    image: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=400&h=300&fit=crop&auto=format'
  },
  {
    key: 'grocery',
    icon: <ShoppingCartIcon sx={{ fontSize: 40, color: '#10B981' }} />,
    image: 'https://images.unsplash.com/photo-1556910096-6f5e72db6803?w=400&h=300&fit=crop&auto=format'
  }
];

const ModernLanding: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDarkMode = theme.palette.mode === 'dark';
  const { t } = useLanguage();

  const handleGetStarted = () => {
    navigate('/register');
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: isDarkMode ? '#0f172a' : '#ffffff' }}>
      {/* Header */}
      <Box sx={{ 
        py: 2, 
        px: 3,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`
      }}>
        <Logo variant="large" showText />
        <LanguageSwitcher />
      </Box>

      {/* Hero Section */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Chip 
            label="Built for Co-Parenting Families"
            sx={{ 
              mb: 3,
              px: 3,
              py: 1,
              bgcolor: alpha('#06B6D4', 0.1),
              color: '#06B6D4',
              fontWeight: 600,
            }}
          />
          
          <Typography 
            variant="h1" 
            sx={{ 
              fontSize: { xs: '2.5rem', md: '4rem' },
              fontWeight: 800,
              mb: 3,
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
              backgroundClip: 'text',
              textFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            The Co-Parenting Calendar That Actually Works
          </Typography>

          <Typography 
            variant="h5" 
            sx={{ 
              mb: 2,
              color: isDarkMode ? alpha('#ffffff', 0.8) : alpha('#000000', 0.7),
              maxWidth: '700px',
              mx: 'auto',
              lineHeight: 1.6,
            }}
          >
            Real-time schedule sync between households. No hardware required. Access anywhere.
          </Typography>

          <Box sx={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: 2, 
            justifyContent: 'center',
            mb: 4,
            maxWidth: '700px',
            mx: 'auto'
          }}>
            <Chip 
              label="Free to Start"
              sx={{ 
                bgcolor: alpha('#10B981', 0.1),
                color: '#10B981',
                fontWeight: 600,
              }}
            />
            <Chip 
              label="No Hardware Needed"
              sx={{ 
                bgcolor: alpha('#8B5CF6', 0.1),
                color: '#8B5CF6',
                fontWeight: 600,
              }}
            />
            <Chip 
              label="Access Anywhere"
              sx={{ 
                bgcolor: alpha('#F59E0B', 0.1),
                color: '#F59E0B',
                fontWeight: 600,
              }}
            />
            <Chip 
              label="Real-Time Sync"
              sx={{ 
                bgcolor: alpha('#06B6D4', 0.1),
                color: '#06B6D4',
                fontWeight: 600,
              }}
            />
          </Box>

          <Button
            variant="contained"
            size="large"
            onClick={handleGetStarted}
            sx={{
              px: 4,
              py: 1.5,
              fontSize: '1.1rem',
              fontWeight: 600,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 10px 20px rgba(6, 182, 212, 0.3)',
              },
              transition: 'all 0.3s ease',
            }}
          >
            {t('landing.hero.cta')}
          </Button>
        </Box>

        {/* New Features Section - Highlighted */}
        <Box sx={{ mb: 10 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
            <NewReleasesIcon sx={{ fontSize: 32, color: '#EC4899', mr: 1 }} />
            <Typography 
              variant="h2" 
              sx={{ 
                fontSize: { xs: '2rem', md: '3rem' },
                fontWeight: 700,
                textAlign: 'center',
                color: isDarkMode ? '#ffffff' : '#1f2937',
              }}
            >
              {t('landing.newFeatures.title')}
            </Typography>
          </Box>
          
          <Typography 
            variant="h6" 
            sx={{ 
              textAlign: 'center',
              mb: 6,
              color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
            }}
          >
            {t('landing.newFeatures.subtitle')}
          </Typography>

          <Grid container spacing={4}>
            {newFeatures.map((feature) => (
              <Grid item xs={12} sm={6} md={4} key={feature.key}>
                <Card 
                  sx={{ 
                    height: '100%',
                    border: `2px solid ${alpha('#EC4899', 0.3)}`,
                    borderRadius: 3,
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    boxShadow: `0 8px 24px ${alpha('#EC4899', 0.15)}`,
                    '&:hover': {
                      transform: 'translateY(-6px)',
                      boxShadow: `0 20px 40px ${alpha('#EC4899', 0.3)}`,
                      border: `2px solid ${alpha('#EC4899', 0.6)}`,
                    }
                  }}
                >
                  <Chip 
                    label={t('landing.newFeatures.badge')}
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      zIndex: 1,
                      bgcolor: '#EC4899',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: '0.7rem'
                    }}
                  />
                  <Box 
                    sx={{ 
                      height: 200,
                      backgroundImage: `url(${feature.image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      borderRadius: '12px 12px 0 0',
                    }}
                  />
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ mb: 2 }}>
                      {feature.icon}
                    </Box>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        mb: 1,
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {t(`landing.newFeatures.${feature.key}.title`)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t(`landing.newFeatures.${feature.key}.desc`)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Core Features Section */}
        <Box sx={{ mb: 10 }}>
          <Typography 
            variant="h2" 
            sx={{ 
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              textAlign: 'center',
              mb: 2,
              color: isDarkMode ? '#ffffff' : '#1f2937',
              letterSpacing: '-0.02em',
            }}
          >
            {t('landing.features.title')}
          </Typography>
          
          <Typography 
            variant="h6" 
            sx={{ 
              textAlign: 'center',
              mb: 6,
              color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
            }}
          >
            {t('landing.features.subtitle')}
          </Typography>

          <Grid container spacing={4}>
            {features.map((feature) => (
              <Grid item xs={12} sm={6} md={3} key={feature.key}>
                <Card 
                  sx={{ 
                    height: '100%',
                    border: feature.highlight 
                      ? `2px solid ${alpha('#8B5CF6', 0.5)}`
                      : `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                    borderRadius: 3,
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    ...(feature.highlight && {
                      boxShadow: `0 8px 24px ${alpha('#8B5CF6', 0.2)}`,
                    }),
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: feature.highlight 
                        ? `0 20px 40px ${alpha('#8B5CF6', 0.3)}`
                        : '0 20px 40px rgba(0,0,0,0.1)',
                    }
                  }}
                >
                  {feature.highlight && (
                    <Chip 
                      label="Premium Feature"
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        zIndex: 1,
                        bgcolor: '#8B5CF6',
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.7rem'
                      }}
                    />
                  )}
                  <Box 
                    sx={{ 
                      height: 200,
                      backgroundImage: `url(${feature.image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      borderRadius: '12px 12px 0 0',
                    }}
                  />
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ mb: 2 }}>
                      {feature.icon}
                    </Box>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        mb: 1,
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {t(`landing.features.${feature.key}.title`)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t(`landing.features.${feature.key}.desc`)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Testimonials Section */}
        <Box sx={{ mb: 10 }}>
          <Typography 
            variant="h2" 
            sx={{ 
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              textAlign: 'center',
              mb: 6,
              color: isDarkMode ? '#ffffff' : '#1f2937',
              letterSpacing: '-0.02em',
            }}
          >
            {t('landing.testimonials.title')}
          </Typography>

          <Grid container spacing={4}>
            {testimonials.map((testimonial) => (
              <Grid item xs={12} md={4} key={testimonial.key}>
                <Card 
                  sx={{ 
                    p: 4,
                    height: '100%',
                    border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                    borderRadius: 3,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar 
                      src={testimonial.avatar}
                      sx={{ width: 60, height: 60, mr: 2 }}
                    />
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {t(`landing.testimonials.${testimonial.key}.name`)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t(`landing.testimonials.${testimonial.key}.role`)}
                      </Typography>
                    </Box>
                  </Box>
                  
                  <Box sx={{ display: 'flex', mb: 2 }}>
                    {Array.from({ length: testimonial.rating }).map((_, i) => (
                      <StarIcon key={i} sx={{ color: '#F59E0B' }} />
                    ))}
                  </Box>
                  
                  <Typography variant="body1" sx={{ fontStyle: 'italic' }}>
                    "{t(`landing.testimonials.${testimonial.key}.quote`)}"
                  </Typography>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Competitive Advantage Section */}
        <Box sx={{ mb: 10 }}>
          <Typography 
            variant="h2" 
            sx={{ 
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              textAlign: 'center',
              mb: 2,
              color: isDarkMode ? '#ffffff' : '#1f2937',
              letterSpacing: '-0.02em',
            }}
          >
            Why Choose Kivity?
          </Typography>
          
          <Typography 
            variant="h6" 
            sx={{ 
              textAlign: 'center',
              mb: 6,
              color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
            }}
          >
            Built specifically for co-parenting families
          </Typography>

          <Grid container spacing={4}>
            <Grid item xs={12} md={4}>
              <Card sx={{ height: '100%', p: 3, border: `1px solid ${alpha('#8B5CF6', 0.3)}` }}>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                    mb: 2, 
                    color: '#8B5CF6',
                    letterSpacing: '-0.01em',
                  }}
                >
                  Real-Time Co-Parent Sync
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                  Both parents see schedule changes instantly. No more missed pickups or double-booked activities.
                </Typography>
                <Chip label="Unique Feature" size="small" sx={{ bgcolor: alpha('#8B5CF6', 0.1), color: '#8B5CF6' }} />
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card sx={{ height: '100%', p: 3, border: `1px solid ${alpha('#06B6D4', 0.3)}` }}>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                    mb: 2, 
                    color: '#06B6D4',
                    letterSpacing: '-0.01em',
                  }}
                >
                  Access Anywhere, No Hardware
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                  Works on your phone, tablet, or computer. No $200+ device purchase required. Start free today.
                </Typography>
                <Chip label="Cost Effective" size="small" sx={{ bgcolor: alpha('#06B6D4', 0.1), color: '#06B6D4' }} />
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card sx={{ height: '100%', p: 3, border: `1px solid ${alpha('#10B981', 0.3)}` }}>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700,
                    fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                    mb: 2, 
                    color: '#10B981',
                    letterSpacing: '-0.01em',
                  }}
                >
                  Smart Conflict Detection
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                  Automatically detects scheduling conflicts and suggests solutions. Never double-book again.
                </Typography>
                <Chip label="AI-Powered" size="small" sx={{ bgcolor: alpha('#10B981', 0.1), color: '#10B981' }} />
              </Card>
            </Grid>
          </Grid>
        </Box>

        {/* CTA Section */}
        <Box 
          sx={{ 
            textAlign: 'center',
            py: 8,
            px: 4,
            bgcolor: alpha('#06B6D4', 0.05),
            borderRadius: 4,
            mb: 8,
          }}
        >
          <Typography 
            variant="h2" 
            sx={{ 
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              mb: 2,
              color: isDarkMode ? '#ffffff' : '#1f2937',
              letterSpacing: '-0.02em',
            }}
          >
            Start Free. No Hardware Required.
          </Typography>

          <Typography 
            variant="h6" 
            sx={{ 
              mb: 3,
              color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
              maxWidth: '600px',
              mx: 'auto',
            }}
          >
            Join co-parenting families who've found peace in coordinated scheduling
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap', mb: 4 }}>
            <Chip 
              label="Free to Start"
              sx={{ 
                bgcolor: '#10B981',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.9rem',
                px: 2,
                py: 1
              }}
            />
            <Chip 
              label="$4.99 One-Time Premium"
              sx={{ 
                bgcolor: '#8B5CF6',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.9rem',
                px: 2,
                py: 1
              }}
            />
            <Chip 
              label="No Hardware Needed"
              sx={{ 
                bgcolor: '#06B6D4',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.9rem',
                px: 2,
                py: 1
              }}
            />
          </Box>

          <Button
            variant="contained"
            size="large"
            onClick={handleGetStarted}
            sx={{
              px: 6,
              py: 2,
              fontSize: '1.2rem',
              fontWeight: 600,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 10px 20px rgba(6, 182, 212, 0.3)',
              },
              transition: 'all 0.3s ease',
            }}
          >
            Get Started Free
          </Button>
        </Box>

        {/* Footer */}
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {t('landing.footer.tagline')}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t('landing.footer.version')}
          </Typography>
          
          <Stack 
            direction="row" 
            spacing={3} 
            justifyContent="center" 
            sx={{ mt: 2 }}
          >
            <Button 
              component={RouterLink}
              to="/about" 
              size="small"
              color="inherit"
            >
              {t('landing.footer.about')}
            </Button>
            <Button 
              href="mailto:support@kivity.app" 
              size="small"
              color="inherit"
            >
              {t('landing.footer.contact')}
            </Button>
            <Button 
              size="small"
              color="inherit"
            >
              {t('landing.footer.privacy')}
            </Button>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
};

export default ModernLanding;