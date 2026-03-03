import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { uploadUserPhoto, compressImage } from '../services/photoUploadService';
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
  CircularProgress,
  IconButton,
  useTheme
} from '@mui/material';
import {
  AccountCircle as AccountIcon,
  Email as EmailIcon,
  VpnKey as PasswordIcon,
  Notifications as NotificationsIcon,
  Settings as SettingsIcon,
  Save as SaveIcon,
  Edit as EditIcon,
  CameraAlt as CameraIcon,
  PhotoLibrary as PhotoLibraryIcon,
  Close as CloseIcon
} from '@mui/icons-material';

const Profile: React.FC = () => {
  const { user, userProfile, updateUserProfile, updatePassword } = useAuth();
  const { t } = useLanguage();
  const theme = useTheme();
  const navigate = useNavigate();

  // Profile form state
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(userProfile?.firstName || '');
  const [lastName, setLastName] = useState(userProfile?.lastName || '');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Avatar upload state
  const [imageUploading, setImageUploading] = useState(false);
  const [photoSourceDialogOpen, setPhotoSourceDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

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

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setProfileError(t('profile.errorUploadImage'));
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setProfileError(t('profile.errorImageSize'));
      return;
    }

    setImageUploading(true);
    setProfileError('');

    try {
      if (!user?.uid) {
        throw new Error('User not authenticated');
      }

      // Compress the image before uploading
      const compressedFile = await compressImage(file, 800, 800, 0.8);

      // Upload to Supabase Storage and get download URL
      const downloadURL = await uploadUserPhoto(
        user.uid,
        compressedFile,
        userProfile?.photoURL
      );

      // Update user profile with new photo URL
      await updateUserProfile({
        photoURL: downloadURL
      });

      setProfileSuccess(true);
      setImageUploading(false);

      // Clear file input
      if (event.target) {
        event.target.value = '';
      }
    } catch (error: any) {
      console.error('Error uploading image:', error);
      setProfileError(error.message || t('profile.errorUploadingImage'));
      setImageUploading(false);
    }
  };

  const handleAvatarClick = () => {
    setPhotoSourceDialogOpen(true);
  };

  const handleCameraCapture = () => {
    setPhotoSourceDialogOpen(false);
    cameraInputRef.current?.click();
  };

  const handleFileUpload = () => {
    setPhotoSourceDialogOpen(false);
    fileInputRef.current?.click();
  };

  const removePhoto = async () => {
    try {
      setProfileLoading(true);
      await updateUserProfile({
        photoURL: ''
      });
      setProfileSuccess(true);
    } catch (error: any) {
      setProfileError(error.message || t('profile.errorRemovingPhoto'));
    } finally {
      setProfileLoading(false);
    }
  };

  // Handle profile form submission
  const handleSaveProfile = async () => {
    if (!firstName.trim()) {
      setProfileError(t('profile.errorFirstNameRequired'));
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
      setProfileError(error.message || t('profile.errorUpdateProfile'));
    } finally {
      setProfileLoading(false);
    }
  };

  // Handle password change
  const handleChangePassword = async () => {
    // Validate passwords
    if (!currentPassword) {
      setPasswordError(t('profile.errorCurrentPassword'));
      return;
    }
    if (!newPassword) {
      setPasswordError(t('profile.errorNewPassword'));
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError(t('profile.errorPasswordLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('profile.errorPasswordMismatch'));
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
      setPasswordError(error.message || t('profile.errorUpdatePassword'));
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
          <Box sx={{ position: 'relative', mb: { xs: 2, sm: 0 }, mr: { sm: 3 } }}>
            <Avatar
              src={userProfile?.photoURL || undefined}
              sx={{
                width: 100,
                height: 100,
                bgcolor: 'primary.main',
                fontSize: '2.5rem',
                cursor: 'pointer',
                '&:hover': {
                  opacity: 0.8
                }
              }}
              onClick={handleAvatarClick}
            >
              {!userProfile?.photoURL && getInitial()}
            </Avatar>
            {imageUploading && (
              <CircularProgress
                size={40}
                sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)'
                }}
              />
            )}
            <IconButton
              sx={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                backgroundColor: 'primary.main',
                color: 'white',
                '&:hover': {
                  backgroundColor: 'primary.dark'
                }
              }}
              onClick={handleAvatarClick}
              size="small"
            >
              <CameraIcon />
            </IconButton>
            {/* Hidden file input for gallery/file upload */}
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              ref={fileInputRef}
              style={{ display: 'none' }}
            />
            {/* Hidden file input for camera capture */}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageUpload}
              ref={cameraInputRef}
              style={{ display: 'none' }}
            />
          </Box>


          <Box>
            <Typography
              variant="h4"
              gutterBottom
              sx={{
                fontWeight: 800,
                fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                background: theme.palette.mode === 'dark'
                  ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
                  : 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                letterSpacing: '-0.02em',
              }}
            >
              👤 {t('profile.title')}
            </Typography>
            <Typography variant="body1" color="textSecondary">
              {t('profile.subtitle')}
            </Typography>
            {userProfile?.photoURL && (
              <Box sx={{ mt: 2 }}>
                <Button
                  variant="outlined"
                  size="small"
                  color="error"
                  onClick={removePhoto}
                  disabled={profileLoading}
                >
                  {t('profile.removePhoto')}
                </Button>
              </Box>
            )}
          </Box>
        </Box>

        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                {t('profile.accountInfo')}
              </Typography>

              {!isEditing ? (
                <Button
                  startIcon={<EditIcon />}
                  onClick={() => setIsEditing(true)}
                  size="small"
                >
                  {t('profile.edit')}
                </Button>
              ) : (
                <Button
                  startIcon={<SaveIcon />}
                  onClick={handleSaveProfile}
                  variant="contained"
                  size="small"
                  disabled={profileLoading}
                >
                  {profileLoading ? <CircularProgress size={24} /> : t('profile.save')}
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
                  label={t('profile.firstName')}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  fullWidth
                  margin="normal"
                  required
                />
                <TextField
                  label={t('profile.lastName')}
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
                    primary={t('profile.name')}
                    secondary={
                      userProfile?.firstName
                        ? `${userProfile.firstName} ${userProfile.lastName || ''}`
                        : t('profile.notSet')
                    }
                  />
                </ListItem>

                <ListItem>
                  <ListItemIcon>
                    <EmailIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={t('profile.email')}
                    secondary={user?.email || t('profile.notAvailable')}
                  />
                </ListItem>

                <ListItem>
                  <ListItemIcon>
                    <AccountIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={t('profile.accountCreated')}
                    secondary={user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : t('profile.notAvailable')}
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
                {t('profile.changePassword')}
              </Button>

              <Button
                component={Link}
                to="/settings"
                startIcon={<SettingsIcon />}
                variant="outlined"
                sx={{ mb: 1 }}
              >
                {t('profile.settings')}
              </Button>
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>
              {t('profile.notifications')}
            </Typography>

            <Paper variant="outlined" sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <NotificationsIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="body1">
                  {t('profile.notificationSettings')}
                </Typography>
              </Box>

              <Typography variant="body2" color="textSecondary" paragraph>
                {t('profile.notificationDesc')}
              </Typography>

              <Button
                component={Link}
                to="/notification-settings"
                variant="contained"
                size="small"
              >
                {t('profile.configureNotifications')}
              </Button>
            </Paper>


            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                {t('profile.premiumAccess') || 'Premium Access'}
              </Typography>

              <Paper variant="outlined" sx={{ p: 2 }}>
                {userProfile?.isPremium ? (
                  <Box>
                    <Typography variant="body1" sx={{ mb: 1, fontWeight: 'bold', color: 'primary.main' }}>
                      {t('profile.lifetimeAccessActive') || 'Lifetime Access Active'}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {t('profile.premiumDesc') || 'You have full access to all premium features forever.'}
                    </Typography>
                  </Box>
                ) : (
                  <Box>
                    <Typography variant="body1" dangerouslySetInnerHTML={{ __html: t('profile.freePlan') }} />
                    <Button
                      variant="contained"
                      color="primary"
                      sx={{ mt: 2 }}
                      onClick={() => navigate('/premium-upgrade')}
                    >
                      {t('profile.upgradeToPremium')}
                    </Button>
                  </Box>
                )}
              </Paper>
            </Box>
          </Grid>
        </Grid>
      </Paper>


      {/* Photo Source Selection Dialog */}
      <Dialog
        open={photoSourceDialogOpen}
        onClose={() => setPhotoSourceDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {t('profile.selectPhotoSource') || 'Select Photo Source'}
            <IconButton
              edge="end"
              color="inherit"
              onClick={() => setPhotoSourceDialogOpen(false)}
              aria-label="close"
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, py: 2 }}>
            <Button
              variant="outlined"
              size="large"
              startIcon={<CameraIcon />}
              onClick={handleCameraCapture}
              fullWidth
              sx={{ py: 2 }}
            >
              {t('profile.takePhoto') || 'Take Photo'}
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<PhotoLibraryIcon />}
              onClick={handleFileUpload}
              fullWidth
              sx={{ py: 2 }}
            >
              {t('profile.chooseFromGallery') || 'Choose from Gallery'}
            </Button>
          </Box>
        </DialogContent>
      </Dialog>

      {/* Password Change Dialog */}
      <Dialog open={passwordDialogOpen} onClose={() => setPasswordDialogOpen(false)}>
        <DialogTitle>{t('profile.changePasswordTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {t('profile.changePasswordDesc')}
          </DialogContentText>

          {passwordError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {passwordError}
            </Alert>
          )}

          {passwordSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {t('profile.passwordUpdated')}
            </Alert>
          )}

          <TextField
            label={t('profile.currentPassword')}
            type="password"
            fullWidth
            margin="normal"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoFocus
          />
          <TextField
            label={t('profile.newPassword')}
            type="password"
            fullWidth
            margin="normal"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            helperText={t('profile.passwordMinLength')}
          />
          <TextField
            label={t('profile.confirmPassword')}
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
            {t('profile.cancel')}
          </Button>
          <Button
            onClick={handleChangePassword}
            variant="contained"
            disabled={passwordLoading}
          >
            {passwordLoading ? <CircularProgress size={24} /> : t('profile.updatePassword')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success Snackbar */}
      <Snackbar
        open={profileSuccess}
        autoHideDuration={4000}
        onClose={handleCloseSuccess}
        message={t('profile.profileUpdated')}
      />
    </Container>
  );
};

export default Profile; 