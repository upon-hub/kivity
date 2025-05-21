import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  ListItemText,
  TextField,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material';
import {
  AccountCircle as AccountIcon,
  Email as EmailIcon,
  VpnKey as PasswordIcon,
  Notifications as NotificationsIcon,
  Settings as SettingsIcon,
  Save as SaveIcon,
  Edit as EditIcon
} from '@mui/icons-material';

const Profile: React.FC = () => {
  const { user, userProfile, updateUserProfile, updatePassword } = useAuth();
  const navigate = useNavigate();
  
  // Profile form state
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(userProfile?.firstName || '');
  const [lastName, setLastName] = useState(userProfile?.lastName || '');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);
  
  // Password change state
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Update form when userProfile changes
  useEffect(() => {
    if (userProfile) {
      setFirstName(userProfile.firstName || '');
      setLastName(userProfile.lastName || '');
    }
  }, [userProfile]);

  // Get the first letter for the avatar
  const getInitial = () => {
    if (userProfile?.firstName) {
      return userProfile.firstName.charAt(0).toUpperCase();
    }
    if (isEditing) {
      return firstName.charAt(0).toUpperCase() || 'U';
    }
    return user?.email?.charAt(0).toUpperCase() || 'U';
  };

  // Handle profile form submission
  const handleSaveProfile = async () => {
    if (!firstName.trim()) {
      setProfileError('First name is required');
      return;
    }
    
    try {
      setProfileLoading(true);
      setProfileError('');
      
      // Update user profile with first and last name
      await updateUserProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim()
      });
      
      setIsEditing(false);
      setProfileSuccess(true);
    } catch (error: any) {
      setProfileError(error.message || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  // Handle password change
  const handleChangePassword = async () => {
    // Validate passwords
    if (!currentPassword) {
      setPasswordError('Current password is required');
      return;
    }
    if (!newPassword) {
      setPasswordError('New password is required');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    
    try {
      setPasswordLoading(true);
      setPasswordError('');
      
      await updatePassword(currentPassword, newPassword);
      
      setPasswordSuccess(true);
      // Clear form and close dialog
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setPasswordDialogOpen(false);
      }, 1500);
    } catch (error: any) {
      setPasswordError(error.message || 'Failed to update password');
    } finally {
      setPasswordLoading(false);
    }
  };

  // Handle close for success messages
  const handleCloseSuccess = () => {
    setProfileSuccess(false);
    setPasswordSuccess(false);
  };

  return (
    <Container maxWidth="md">
      <Paper elevation={3} sx={{ p: 3, mt: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'center', mb: 3 }}>
          <Avatar 
            sx={{ 
              width: 100, 
              height: 100, 
              bgcolor: 'primary.main',
              fontSize: '2.5rem',
              mb: { xs: 2, sm: 0 },
              mr: { sm: 3 }
            }}
          >
            {getInitial()}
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
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                Account Information
              </Typography>
              
              {!isEditing ? (
                <Button 
                  startIcon={<EditIcon />} 
                  onClick={() => setIsEditing(true)}
                  size="small"
                >
                  Edit
                </Button>
              ) : (
                <Button 
                  startIcon={<SaveIcon />} 
                  onClick={handleSaveProfile}
                  variant="contained" 
                  size="small"
                  disabled={profileLoading}
                >
                  {profileLoading ? <CircularProgress size={24} /> : 'Save'}
                </Button>
              )}
            </Box>
            
            {profileError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {profileError}
              </Alert>
            )}
            
            {isEditing ? (
              <Box component="form" sx={{ mb: 2 }}>
                <TextField
                  label="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  fullWidth
                  margin="normal"
                  required
                />
                <TextField
                  label="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  fullWidth
                  margin="normal"
                />
              </Box>
            ) : (
              <List>
                <ListItem>
                  <ListItemIcon>
                    <AccountIcon />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Name" 
                    secondary={
                      userProfile?.firstName 
                        ? `${userProfile.firstName} ${userProfile.lastName || ''}` 
                        : 'Not set'
                    }
                  />
                </ListItem>
                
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
            )}
            
            <Box sx={{ mt: 2 }}>
              <Button 
                onClick={() => setPasswordDialogOpen(true)}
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
                {userProfile?.isPremium ? (
                  <Box>
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      You are currently on the <strong>Premium Plan</strong>!
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Enjoy all premium features, including co-parent coordination and unlimited child profiles.
                    </Typography>
                  </Box>
                ) : (
                  <Box>
                    <Typography variant="body1">
                      You are currently on the <strong>Free Plan</strong>.
                    </Typography>
                    <Button 
                      variant="contained" 
                      color="primary" 
                      sx={{ mt: 2 }}
                      onClick={() => navigate('/premium-upgrade')}
                    >
                      Upgrade to Premium
                    </Button>
                  </Box>
                )}
              </Paper>
            </Box>
          </Grid>
        </Grid>
      </Paper>
      
      {/* Password Change Dialog */}
      <Dialog open={passwordDialogOpen} onClose={() => setPasswordDialogOpen(false)}>
        <DialogTitle>Change Password</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            To change your password, please enter your current password and choose a new one.
          </DialogContentText>
          
          {passwordError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {passwordError}
            </Alert>
          )}
          
          {passwordSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Password updated successfully!
            </Alert>
          )}
          
          <TextField
            label="Current Password"
            type="password"
            fullWidth
            margin="normal"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoFocus
          />
          <TextField
            label="New Password"
            type="password"
            fullWidth
            margin="normal"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            helperText="Password must be at least 6 characters"
          />
          <TextField
            label="Confirm New Password"
            type="password"
            fullWidth
            margin="normal"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordDialogOpen(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleChangePassword} 
            variant="contained"
            disabled={passwordLoading}
          >
            {passwordLoading ? <CircularProgress size={24} /> : 'Update Password'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Success Snackbar */}
      <Snackbar
        open={profileSuccess}
        autoHideDuration={4000}
        onClose={handleCloseSuccess}
        message="Profile updated successfully!"
      />
    </Container>
  );
};

export default Profile; 