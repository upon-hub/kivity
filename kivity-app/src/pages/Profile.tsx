import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Container, 
  Typography, 
  Box, 
  Paper, 
  Avatar, 
  Button, 
  Grid, 
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import {
  AccountCircle as AccountIcon,
  Email as EmailIcon,
  VpnKey as PasswordIcon,
  Notifications as NotificationsIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';

const Profile: React.FC = () => {
  const { user } = useAuth();

  return (
    <Container maxWidth="md">
      <Paper elevation={3} sx={{ p: 3, mt: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'center', mb: 3 }}>
          <Avatar 
            sx={{ 
              width: 100, 
              height: 100, 
              bgcolor: 'primary.main',
              fontSize: '2rem',
              mb: { xs: 2, sm: 0 },
              mr: { sm: 3 }
            }}
          >
            {user?.email?.charAt(0).toUpperCase() || 'U'}
          </Avatar>
          
          <Box>
            <Typography variant="h4" gutterBottom>
              User Profile
            </Typography>
            <Typography variant="body1" color="textSecondary">
              Manage your account information and settings
            </Typography>
          </Box>
        </Box>
        
        <Divider sx={{ mb: 3 }} />
        
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>
              Account Information
            </Typography>
            
            <List>
              <ListItem>
                <ListItemIcon>
                  <EmailIcon />
                </ListItemIcon>
                <ListItemText 
                  primary="Email" 
                  secondary={user?.email || 'Not available'} 
                />
              </ListItem>
              
              <ListItem>
                <ListItemIcon>
                  <AccountIcon />
                </ListItemIcon>
                <ListItemText 
                  primary="Account created" 
                  secondary={user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'Not available'} 
                />
              </ListItem>
            </List>
            
            <Box sx={{ mt: 2 }}>
              <Button 
                component={Link} 
                to="/change-password" 
                startIcon={<PasswordIcon />}
                variant="outlined"
                sx={{ mr: 2, mb: 1 }}
              >
                Change Password
              </Button>
              
              <Button 
                component={Link} 
                to="/settings" 
                startIcon={<SettingsIcon />}
                variant="outlined"
                sx={{ mb: 1 }}
              >
                Settings
              </Button>
            </Box>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>
              Notifications
            </Typography>
            
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <NotificationsIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="body1">
                  Notification Settings
                </Typography>
              </Box>
              
              <Typography variant="body2" color="textSecondary" paragraph>
                Configure how you want to receive notifications about your children's activities.
              </Typography>
              
              <Button 
                component={Link} 
                to="/notification-settings"
                variant="contained"
                size="small"
              >
                Configure Notifications
              </Button>
            </Paper>
            
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Subscription
              </Typography>
              
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="body2" paragraph>
                  You are currently on the <strong>Free Plan</strong>.
                </Typography>
                
                <Button 
                  variant="contained" 
                  color="primary"
                  component={Link}
                  to="/upgrade"
                >
                  Upgrade to Premium
                </Button>
              </Paper>
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default Profile; 