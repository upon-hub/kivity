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
} from '@mui/icons-material';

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
    <Box sx={{ bgcolor: 'background.default' }}>
      {/* Header/Navigation */}
      <Box 
        sx={{ 
          bgcolor: 'background.paper', 
          boxShadow: 1,
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            py: 2
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography 
                variant="h4" 
                component="h1" 
                sx={{ 
                  fontWeight: 'bold',
                  color: 'primary.main',
                  mr: 1
                }}
              >
                Kivity
              </Typography>
              <Typography 
                variant="body2" 
                sx={{ 
                  color: 'text.secondary',
                  display: { xs: 'none', sm: 'block' }
                }}
              >
                After-School Activity Scheduler
              </Typography>
            </Box>
            <Box>
              <Button 
                variant="outlined" 
                color="primary" 
                onClick={() => navigate('/login')}
                sx={{ mr: 1 }}
              >
                Sign In
              </Button>
              <Button 
                variant="contained" 
                color="primary"
                onClick={() => navigate('/register')}
              >
                Sign Up
              </Button>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Hero Section */}
      <Box 
        sx={{ 
          bgcolor: 'primary.main', 
          color: 'white',
          pt: { xs: 8, md: 12 },
          pb: { xs: 10, md: 14 },
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography 
                variant="h3" 
                component="h2" 
                sx={{ 
                  fontWeight: 'bold',
                  fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
                  mb: 2
                }}
              >
                Simplify Your Family's Activity Schedule
              </Typography>
              <Typography 
                variant="h6" 
                component="p" 
                sx={{ 
                  mb: 4,
                  fontWeight: 'normal',
                  opacity: 0.9
                }}
              >
                Manage after-school activities, coordinate with co-parents, and reduce scheduling stress—all in one beautiful app.
              </Typography>
              <Stack direction="row" spacing={2}>
                <Button 
                  variant="contained" 
                  size="large"
                  color="secondary"
                  onClick={() => navigate('/register')}
                  sx={{ 
                    fontWeight: 'bold',
                    px: 4,
                    py: 1.5
                  }}
                >
                  Get Started - It's Free
                </Button>
                <Button 
                  variant="outlined" 
                  color="inherit"
                  size="large"
                  onClick={() => {
                    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  sx={{ 
                    fontWeight: 'medium',
                    px: 3,
                    py: 1.5,
                    borderColor: 'white'
                  }}
                >
                  Learn More
                </Button>
              </Stack>
            </Grid>
            <Grid item xs={12} md={6} sx={{ display: { xs: 'none', md: 'block' } }}>
              <Box 
                sx={{ 
                  position: 'relative',
                  height: '400px',
                  display: 'flex',
                  justifyContent: 'center'
                }}
              >
                <Paper 
                  elevation={6} 
                  sx={{ 
                    position: 'absolute',
                    width: '80%',
                    height: '70%',
                    borderRadius: 4,
                    overflow: 'hidden'
                  }}
                >
                  <Box 
                    component="img"
                    src="/calendar-preview.png"
                    alt="Calendar view preview"
                    onError={(e: any) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.style.backgroundColor = '#f5f5f5';
                      e.target.parentElement.style.display = 'flex';
                      e.target.parentElement.style.justifyContent = 'center';
                      e.target.parentElement.style.alignItems = 'center';
                      e.target.parentElement.innerHTML = '<div style="display: flex; flex-direction: column; align-items: center;"><CalendarIcon style="font-size: 64px; color: #4285F4; margin-bottom: 16px;" /><Typography variant="h6" style="color: #666;">Calendar Preview</Typography></div>';
                    }}
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                </Paper>
              </Box>
            </Grid>
          </Grid>
        </Container>
        
        {/* Decorative circles */}
        <Box 
          sx={{ 
            position: 'absolute',
            top: -100,
            right: -100,
            width: 300,
            height: 300,
            borderRadius: '50%',
            backgroundColor: 'primary.dark',
            opacity: 0.3,
            zIndex: 0
          }} 
        />
        <Box 
          sx={{ 
            position: 'absolute',
            bottom: -150,
            left: -50,
            width: 250,
            height: 250,
            borderRadius: '50%',
            backgroundColor: 'secondary.main',
            opacity: 0.2,
            zIndex: 0
          }} 
        />
      </Box>

      {/* Activity types showcase */}
      <Container maxWidth="lg">
        <Box sx={{ 
          py: 6,
          textAlign: 'center'
        }}>
          <Typography 
            variant="h5" 
            component="h3"
            color="text.secondary"
            sx={{ mb: 4 }}
          >
            <span style={{ fontWeight: 'bold' }}>One App</span> for All Your Children's Activities
          </Typography>
          
          <Grid container spacing={2} justifyContent="center">
            {activities.map((activity, index) => (
              <Grid item xs={6} sm={3} key={index}>
                <Card elevation={0} sx={{ 
                  bgcolor: 'background.default',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  p: 2
                }}>
                  <Avatar 
                    sx={{ 
                      width: 56, 
                      height: 56, 
                      bgcolor: 'primary.light',
                      mb: 1 
                    }}
                  >
                    {activity.icon}
                  </Avatar>
                  <Typography variant="h6">
                    {activity.label}
                  </Typography>
                </Card>
              </Grid>
            ))}
          </Grid>
          
          <Typography 
            variant="body1"
            color="text.secondary"
            sx={{ mt: 4, fontStyle: 'italic' }}
          >
            ...and many more activity types to organize!
          </Typography>
        </Box>
      </Container>

      {/* Features Section */}
      <Box id="features" sx={{ bgcolor: 'background.paper', py: 8 }}>
        <Container maxWidth="lg">
          <Typography 
            variant="h4" 
            component="h2" 
            align="center"
            sx={{ 
              mb: 6,
              fontWeight: 'bold'
            }}
          >
            Why Parents Love Kivity
          </Typography>
          
          <Grid container spacing={4}>
            {features.map((feature, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Card elevation={0} sx={{ 
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: {xs: 'flex-start', sm: 'center'},
                  textAlign: {xs: 'left', sm: 'center'},
                  p: 3,
                  borderRadius: 4,
                  bgcolor: 'background.default'
                }}>
                  <Box sx={{ mb: 2 }}>
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Benefits Section */}
      <Box sx={{ py: 8 }}>
        <Container maxWidth="lg">
          <Typography 
            variant="h4" 
            component="h2" 
            align="center"
            sx={{ 
              mb: 6,
              fontWeight: 'bold'
            }}
          >
            Designed for Busy Parents
          </Typography>
          
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={6}>
              <Box component="img" 
                src="/family-schedule.png" 
                alt="Family using Kivity"
                onError={(e: any) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", bgcolor: "#f5f5f5", height: "300px", borderRadius: 4 }}><PeopleIcon style="font-size: 64px; color: #4285F4; margin-bottom: 16px;" /><Typography>Family organizing activities</Typography></Box>';
                }}
                sx={{
                  width: '100%',
                  height: 'auto',
                  borderRadius: 4,
                  boxShadow: 3
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <List>
                {[
                  "Reduce the mental load of tracking multiple activities",
                  "Easily share schedules with co-parents, grandparents, or caregivers",
                  "Color-code by child for at-a-glance recognition",
                  "Get notified about upcoming activities and conflicts",
                  "Access your schedule from any device, even offline",
                  "Save time and eliminate schedule-related stress"
                ].map((benefit, index) => (
                  <ListItem key={index} sx={{ py: 1 }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <CheckIcon color="secondary" />
                    </ListItemIcon>
                    <ListItemText primary={benefit} />
                  </ListItem>
                ))}
              </List>
              <Button 
                variant="contained" 
                color="primary"
                size="large"
                fullWidth
                onClick={() => navigate('/register')}
                sx={{ mt: 2, py: 1.5 }}
              >
                Start Organizing Your Family Schedule
              </Button>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Testimonials Section */}
      <Box sx={{ bgcolor: 'background.paper', py: 8 }}>
        <Container maxWidth="lg">
          <Typography 
            variant="h4" 
            component="h2" 
            align="center"
            sx={{ 
              mb: 6,
              fontWeight: 'bold'
            }}
          >
            What Parents Are Saying
          </Typography>
          
          <Grid container spacing={4}>
            {testimonials.map((testimonial, index) => (
              <Grid item xs={12} md={4} key={index}>
                <Card 
                  elevation={1} 
                  sx={{ 
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    p: 3,
                    borderRadius: 4
                  }}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography variant="body1" paragraph sx={{ fontStyle: 'italic', mb: 3 }}>
                      "{testimonial.quote}"
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar sx={{ bgcolor: 'primary.light', mr: 2 }}>
                        {testimonial.name.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                          {testimonial.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {testimonial.role}
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box 
        sx={{ 
          bgcolor: 'primary.main', 
          color: 'white',
          py: 8,
          textAlign: 'center'
        }}
      >
        <Container maxWidth="md">
          <Typography 
            variant="h4" 
            component="h2"
            sx={{ 
              fontWeight: 'bold',
              mb: 3
            }}
          >
            Ready to Simplify Your Family Schedule?
          </Typography>
          <Typography 
            variant="h6" 
            component="p"
            sx={{ 
              mb: 4,
              opacity: 0.9,
              fontWeight: 'normal'
            }}
          >
            Join thousands of parents who trust Kivity to organize their children's activities.
          </Typography>
          <Button 
            variant="contained" 
            color="secondary"
            size="large"
            onClick={() => navigate('/register')}
            sx={{ 
              py: 1.5,
              px: 5,
              fontSize: '1.1rem',
              fontWeight: 'bold'
            }}
          >
            Get Started For Free
          </Button>
          <Typography 
            variant="body2"
            sx={{ 
              mt: 2,
              opacity: 0.8
            }}
          >
            No credit card required. Premium features available.
          </Typography>
        </Container>
      </Box>

      {/* Footer */}
      <Box 
        component="footer"
        sx={{ 
          bgcolor: 'background.paper', 
          py: 4,
          borderTop: 1,
          borderColor: 'divider'
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4}>
            <Grid item xs={12} md={4}>
              <Typography 
                variant="h6" 
                sx={{ fontWeight: 'bold', mb: 2 }}
              >
                Kivity
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                The smart way to manage your children's activities and reduce family scheduling stress.
              </Typography>
            </Grid>
            <Grid item xs={6} md={2}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Product</Typography>
              <Stack spacing={1}>
                <Typography variant="body2" component="a" sx={{ color: 'text.secondary', textDecoration: 'none' }}>Features</Typography>
                <Typography variant="body2" component="a" sx={{ color: 'text.secondary', textDecoration: 'none' }}>Pricing</Typography>
                <Typography variant="body2" component="a" sx={{ color: 'text.secondary', textDecoration: 'none' }}>FAQ</Typography>
              </Stack>
            </Grid>
            <Grid item xs={6} md={2}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Company</Typography>
              <Stack spacing={1}>
                <Typography variant="body2" component="a" sx={{ color: 'text.secondary', textDecoration: 'none' }}>About</Typography>
                <Typography variant="body2" component="a" sx={{ color: 'text.secondary', textDecoration: 'none' }}>Contact</Typography>
                <Typography variant="body2" component="a" sx={{ color: 'text.secondary', textDecoration: 'none' }}>Privacy</Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>Get the App</Typography>
              <Stack direction="row" spacing={2}>
                <Button variant="outlined" size="small">App Store</Button>
                <Button variant="outlined" size="small">Google Play</Button>
              </Stack>
            </Grid>
          </Grid>
          <Divider sx={{ my: 3 }} />
          <Typography variant="body2" color="text.secondary" align="center">
            © {new Date().getFullYear()} Kivity. All rights reserved.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
};

export default LandingPage; 