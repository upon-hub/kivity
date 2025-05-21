import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  Grid, 
  Card, 
  CardContent, 
  CardActions,
  Container,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Snackbar,
  Alert,
  useTheme,
  useMediaQuery
} from '@mui/material';
import { 
  CheckCircle as CheckIcon,
  People as PeopleIcon,
  ChildCare as ChildIcon,
  CalendarMonth as CalendarIcon,
  Star as StarIcon,
  ArrowForward as ArrowIcon,
  CreditCard as PaymentIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const PremiumUpgrade: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
  
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' as 'info' | 'success' | 'error' });
  
  const handleUpgrade = () => {
    // This would connect to your payment processing system in a real app
    setSnackbar({
      open: true,
      message: 'Premium upgrade feature coming soon!',
      severity: 'info'
    });
  };
  
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };
  
  // If user is already premium, show different content
  if (userProfile?.isPremium) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Paper 
          elevation={2} 
          sx={{ 
            p: { xs: 3, md: 5 }, 
            textAlign: 'center',
            background: theme.palette.mode === 'dark' 
              ? 'linear-gradient(45deg, rgba(46, 125, 50, 0.2), rgba(56, 142, 60, 0.1))' 
              : 'linear-gradient(45deg, #e8f5e9, #f1f8e9)',
            borderRadius: 2
          }}
        >
          <StarIcon sx={{ fontSize: 60, color: theme.palette.success.main, mb: 2 }} />
          
          <Typography variant="h4" gutterBottom fontWeight="bold" color="success.main">
            You're a Premium Member!
          </Typography>
          
          <Typography variant="h6" sx={{ mb: 3 }}>
            Thank you for supporting Kivity
          </Typography>
          
          <Typography paragraph>
            You have full access to all premium features including co-parent coordination
            and unlimited child profiles.
          </Typography>
          
          <Button 
            variant="contained" 
            color="primary"
            size="large"
            startIcon={<PeopleIcon />}
            onClick={() => navigate('/children')}
            sx={{ mt: 4 }}
          >
            Manage Co-Parents
          </Button>
        </Paper>
      </Container>
    );
  }
  
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Typography 
          variant="h3" 
          component="h1"
          fontWeight="bold"
          sx={{ 
            mb: 2,
            background: 'linear-gradient(45deg, #2196f3, #8e24aa)',
            backgroundClip: 'text',
            textFillColor: 'transparent',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          Upgrade to Premium
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 700, mx: 'auto' }}>
          Enhance your family management experience with premium features designed to make coordination easier
        </Typography>
      </Box>
      
      <Grid container spacing={4} sx={{ mb: 8 }}>
        <Grid item xs={12} md={6}>
          <Card 
            elevation={4}
            sx={{ 
              height: '100%',
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: theme.shadows[8],
              }
            }}
          >
            <Box 
              sx={{ 
                bgcolor: 'primary.main', 
                p: 3,
                display: 'flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              <PeopleIcon sx={{ color: 'white', fontSize: 40 }} />
              <Typography variant="h5" fontWeight="bold" color="white">
                Co-Parent Coordination
              </Typography>
            </Box>
            <CardContent sx={{ p: 4 }}>
              <List>
                {[
                  'Share schedules with co-parents and caregivers',
                  'Send invitations to other parents',
                  'Coordinate activities seamlessly',
                  'Keep everyone on the same page',
                  'Real-time schedule updates'
                ].map((feature, index) => (
                  <ListItem key={index} sx={{ py: 1.5 }}>
                    <ListItemIcon>
                      <CheckIcon color="success" />
                    </ListItemIcon>
                    <ListItemText primary={feature} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Card
            elevation={4}
            sx={{ 
              height: '100%',
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: theme.shadows[8],
              }
            }}
          >
            <Box 
              sx={{ 
                bgcolor: 'secondary.main', 
                p: 3,
                display: 'flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              <ChildIcon sx={{ color: 'white', fontSize: 40 }} />
              <Typography variant="h5" fontWeight="bold" color="white">
                Multi-Child Management
              </Typography>
            </Box>
            <CardContent sx={{ p: 4 }}>
              <List>
                {[
                  'Manage unlimited child profiles',
                  'Color-coded activities per child',
                  'Advanced filtering options',
                  'Custom notifications per child',
                  'Activity recommendations based on interests'
                ].map((feature, index) => (
                  <ListItem key={index} sx={{ py: 1.5 }}>
                    <ListItemIcon>
                      <CheckIcon color="success" />
                    </ListItemIcon>
                    <ListItemText primary={feature} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      <Paper 
        elevation={3} 
        sx={{ 
          p: { xs: 3, md: 5 }, 
          borderRadius: 3,
          background: theme.palette.mode === 'dark' 
            ? 'linear-gradient(135deg, rgba(33, 150, 243, 0.1), rgba(142, 36, 170, 0.1))' 
            : 'linear-gradient(135deg, #e3f2fd, #f3e5f5)',
        }}
      >
        <Grid container spacing={4} alignItems="center">
          <Grid item xs={12} md={7}>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Premium Plan
            </Typography>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
              <Typography variant="h3" fontWeight="bold" color="primary">
                $4.99
              </Typography>
              <Typography variant="subtitle1" color="text.secondary">
                one-time fee
              </Typography>
            </Box>
            
            <Divider sx={{ my: 3 }} />
            
            <Grid container spacing={2}>
              {[
                { icon: <PeopleIcon color="primary" />, text: 'Co-Parent Coordination' },
                { icon: <ChildIcon color="primary" />, text: 'Unlimited Child Profiles' },
                { icon: <CalendarIcon color="primary" />, text: 'Enhanced Calendar Features' },
                { icon: <StarIcon color="primary" />, text: 'Priority Support' }
              ].map((item, index) => (
                <Grid item xs={12} sm={6} key={index}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    {item.icon}
                    <Typography>{item.text}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Grid>
          
          <Grid item xs={12} md={5} sx={{ textAlign: 'center' }}>
            <Button
              variant="contained"
              color="primary"
              size="large"
              fullWidth
              startIcon={<PaymentIcon />}
              onClick={handleUpgrade}
              sx={{ 
                py: 1.5, 
                fontSize: '1.1rem',
                boxShadow: theme.shadows[5],
                '&:hover': {
                  boxShadow: theme.shadows[8],
                }
              }}
            >
              Upgrade Now
            </Button>
            
            <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
              Secure payment • Lifetime access • No recurring fees
            </Typography>
          </Grid>
        </Grid>
      </Paper>
      
      <Box sx={{ mt: 8, textAlign: 'center' }}>
        <Typography variant="h5" gutterBottom>
          Questions about Premium?
        </Typography>
        <Button 
          variant="outlined" 
          endIcon={<ArrowIcon />}
          onClick={() => navigate('/about')}
        >
          Learn More
        </Button>
      </Box>
      
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity} 
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default PremiumUpgrade; 