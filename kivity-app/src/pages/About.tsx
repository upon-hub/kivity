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
import { useNavigate } from 'react-router-dom';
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
      title: "Multiple Children Profiles",
      description: "Create individual profiles for each child with color-coding for easy visual identification."
    },
    {
      icon: <ScheduleIcon color="primary" />,
      title: "Smart Scheduling",
      description: "Advanced calendar features with conflict detection and intelligent reminders."
    },
    {
      icon: <PeopleIcon color="primary" />,
      title: "Co-Parent Coordination",
      description: "Share schedules seamlessly with co-parents and caregivers to keep everyone informed."
    },
    {
      icon: <SchoolIcon color="primary" />,
      title: "Activity Management",
      description: "Track after-school activities, sports, lessons, and appointments all in one place."
    }
  ];

  return (
    <Box sx={{ 
      bgcolor: isDarkMode ? '#121212' : '#f5f5f5',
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
            fontWeight="bold"
            sx={{ 
              mb: 2,
              background: 'linear-gradient(45deg, #06B6D4, #3B82F6)',
              backgroundClip: 'text',
              textFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            About Kivity
          </Typography>
          <Typography 
            variant="h6" 
            color="text.secondary" 
            sx={{ maxWidth: 800, mx: 'auto', mb: 4 }}
          >
            Transforming the way families manage after-school activities, one schedule at a time.
          </Typography>
          
          <Chip 
            label="v 1.0.6" 
            variant="outlined" 
            color="primary"
            sx={{ fontFamily: 'monospace' }}
          />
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
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Our Mission
            </Typography>
          </Box>
          
          <Typography variant="h6" paragraph sx={{ textAlign: 'center', mb: 3, fontWeight: 300 }}>
            We're on a mission to eliminate the stress and chaos of managing children's after-school activities.
          </Typography>
          
          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.7 }}>
            As parents ourselves, we understand the daily juggling act of coordinating multiple children's schedules, 
            communicating with co-parents, and ensuring nothing falls through the cracks. That's why we built Kivity - 
            a comprehensive solution that brings order to the beautiful chaos of family life.
          </Typography>
          
          <Typography variant="body1" sx={{ fontSize: '1.1rem', lineHeight: 1.7 }}>
            Our goal isn't just to organize your schedule; it's to give you peace of mind and more quality time 
            with your family. Every feature we build is designed with busy parents in mind, because we believe 
            technology should make life easier, not more complicated.
          </Typography>
        </Paper>

        {/* Core Values */}
        <Box sx={{ mb: 6 }}>
          <Typography variant="h4" gutterBottom sx={{ textAlign: 'center', mb: 4, fontWeight: 'bold' }}>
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
                    <Typography variant="h6" component="h3" gutterBottom fontWeight="bold">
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
          <Typography variant="h4" gutterBottom sx={{ textAlign: 'center', mb: 4, fontWeight: 'bold' }}>
            What Makes Kivity Special
          </Typography>
          
          <Grid container spacing={3}>
            {features.map((feature, index) => (
              <Grid item xs={12} sm={6} key={index}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 3 }}>
                  <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                    {feature.icon}
                  </Avatar>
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
            background: 'linear-gradient(45deg, #f0f8ff 30%, #e6f7ff 90%)'
          }}
        >
          <Typography variant="h4" gutterBottom sx={{ textAlign: 'center', mb: 4, fontWeight: 'bold' }}>
            Making a Difference
          </Typography>
          
          <Grid container spacing={4} sx={{ textAlign: 'center' }}>
            <Grid item xs={12} sm={4}>
              <Typography variant="h3" fontWeight="bold" color="primary.main">
                1000+
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Families Organized
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="h3" fontWeight="bold" color="primary.main">
                5000+
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Activities Scheduled
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="h3" fontWeight="bold" color="primary.main">
                ∞
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Stress Reduced
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        {/* Team Section */}
        <Paper sx={{ p: 4, mb: 6, borderRadius: '16px' }}>
          <Typography variant="h4" gutterBottom sx={{ textAlign: 'center', mb: 4, fontWeight: 'bold' }}>
            Our Team
          </Typography>
          
          <Grid container spacing={4} justifyContent="center">
            {teamMembers.map((member, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Card sx={{ textAlign: 'center', borderRadius: '16px' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Avatar 
                      sx={{ 
                        width: 80, 
                        height: 80, 
                        mx: 'auto', 
                        mb: 2,
                        fontSize: '2rem',
                        bgcolor: 'primary.light'
                      }}
                    >
                      {member.avatar}
                    </Avatar>
                    <Typography variant="h6" gutterBottom fontWeight="bold">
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
              </Grid>
            ))}
          </Grid>
        </Paper>

        {/* Contact Section */}
        <Paper sx={{ p: 4, mb: 4, borderRadius: '16px' }}>
          <Box sx={{ textAlign: 'center' }}>
            <SupportIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Get in Touch
            </Typography>
            <Typography variant="body1" paragraph sx={{ maxWidth: 600, mx: 'auto', mb: 3 }}>
              We love hearing from our users! Whether you have questions, suggestions, or just want to say hello,
              we're here to help make your family scheduling experience even better.
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, justifyContent: 'center', mb: 3 }}>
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
                variant="outlined"
                onClick={() => navigate('/dashboard')}
                size="large"
                sx={{ borderRadius: '12px' }}
              >
                Back to Dashboard
              </Button>
            </Box>
            
            <Typography variant="body2" color="text.secondary">
              📧 We typically respond within 24 hours
            </Typography>
          </Box>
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