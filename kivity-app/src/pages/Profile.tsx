import React, { useState, useEffect, useRef } from 'react';
import DOMPurify from 'dompurify';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { uploadUserPhoto, compressImage } from '../services/photoUploadService';
import { hasFamilyAccess, hasFamilyPlusAccess, tierLabel } from '../utils/tierUtils';
import {
  Box,
  Typography,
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
  Stack,
  useTheme,
  Chip,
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
  Close as CloseIcon,
} from '@mui/icons-material';

const Profile: React.FC = () => {
  const { user, userProfile, updateUserProfile, updatePassword, isOAuthUser } = useAuth();
  const { t } = useLanguage();
  const theme = useTheme();
  const navigate = useNavigate();
  const isDarkMode = theme.palette.mode === 'dark';

  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(userProfile?.firstName || '');
  const [lastName, setLastName] = useState(userProfile?.lastName || '');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);

  const [imageUploading, setImageUploading] = useState(false);
  const [photoSourceDialogOpen, setPhotoSourceDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setFirstName(userProfile.firstName || '');
      setLastName(userProfile.lastName || '');
    }
  }, [userProfile]);

  const getInitial = () => {
    if (userProfile?.firstName) return userProfile.firstName.charAt(0).toUpperCase();
    if (isEditing) return firstName.charAt(0).toUpperCase() || 'U';
    return user?.email?.charAt(0).toUpperCase() || 'U';
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileError(t('profile.errorUploadImage'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError(t('profile.errorImageSize'));
      return;
    }

    setImageUploading(true);
    setProfileError('');

    try {
      if (!user?.uid) throw new Error('User not authenticated');
      const compressedFile = await compressImage(file, 800, 800, 0.8);
      const downloadURL = await uploadUserPhoto(user.uid, compressedFile, userProfile?.photoURL);
      await updateUserProfile({ photoURL: downloadURL });
      setProfileSuccess(true);
      if (event.target) event.target.value = '';
    } catch (error: any) {
      setProfileError(error.message || t('profile.errorUploadingImage'));
    } finally {
      setImageUploading(false);
    }
  };

  const handleAvatarClick = () => setPhotoSourceDialogOpen(true);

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
      await updateUserProfile({ photoURL: '' });
      setProfileSuccess(true);
    } catch (error: any) {
      setProfileError(error.message || t('profile.errorRemovingPhoto'));
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!firstName.trim()) {
      setProfileError(t('profile.errorFirstNameRequired'));
      return;
    }
    try {
      setProfileLoading(true);
      setProfileError('');
      await updateUserProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
      setIsEditing(false);
      setProfileSuccess(true);
    } catch (error: any) {
      setProfileError(error.message || t('profile.errorUpdateProfile'));
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword) { setPasswordError(t('profile.errorCurrentPassword')); return; }
    if (!newPassword) { setPasswordError(t('profile.errorNewPassword')); return; }
    if (newPassword.length < 6) { setPasswordError(t('profile.errorPasswordLength')); return; }
    if (newPassword !== confirmPassword) { setPasswordError(t('profile.errorPasswordMismatch')); return; }

    try {
      setPasswordLoading(true);
      setPasswordError('');
      await updatePassword(currentPassword, newPassword);
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordDialogOpen(false), 1500);
    } catch (error: any) {
      setPasswordError(error.message || t('profile.errorUpdatePassword'));
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <Box sx={{
      p: 0,
      maxWidth: '1200px',
      mx: 'auto',
      minHeight: '100vh',
      color: isDarkMode ? '#EAEAEA' : '#333333',
    }}>
      {/* Title row */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            background: isDarkMode
              ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
              : 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {t('profile.title')}
        </Typography>
      </Box>

      {/* Avatar / identity card */}
      <Paper sx={{ p: 3, mb: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ xs: 'center', sm: 'flex-start' }}>
          <Box sx={{ position: 'relative', flexShrink: 0 }}>
            <Avatar
              src={userProfile?.photoURL || undefined}
              sx={{
                width: 96,
                height: 96,
                bgcolor: 'primary.main',
                fontSize: '2.5rem',
                cursor: 'pointer',
                '&:hover': { opacity: 0.85 },
              }}
              onClick={handleAvatarClick}
            >
              {!userProfile?.photoURL && getInitial()}
            </Avatar>
            {imageUploading && (
              <CircularProgress size={40} sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
            )}
            <IconButton
              size="small"
              onClick={handleAvatarClick}
              sx={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': { bgcolor: 'primary.dark' },
              }}
            >
              <CameraIcon fontSize="small" />
            </IconButton>
            <input type="file" accept="image/*" onChange={handleImageUpload} ref={fileInputRef} style={{ display: 'none' }} />
            <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} ref={cameraInputRef} style={{ display: 'none' }} />
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" fontWeight={700} sx={{ wordBreak: 'break-word' }}>
              {userProfile?.firstName
                ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim()
                : user?.email || ''}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {t('profile.subtitle')}
            </Typography>
            {userProfile?.photoURL && (
              <Button variant="outlined" size="small" color="error" onClick={removePhoto} disabled={profileLoading}>
                {t('profile.removePhoto')}
              </Button>
            )}
          </Box>
        </Stack>
      </Paper>

      {profileError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setProfileError('')}>
          {profileError}
        </Alert>
      )}

      {/* Main two-column grid */}
      <Grid container spacing={2}>
        {/* Left — account info */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1" fontWeight={700}>
                {t('profile.accountInfo')}
              </Typography>
              {!isEditing ? (
                <Button startIcon={<EditIcon />} size="small" onClick={() => setIsEditing(true)}>
                  {t('profile.edit')}
                </Button>
              ) : (
                <Button
                  startIcon={<SaveIcon />}
                  variant="contained"
                  size="small"
                  onClick={handleSaveProfile}
                  disabled={profileLoading}
                >
                  {profileLoading ? <CircularProgress size={20} /> : t('profile.save')}
                </Button>
              )}
            </Box>

            {isEditing ? (
              <Box component="form">
                <TextField
                  label={t('profile.firstName')}
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  fullWidth
                  margin="normal"
                  required
                  size="small"
                />
                <TextField
                  label={t('profile.lastName')}
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  fullWidth
                  margin="normal"
                  size="small"
                />
                <Button size="small" sx={{ mt: 1 }} onClick={() => setIsEditing(false)}>
                  {t('profile.cancel')}
                </Button>
              </Box>
            ) : (
              <List disablePadding>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 36 }}><AccountIcon fontSize="small" /></ListItemIcon>
                  <ListItemText
                    primary={t('profile.name')}
                    secondary={userProfile?.firstName ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim() : t('profile.notSet')}
                    primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                    secondaryTypographyProps={{ variant: 'body1' }}
                  />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 36 }}><EmailIcon fontSize="small" /></ListItemIcon>
                  <ListItemText
                    primary={t('profile.email')}
                    secondary={user?.email || t('profile.notAvailable')}
                    primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                    secondaryTypographyProps={{ variant: 'body1' }}
                  />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 36 }}><AccountIcon fontSize="small" /></ListItemIcon>
                  <ListItemText
                    primary={t('profile.accountCreated')}
                    secondary={user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : t('profile.notAvailable')}
                    primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                    secondaryTypographyProps={{ variant: 'body1' }}
                  />
                </ListItem>
              </List>
            )}

            <Divider sx={{ my: 2 }} />

            <Stack direction="row" spacing={1} flexWrap="wrap">
              {!isOAuthUser && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<PasswordIcon />}
                  onClick={() => setPasswordDialogOpen(true)}
                >
                  {t('profile.changePassword')}
                </Button>
              )}
              <Button
                component={Link}
                to="/settings"
                variant="outlined"
                size="small"
                startIcon={<SettingsIcon />}
              >
                {t('profile.settings')}
              </Button>
            </Stack>
          </Paper>
        </Grid>

        {/* Right — notifications + premium */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <NotificationsIcon sx={{ mr: 1, color: 'primary.main' }} fontSize="small" />
              <Typography variant="subtitle1" fontWeight={700}>
                {t('profile.notifications')}
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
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

          <Paper sx={{ p: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>
              {t('profile.premiumAccess') || 'Plan'}
            </Typography>
            <Chip
              label={tierLabel(userProfile?.tier, userProfile?.isPremium)}
              color={hasFamilyAccess(userProfile?.tier, userProfile?.isPremium) ? 'primary' : 'default'}
              size="small"
              sx={{ mb: 1.5 }}
            />
            {hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium) ? (
              <Box>
                <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ mb: 0.5 }}>
                  Family+ — All Features Active
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Lifetime access to all Kivity features.
                </Typography>
              </Box>
            ) : hasFamilyAccess(userProfile?.tier, userProfile?.isPremium) ? (
              <Box>
                <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ mb: 0.5 }}>
                  Family Plan — Active
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  Unlimited children and co-parent coordination included.
                </Typography>
                <Button variant="outlined" size="small" onClick={() => navigate('/premium-upgrade')}>
                  Upgrade to Family+
                </Button>
              </Box>
            ) : (
              <Box>
                <Typography variant="body2" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(t('profile.freePlan')) }} sx={{ mb: 2 }} />
                <Button variant="contained" size="small" onClick={() => navigate('/premium-upgrade')}>
                  View Plans
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Photo source dialog */}
      <Dialog open={photoSourceDialogOpen} onClose={() => setPhotoSourceDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {t('profile.selectPhotoSource')}
            <IconButton size="small" onClick={() => setPhotoSourceDialogOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Button variant="outlined" size="large" startIcon={<CameraIcon />} onClick={handleCameraCapture} fullWidth sx={{ py: 1.5 }}>
              {t('profile.takePhoto')}
            </Button>
            <Button variant="outlined" size="large" startIcon={<PhotoLibraryIcon />} onClick={handleFileUpload} fullWidth sx={{ py: 1.5 }}>
              {t('profile.chooseFromGallery')}
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>

      {/* Password change dialog — email users only */}
      {!isOAuthUser && <Dialog open={passwordDialogOpen} onClose={() => setPasswordDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('profile.changePasswordTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {t('profile.changePasswordDesc')}
          </DialogContentText>
          {passwordError && <Alert severity="error" sx={{ mb: 2 }}>{passwordError}</Alert>}
          {passwordSuccess && <Alert severity="success" sx={{ mb: 2 }}>{t('profile.passwordUpdated')}</Alert>}
          <TextField
            label={t('profile.currentPassword')}
            type="password"
            fullWidth
            margin="normal"
            size="small"
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            autoFocus
          />
          <TextField
            label={t('profile.newPassword')}
            type="password"
            fullWidth
            margin="normal"
            size="small"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            helperText={t('profile.passwordMinLength')}
          />
          <TextField
            label={t('profile.confirmPassword')}
            type="password"
            fullWidth
            margin="normal"
            size="small"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button size="small" onClick={() => setPasswordDialogOpen(false)}>
            {t('profile.cancel')}
          </Button>
          <Button variant="contained" size="small" onClick={handleChangePassword} disabled={passwordLoading}>
            {passwordLoading ? <CircularProgress size={20} /> : t('profile.updatePassword')}
          </Button>
        </DialogActions>
      </Dialog>}

      <Snackbar
        open={profileSuccess}
        autoHideDuration={4000}
        onClose={() => setProfileSuccess(false)}
        message={t('profile.profileUpdated')}
      />
    </Box>
  );
};

export default Profile;
