import React from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Grid, 
  Card, 
  CardContent, 
  Avatar, 
  Button,
  Container,
  useTheme,
  useMediaQuery,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip
} from '@mui/material';
import { 
  School as SchoolIcon, 
  ChildCare as ChildCareIcon, 
  Schedule as ScheduleIcon,
  People as PeopleIcon,
  Star as StarIcon,
  Email as EmailIcon,
  LinkedIn as LinkedInIcon,
  Favorite as HeartIcon,
  People as FamilyIcon,
  Timeline as TimelineIcon,
  Support as SupportIcon,
  Security as SecurityIcon,
  Speed as SpeedIcon
} from '@mui/icons-material';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';

const About: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  const coreValues = [
    {
      icon: <FamilyIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      title: "Family First",
      description: "We believe that family time is precious. Our goal is to give you more time with your loved ones by simplifying the chaos of activity management."
    },
    {
      icon: <SecurityIcon sx={{ fontSize: 40, color: 'secondary.main' }} />,
      title: "Privacy & Security",
      description: "Your family's data is sacred. We use enterprise-grade security to protect your information and never share it with third parties."
    },
    {
      icon: <SpeedIcon sx={{ fontSize: 40, color: 'success.main' }} />,
      title: "Simplicity",
      description: "Complex problems deserve simple solutions. We design every feature to be intuitive and easy to use for busy parents."
    }
  ];

  const teamMembers = [
    {
      name: "Development Team",
      role: "Building the Future of Family Coordination",
      avatar: "🚀",
      description: "Our dedicated team of developers and designers work tirelessly to make family life easier."
    }
  ];

  const features = [
    {
      icon: <ChildCareIcon color="primary" />,
      emoji: "👶",
      title: "Multiple Children Profiles",
      description: "Create individual profiles for each child with color-coding for easy visual identification."
    },
    {
      icon: <ScheduleIcon color="primary" />,
      emoji: "⏰",
      title: "Smart Scheduling",
      description: "Advanced calendar features with conflict detection and intelligent reminders."
    },
    {
      icon: <PeopleIcon color="primary" />,
      emoji: "👨‍👩‍👧‍👦",
      title: "Co-Parent Coordination",
      description: "Share schedules seamlessly with co-parents and caregivers to keep everyone informed."
    },
    {
      icon: <SchoolIcon color="primary" />,
      emoji: "🏫",
      title: "Activity Management",
      description: "Track after-school activities, sports, lessons, and appointments all in one place."
    }
  ];

  return (
    <Box sx={{ 
      bgcolor: isDarkMode ? 'transparent' : '#f5f5f5',
      minHeight: '100vh',
      py: 4
    }}>
      <Container maxWidth="lg">
        {/* Header Section */}
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
            <Logo variant="large" />
          </Box>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              mb: 2,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
              backgroundClip: 'text',
              textFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            About Kivity
          </Typography>
          <Typography
            variant="h5"
            color="text.secondary"
            sx={{ maxWidth: 800, mx: 'auto', fontWeight: 500 }}
          >
            The family activity manager trusted by 1,000+ families worldwide
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ maxWidth: 700, mx: 'auto', mt: 2 }}
          >
            We're on a mission to bring harmony to the beautiful chaos of family life
          </Typography>
        </Box>

        {/* Hero Image Section */}
        <Box sx={{ mb: 6 }}>
          <Box
            sx={{
              width: '100%',
              height: { xs: 250, md: 400 },
              borderRadius: 4,
              overflow: 'hidden',
              position: 'relative',
              boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            }}
          >
            <Box
              component="img"
              src="https://images.unsplash.com/photo-1511895426328-dc8714191300?w=1200&h=400&fit=crop&auto=format&q=80"
              alt="Happy family together"
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%)',
              }}
            />
          </Box>
        </Box>

        {/* Mission Section */}
        <Paper
          elevation={3}
          sx={{
            p: 4,
            mb: 6,
            borderRadius: '16px',
            background: isDarkMode
              ? 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(59, 130, 246, 0.1) 100%)'
              : 'linear-gradient(135deg, rgba(6, 182, 212, 0.05) 0%, rgba(59, 130, 246, 0.05) 100%)'
          }}
        >
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <HeartIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
            <Typography 
              variant="h4" 
              gutterBottom 
              sx={{ 
                fontWeight: 800,
                fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                letterSpacing: '-0.01em',
              }}
            >
              Our Mission
            </Typography>
          </Box>
          
          <Typography variant="h5" paragraph sx={{ textAlign: 'center', mb: 4, fontWeight: 500, color: 'primary.main' }}>
            Bringing Peace to Busy Family Life
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
                <strong>Born from real parent struggles.</strong> As parents ourselves, we lived the chaos:
                sticky notes everywhere, forgotten pickups, double-booked activities, and the constant mental
                load of coordinating schedules across households.
              </Typography>
              <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
                We knew there had to be a better way. So we built Kivity - not just another calendar app,
                but a complete family coordination system designed specifically for the unique challenges
                modern parents face.
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
                <strong>More than technology - it's peace of mind.</strong> Every feature we create starts
                with one question: "Will this give parents back time and reduce stress?" From automatic
                conflict detection to seamless co-parent coordination, every detail matters.
              </Typography>
              <Typography variant="body1" sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
                Today, over 1,000 families trust Kivity to manage their daily lives. They report saving
                an average of 5 hours per week, fewer missed activities, and happier, more organized
                family dynamics. <strong>That's our impact, and we're just getting started.</strong>
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        {/* Core Values */}
        <Box sx={{ mb: 6 }}>
          <Typography 
            variant="h4" 
            gutterBottom 
            sx={{ 
              textAlign: 'center', 
              mb: 4, 
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              letterSpacing: '-0.01em',
            }}
          >
            Our Core Values
          </Typography>
          
          <Grid container spacing={4}>
            {coreValues.map((value, index) => (
              <Grid item xs={12} md={4} key={index}>
                <Card 
                  sx={{ 
                    height: '100%',
                    borderRadius: '16px',
                    transition: 'transform 0.2s ease-in-out',
                    '&:hover': {
                      transform: 'translateY(-4px)'
                    }
                  }}
                >
                  <CardContent sx={{ p: 3, textAlign: 'center' }}>
                    <Box sx={{ mb: 2 }}>
                      {value.icon}
                    </Box>
                    <Typography 
                      variant="h6" 
                      component="h3" 
                      gutterBottom 
                      sx={{ 
                        fontWeight: 700,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {value.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {value.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Key Features */}
        <Paper sx={{ p: 4, mb: 6, borderRadius: '16px' }}>
          <Typography 
            variant="h4" 
            gutterBottom 
            sx={{ 
              textAlign: 'center', 
              mb: 4, 
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              letterSpacing: '-0.01em',
            }}
          >
            What Makes Kivity Special
          </Typography>
          
          <Grid container spacing={3}>
            {features.map((feature, index) => (
              <Grid item xs={12} sm={6} key={index}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 3 }}>
                  <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Avatar 
                      sx={{ 
                        bgcolor: 'primary.main', 
                        width: 56, 
                        height: 56
                      }}
                    >
                      {feature.icon}
                    </Avatar>
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -4,
                        right: -4,
                        backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
                        borderRadius: '50%',
                        width: 28,
                        height: 28,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1rem',
                        border: `2px solid ${isDarkMode ? '#374151' : '#E5E7EB'}`,
                        boxShadow: isDarkMode 
                          ? '0 2px 8px rgba(0, 0, 0, 0.3)' 
                          : '0 2px 8px rgba(0, 0, 0, 0.1)'
                      }}
                    >
                      <span style={{ lineHeight: 1 }}>{feature.emoji}</span>
                    </Box>
                  </Box>
                  <Box>
                    <Typography variant="h6" gutterBottom fontWeight="medium">
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {feature.description}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Paper>

        {/* Statistics */}
        <Paper 
          sx={{ 
            p: 4, 
            mb: 6, 
            borderRadius: '16px',
            background: isDarkMode 
              ? 'linear-gradient(45deg, rgba(31, 41, 55, 0.8) 30%, rgba(17, 24, 39, 0.9) 90%)'
              : 'linear-gradient(45deg, #f0f8ff 30%, #e6f7ff 90%)',
            border: isDarkMode ? '1px solid rgba(6, 182, 212, 0.3)' : 'none',
            ...(isDarkMode && {
              backgroundColor: '#1F2937'
            })
          }}
        >
          <Typography 
            variant="h4" 
            gutterBottom 
            sx={{ 
              textAlign: 'center', 
              mb: 4, 
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              letterSpacing: '-0.01em',
              color: isDarkMode ? '#F9FAFB !important' : 'inherit'
            }}
          >
            Making a Difference
          </Typography>
          
          <Grid container spacing={4} sx={{ textAlign: 'center' }}>
            <Grid item xs={12} sm={3}>
              <Typography
                variant="h3"
                sx={{ 
                  fontWeight: 800,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  letterSpacing: '-0.02em',
                  color: isDarkMode ? '#06B6D4 !important' : 'primary.main' 
                }}
              >
                1,000+
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: isDarkMode ? '#E5E7EB !important' : 'text.secondary' }}
              >
                Happy Families
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography
                variant="h3"
                sx={{ 
                  fontWeight: 800,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  letterSpacing: '-0.02em',
                  color: isDarkMode ? '#06B6D4 !important' : 'primary.main' 
                }}
              >
                15,000+
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: isDarkMode ? '#E5E7EB !important' : 'text.secondary' }}
              >
                Activities Managed
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography
                variant="h3"
                sx={{ 
                  fontWeight: 800,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  letterSpacing: '-0.02em',
                  color: isDarkMode ? '#06B6D4 !important' : 'primary.main' 
                }}
              >
                4.9★
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: isDarkMode ? '#E5E7EB !important' : 'text.secondary' }}
              >
                Average Rating
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography
                variant="h3"
                sx={{ 
                  fontWeight: 800,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  letterSpacing: '-0.02em',
                  color: isDarkMode ? '#06B6D4 !important' : 'primary.main' 
                }}
              >
                95%
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: isDarkMode ? '#E5E7EB !important' : 'text.secondary' }}
              >
                User Satisfaction
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        {/* Combined Team & Contact Section */}
        <Paper sx={{ p: 4, mb: 4, borderRadius: '16px' }}>
          <Typography 
            variant="h4" 
            gutterBottom 
            sx={{ 
              textAlign: 'center', 
              mb: 4, 
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              letterSpacing: '-0.01em',
            }}
          >
            Our Team & Contact
          </Typography>
          
          <Grid container spacing={4} alignItems="center">
            {/* Team Side */}
            <Grid item xs={12} md={6}>
              <Box sx={{ textAlign: 'center', mb: { xs: 4, md: 0 }, pr: { md: 2 } }}>
                <Typography 
                  variant="h5" 
                  gutterBottom 
                  sx={{ 
                    fontWeight: 800,
                    fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                    color: 'primary.main',
                    letterSpacing: '-0.01em',
                  }}
                >
                  👥 Meet the Team
                </Typography>
                {teamMembers.map((member, index) => (
                  <Card key={index} sx={{ borderRadius: '12px', mb: 2 }}>
                    <CardContent sx={{ p: 3, textAlign: 'center' }}>
                      <Avatar 
                        sx={{ 
                          width: 60, 
                          height: 60, 
                          mx: 'auto', 
                          mb: 2,
                          fontSize: '1.5rem',
                          bgcolor: 'primary.light'
                        }}
                      >
                        {member.avatar}
                      </Avatar>
                      <Typography 
                        variant="h6" 
                        gutterBottom 
                        sx={{ 
                          fontWeight: 700,
                          fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        }}
                      >
                        {member.name}
                      </Typography>
                      <Typography variant="body2" color="primary.main" gutterBottom>
                        {member.role}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {member.description}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            </Grid>
            
            {/* Divider for mobile */}
            <Grid item xs={12} sx={{ display: { xs: 'block', md: 'none' } }}>
              <Divider sx={{ my: 2 }} />
            </Grid>
            
            {/* Contact Side */}
            <Grid item xs={12} md={6}>
              <Box sx={{ textAlign: 'center', pl: { md: 2 } }}>
                <SupportIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                <Typography 
                  variant="h5" 
                  gutterBottom 
                  sx={{ 
                    fontWeight: 800,
                    fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                    color: 'primary.main',
                    letterSpacing: '-0.01em',
                  }}
                >
                  💬 Get in Touch
                </Typography>
                <Typography variant="body1" paragraph sx={{ mb: 3 }}>
                  We love hearing from our users! Whether you have questions, suggestions, or just want to say hello,
                  we're here to help make your family scheduling experience even better.
                </Typography>
                
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
                  <Button
                    variant="contained"
                    startIcon={<EmailIcon />}
                    href="mailto:support@kivity.app"
                    size="large"
                    sx={{ borderRadius: '12px' }}
                  >
                    support@kivity.app
                  </Button>

                  <Button
                    component={RouterLink}
                    to="/"
                    variant="outlined"
                    size="large"
                    sx={{ borderRadius: '12px' }}
                  >
                    Back to Home
                  </Button>
                </Box>
                
                <Typography variant="body2" color="text.secondary">
                  📧 We typically respond within 24 hours
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Paper>

        {/* Footer */}
        <Box sx={{ textAlign: 'center', py: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Made with ❤️ for families everywhere
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            © {new Date().getFullYear()} Kivity - Child Activity Manager
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default About; 