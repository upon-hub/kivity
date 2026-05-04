import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  Typography,
  TextField,
  Stepper,
  Step,
  StepLabel,
  Paper,
  Grid,
  Avatar,
  Chip,
  alpha,
  useTheme,
  useMediaQuery,
  LinearProgress,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stack,
  Fade,
  Tooltip,
  Alert,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Person as PersonIcon,
  ChildCare as ChildIcon,
  Settings as SettingsIcon,
  Event as EventIcon,
  Celebration as CelebrationIcon,
  ArrowForward as NextIcon,
  ArrowBack as BackIcon,
  Close as CloseIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import Confetti from 'react-confetti';
import { useAuth } from '../contexts/AuthContext';
import { createChildProfile } from '../services/childProfileService';
import { createActivity } from '../services/activityService';
import { updateUserProfile } from '../services/userService';
import { Child } from '../types/child';
import { CHILD_COLORS, CHILD_COLOR_VALUES } from '../constants/childColors';

interface OnboardingWizardProps {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  onRefreshProfile?: () => void;
}

const COMMON_TIMEZONES = [
  'Pacific/Auckland',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Australia/Perth',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Asia/Kolkata',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Vancouver',
];

const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  open,
  onClose,
  onComplete,
  onRefreshProfile,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useAuth();
  const [activeStep, setActiveStep] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [loading, setLoading] = useState(false);

  // Step 0: Profile form state
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
  });

  // Step 1: Child form state
  const [childData, setChildData] = useState({
    name: '',
    age: '',
    gender: 'other' as 'male' | 'female' | 'other',
    colorCode: CHILD_COLOR_VALUES[0],
  });

  // Step 2: Preferences state
  const [detectedTimezone] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return 'Pacific/Auckland';
    }
  });
  const [timezone, setTimezone] = useState(detectedTimezone);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(false);

  // Step 3: Activity form state
  const [activityData, setActivityData] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '15:00',
    endTime: '16:00',
    location: '',
  });

  // Created child reference
  const [createdChild, setCreatedChild] = useState<Child | null>(null);

  // Error state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const steps = [
    {
      label: 'Your Name',
      icon: <PersonIcon />,
      description: 'Tell us who you are',
    },
    {
      label: 'Add Child',
      icon: <ChildIcon />,
      description: 'Build your family roster',
    },
    {
      label: 'Preferences',
      icon: <SettingsIcon />,
      description: 'Set your defaults',
    },
    {
      label: 'First Activity',
      icon: <EventIcon />,
      description: 'Organize your schedule',
    },
    {
      label: 'All Set',
      icon: <CelebrationIcon />,
      description: 'Welcome to Kivity',
    },
  ];

  const handleNext = async () => {
    setErrorMessage(null);
    if (activeStep === 0) {
      await handleSaveProfile();
    } else if (activeStep === 1) {
      await handleSaveChild();
    } else if (activeStep === 2) {
      await handleSavePreferences();
    } else if (activeStep === 3) {
      await handleSaveActivity();
    } else {
      await handleComplete();
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
    setErrorMessage(null);
  };

  const handleSaveProfile = async () => {
    if (!user) {
      setErrorMessage('You must be signed in. Please refresh and try again.');
      return;
    }

    if (!profileData.firstName.trim()) {
      setNameError('First name is required');
      return;
    }
    setNameError(null);

    setLoading(true);
    try {
      await updateUserProfile(user.uid, {
        firstName: profileData.firstName.trim(),
        lastName: profileData.lastName.trim(),
        preferences: { timezone },
      });
      setActiveStep(1);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Could not save profile';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveChild = async () => {
    setNameError(null);

    if (!user) {
      setErrorMessage('You must be signed in to add a child. Please refresh and try again.');
      return;
    }

    if (!childData.name.trim()) {
      setNameError("Child's name is required");
      return;
    }

    setLoading(true);
    try {
      const newChildData = {
        name: childData.name.trim(),
        age: childData.age ? parseInt(childData.age) : undefined,
        gender: childData.gender,
        colorCode: childData.colorCode,
        parentId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        interests: [],
      };

      const createdChildResult = await createChildProfile(newChildData, user.uid);
      setCreatedChild(createdChildResult);
      setActiveStep(2);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Could not save child';
      setErrorMessage(`Could not save child: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await updateUserProfile(user.uid, {
        preferences: {
          timezone,
          emailNotifications,
          pushNotifications,
          theme: 'system',
        },
      });

      // Request push notification permission if enabled
      if (pushNotifications && 'Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          // Permission request failed — non-critical
        }
      }

      setActiveStep(3);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Could not save preferences';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveActivity = async () => {
    if (!user || !createdChild || !activityData.title.trim() || !createdChild.id) return;

    setLoading(true);
    try {
      const newActivity = {
        title: activityData.title.trim(),
        description: '',
        parentId: user.uid,
        date: activityData.date,
        startTime: activityData.startTime,
        endTime: activityData.endTime,
        location: activityData.location.trim(),
        childId: createdChild.id,
        children: [createdChild.id],
        isRecurring: false,
        recurrence: null,
        isCompleted: false,
        status: 'pending' as const,
        color: createdChild.colorCode,
        notes: '',
      };

      await createActivity(newActivity, user.uid);
      setActiveStep(4);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 5000);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Could not save activity';
      setErrorMessage(`Could not save activity: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (user) {
      try {
        await updateUserProfile(user.uid, { preferences: { onboardingCompleted: true } });
      } catch {
        // Non-critical — localStorage is the fast path
      }
    }
    onComplete();
    if (onRefreshProfile) onRefreshProfile();
  };

  const handleSkip = () => {
    // Skip sets localStorage (handled by parent) but NOT the DB flag
    onClose();
  };

  const isNextDisabled = () => {
    if (loading) return true;
    if (activeStep === 0) return !profileData.firstName.trim();
    if (activeStep === 1) return !childData.name.trim();
    if (activeStep === 3) return !activityData.title.trim();
    return false;
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Fade in timeout={500}>
            <Box>
              <Typography variant="h5" sx={{ mb: 1, fontWeight: 700, textAlign: 'center' }}>
                Welcome to Kivity
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 4, textAlign: 'center' }}>
                Your family scheduling starts here. <br />
                <strong>First, tell us your name.</strong>
              </Typography>

              <Stack spacing={3}>
                {errorMessage && (
                  <Alert severity="error" onClose={() => setErrorMessage(null)}>
                    {errorMessage}
                  </Alert>
                )}

                <TextField
                  fullWidth
                  label="First Name"
                  value={profileData.firstName}
                  onChange={(e) => {
                    setProfileData({ ...profileData, firstName: e.target.value });
                    if (nameError) setNameError(null);
                  }}
                  placeholder="Your first name"
                  autoFocus
                  required
                  error={!!nameError}
                  helperText={nameError}
                />

                <TextField
                  fullWidth
                  label="Last Name (optional)"
                  value={profileData.lastName}
                  onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                  placeholder="Your last name"
                />
              </Stack>
            </Box>
          </Fade>
        );

      case 1:
        return (
          <Fade in timeout={500}>
            <Box>
              <Typography variant="h5" sx={{ mb: 1, fontWeight: 700, textAlign: 'center' }}>
                End the Scheduling Chaos
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 4, textAlign: 'center' }}>
                The first step to peace of mind is knowing who needs to be where. <br />
                <strong>Let's add your first child to the system.</strong>
              </Typography>

              <Stack spacing={3}>
                {errorMessage && (
                  <Alert severity="error" onClose={() => setErrorMessage(null)}>
                    {errorMessage}
                  </Alert>
                )}

                <TextField
                  fullWidth
                  label="Child's Name"
                  value={childData.name}
                  onChange={(e) => {
                    setChildData({ ...childData, name: e.target.value });
                    if (nameError) setNameError(null);
                  }}
                  placeholder="Enter child's name"
                  autoFocus
                  required
                  error={!!nameError}
                  helperText={nameError}
                />

                <TextField
                  fullWidth
                  label="Age (optional)"
                  type="number"
                  value={childData.age}
                  onChange={(e) => setChildData({ ...childData, age: e.target.value })}
                  placeholder="Enter age"
                  inputProps={{ min: 0, max: 18 }}
                />

                <FormControl fullWidth>
                  <InputLabel>Gender (optional)</InputLabel>
                  <Select
                    value={childData.gender}
                    label="Gender (optional)"
                    onChange={(e) =>
                      setChildData({
                        ...childData,
                        gender: e.target.value as 'male' | 'female' | 'other',
                      })
                    }
                  >
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>

                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                    Color Code (Visual Organization)
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {CHILD_COLORS.map(({ label, value }) => (
                      <Tooltip key={value} title={label} placement="top">
                        <Avatar
                          sx={{
                            bgcolor: value,
                            width: 40,
                            height: 40,
                            cursor: 'pointer',
                            border:
                              childData.colorCode === value
                                ? `3px solid ${theme.palette.primary.main}`
                                : '3px solid transparent',
                            outline:
                              childData.colorCode === value
                                ? `2px solid ${alpha(theme.palette.primary.main, 0.3)}`
                                : 'none',
                            transition: 'all 0.2s',
                            '&:hover': {
                              transform: 'scale(1.15)',
                              boxShadow: `0 4px 12px ${alpha(value, 0.5)}`,
                            },
                          }}
                          onClick={() => setChildData({ ...childData, colorCode: value })}
                        >
                          {childData.colorCode === value && (
                            <CheckIcon sx={{ fontSize: 20, color: 'white' }} />
                          )}
                        </Avatar>
                      </Tooltip>
                    ))}
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </Fade>
        );

      case 2:
        return (
          <Fade in timeout={500}>
            <Box>
              <Typography variant="h5" sx={{ mb: 1, fontWeight: 700, textAlign: 'center' }}>
                Your Preferences
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 4, textAlign: 'center' }}>
                We'll use these to keep you informed at the right time.
              </Typography>

              <Stack spacing={3}>
                {errorMessage && (
                  <Alert severity="error" onClose={() => setErrorMessage(null)}>
                    {errorMessage}
                  </Alert>
                )}

                <FormControl fullWidth>
                  <InputLabel>Timezone</InputLabel>
                  <Select
                    value={timezone}
                    label="Timezone"
                    onChange={(e) => setTimezone(e.target.value)}
                  >
                    {/* Show detected timezone first if not in common list */}
                    {!COMMON_TIMEZONES.includes(detectedTimezone) && (
                      <MenuItem value={detectedTimezone}>
                        {detectedTimezone} (detected)
                      </MenuItem>
                    )}
                    {COMMON_TIMEZONES.map((tz) => (
                      <MenuItem key={tz} value={tz}>
                        {tz}{tz === detectedTimezone ? ' (detected)' : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: alpha(theme.palette.primary.main, 0.04),
                    border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
                    Notifications
                  </Typography>

                  <FormControlLabel
                    control={
                      <Switch
                        checked={emailNotifications}
                        onChange={(e) => setEmailNotifications(e.target.checked)}
                        color="primary"
                      />
                    }
                    label="Email reminders"
                    sx={{ display: 'flex', mb: 1 }}
                  />

                  <FormControlLabel
                    control={
                      <Switch
                        checked={pushNotifications}
                        onChange={(e) => setPushNotifications(e.target.checked)}
                        color="primary"
                      />
                    }
                    label="Push notifications"
                    sx={{ display: 'flex' }}
                  />

                  {pushNotifications && 'Notification' in window && Notification.permission === 'denied' && (
                    <Alert severity="info" sx={{ mt: 1 }}>
                      Push notifications are blocked by your browser. You can enable them in your browser settings.
                    </Alert>
                  )}
                </Paper>
              </Stack>
            </Box>
          </Fade>
        );

      case 3:
        return (
          <Fade in timeout={500}>
            <Box>
              <Typography variant="h5" sx={{ mb: 1, fontWeight: 700, textAlign: 'center' }}>
                Build Your Family System
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 4, textAlign: 'center' }}>
                Chaos happens when plans are in your head. <br />
                <strong>Put them in Kivity and never miss a beat again.</strong>
              </Typography>

              {errorMessage && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMessage(null)}>
                  {errorMessage}
                </Alert>
              )}

              <Stack spacing={3}>
                <TextField
                  fullWidth
                  label="Activity Title"
                  value={activityData.title}
                  onChange={(e) => setActivityData({ ...activityData, title: e.target.value })}
                  placeholder="e.g., Soccer Practice, Doctor Appointment"
                  autoFocus
                />

                <TextField
                  fullWidth
                  label="Date"
                  type="date"
                  value={activityData.date}
                  onChange={(e) => setActivityData({ ...activityData, date: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />

                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Start Time"
                      type="time"
                      value={activityData.startTime}
                      onChange={(e) =>
                        setActivityData({ ...activityData, startTime: e.target.value })
                      }
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="End Time"
                      type="time"
                      value={activityData.endTime}
                      onChange={(e) =>
                        setActivityData({ ...activityData, endTime: e.target.value })
                      }
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                </Grid>

                <TextField
                  fullWidth
                  label="Location (optional)"
                  value={activityData.location}
                  onChange={(e) => setActivityData({ ...activityData, location: e.target.value })}
                  placeholder="e.g., School, Park, Doctor's Office"
                />

                {/* Quick Templates */}
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                    Quick Templates
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {[
                      'Soccer Practice',
                      'School Event',
                      'Doctor Appointment',
                      'Birthday Party',
                      'Music Lesson',
                    ].map((template) => (
                      <Chip
                        key={template}
                        label={template}
                        onClick={() =>
                          setActivityData({ ...activityData, title: template })
                        }
                        sx={{
                          cursor: 'pointer',
                          '&:hover': { bgcolor: alpha('#06B6D4', 0.1) },
                        }}
                      />
                    ))}
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </Fade>
        );

      case 4:
        return (
          <Fade in timeout={500}>
            <Box sx={{ textAlign: 'center' }}>
              <Box
                sx={{
                  width: 100,
                  height: 100,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                  boxShadow: '0 10px 30px rgba(16, 185, 129, 0.3)',
                }}
              >
                <CelebrationIcon sx={{ fontSize: 50, color: 'white' }} />
              </Box>

              <Typography variant="h4" sx={{ mb: 2, fontWeight: 700 }}>
                Peace of Mind: Achieved
              </Typography>

              <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                You've taken the first step towards a calmer, organized family life.
                No more missed appointments or double bookings.
              </Typography>

              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: 2,
                  bgcolor: alpha('#8B5CF6', 0.05),
                  border: `1px solid ${alpha('#8B5CF6', 0.2)}`,
                  mb: 3,
                }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: '#6D28D9' }}>
                  Want Total Family Harmony?
                </Typography>
                <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                  Unlock the full <strong>Kivity Premium</strong> experience to solve co-parenting conflicts for good.
                </Typography>
                <Stack spacing={1} alignItems="flex-start">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckIcon sx={{ color: '#8B5CF6', fontSize: 20 }} />
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      Instantly Sync with Co-Parents
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckIcon sx={{ color: '#8B5CF6', fontSize: 20 }} />
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      Automatic Conflict Detection
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckIcon sx={{ color: '#8B5CF6', fontSize: 20 }} />
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      Unlimited Child Profiles
                    </Typography>
                  </Box>
                </Stack>
                <Button
                  fullWidth
                  variant="outlined"
                  sx={{ mt: 2, borderColor: '#8B5CF6', color: '#8B5CF6' }}
                  onClick={() => handleComplete()}
                >
                  View Premium Plans
                </Button>
              </Paper>
            </Box>
          </Fade>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : 3,
          overflow: 'hidden',
        },
      }}
    >
      {showConfetti && (
        <Confetti
          width={window.innerWidth}
          height={window.innerHeight}
          recycle={false}
          numberOfPieces={200}
        />
      )}

      {/* Header */}
      <Box
        sx={{
          p: 2,
          background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
          color: 'white',
          position: 'relative',
        }}
      >
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'white',
          }}
        >
          <CloseIcon />
        </IconButton>

        <Typography variant="h6" sx={{ fontWeight: 600, textAlign: 'center' }}>
          Welcome to Kivity
        </Typography>
        <Typography variant="body2" sx={{ textAlign: 'center', opacity: 0.9 }}>
          Your Family Operating System
        </Typography>
      </Box>

      {/* Progress */}
      <LinearProgress
        variant="determinate"
        value={((activeStep + 1) / steps.length) * 100}
        sx={{
          height: 6,
          bgcolor: alpha('#06B6D4', 0.1),
          '& .MuiLinearProgress-bar': {
            background: 'linear-gradient(90deg, #06B6D4, #8B5CF6)',
          },
        }}
      />

      {/* Stepper */}
      <Box sx={{ p: 2, bgcolor: alpha('#06B6D4', 0.02) }}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((step, index) => (
            <Step key={step.label}>
              <StepLabel
                StepIconProps={{
                  sx: {
                    '&.Mui-active': { color: '#06B6D4' },
                    '&.Mui-completed': { color: '#10B981' },
                  },
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: index === activeStep ? 600 : 400,
                    display: { xs: 'none', sm: 'block' },
                  }}
                >
                  {step.label}
                </Typography>
              </StepLabel>
            </Step>
          ))}
        </Stepper>
      </Box>

      {/* Content */}
      <DialogContent sx={{ p: 3, minHeight: 400 }}>
        {renderStepContent()}
      </DialogContent>

      {/* Actions */}
      <Box
        sx={{
          p: 2,
          borderTop: `1px solid ${theme.palette.divider}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Box>
          {activeStep > 0 && activeStep < 4 && (
            <Button
              onClick={handleBack}
              startIcon={<BackIcon />}
              disabled={loading}
            >
              Back
            </Button>
          )}
        </Box>

        <Stack direction="row" spacing={1}>
          {activeStep < 4 && (
            <Button
              variant="text"
              onClick={handleSkip}
              disabled={loading}
              sx={{ color: 'text.secondary' }}
            >
              Skip Setup
            </Button>
          )}
          <Button
            variant="contained"
            onClick={handleNext}
            disabled={isNextDisabled()}
            endIcon={activeStep < 4 ? <NextIcon /> : null}
            sx={{
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
              px: 3,
            }}
          >
            {loading
              ? 'Saving...'
              : activeStep === 4
                ? 'Go to Dashboard'
                : 'Continue'}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
};

export default OnboardingWizard;
