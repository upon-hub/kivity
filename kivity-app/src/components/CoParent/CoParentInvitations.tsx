import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Chip,
  Alert,
  CircularProgress,
  useTheme,
  Tab,
  Tabs,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  useMediaQuery,
  Link as MuiLink,
  Paper,
  Card,
  CardContent,
  Divider,
  Stepper,
  Step,
  StepLabel,
  Checkbox,
  FormControlLabel,
  Stack,
  Avatar,
} from '@mui/material';
import {
  Send as SendIcon,
  Delete as DeleteIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  AccessTime as TimeIcon,
  Refresh as RefreshIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckCircleIcon,
  ErrorOutline as ErrorOutlineIcon,
  PersonAddDisabled as PersonAddDisabledIcon,
  Lock as LockIcon,
  Diamond as DiamondIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { getChildProfiles } from '../../services/childProfileService';
import {
  createInvitation,
  getSentInvitations,
  getReceivedInvitations,
  cancelInvitation,
  updateInvitationStatus,
  sendCoParentInvitation,
  cancelSentInvitation,
  acceptInvitation,
  declineInvitation,
  subscribeToSentInvitations,
  subscribeToReceivedInvitations
} from '../../services/coParentService';
import { CoParentInvitation } from '../../types/coParent';
import { Child } from '../../types/child';
import { getUserProfile } from '../../services/userService';
import { supabase } from '../../config/supabase';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { hasFamilyAccess } from '../../utils/tierUtils';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel = (props: TabPanelProps) => {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`invitation-tabpanel-${index}`}
      aria-labelledby={`invitation-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
};

// Add interface for props
interface CoParentInvitationsProps {
  onCoParentUpdate?: () => void;
  onPendingInvitationsChange?: (count: number) => void;
}

const STEPPER_STEPS = ['Select Children', 'Enter Email', 'Confirm & Send'];

const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

const CoParentInvitations: React.FC<CoParentInvitationsProps> = ({ onCoParentUpdate, onPendingInvitationsChange }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile, isAdmin } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPremiumDialog, setShowPremiumDialog] = useState(false);

  // Stepper state
  const [activeStep, setActiveStep] = useState(0);
  const [selectedChildren, setSelectedChildren] = useState<string[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');

  // Legacy single-child form state (kept for reference; stepper supersedes)
  const [children, setChildren] = useState<Child[]>([]);

  // Invitations state
  const [sentInvitations, setSentInvitations] = useState<CoParentInvitation[]>([]);
  const [receivedInvitations, setReceivedInvitations] = useState<CoParentInvitation[]>([]);
  const invitationsRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);

  const isPremiumUser = hasFamilyAccess(userProfile?.tier, userProfile?.isPremium);

  // Emails for which an active (accepted) connection already exists via sent invitations.
  // Used to suppress cross-invitation ghost entries in "Awaiting Your Reply".
  const activeConnectionEmails = new Set(
    sentInvitations
      .filter(inv => inv.status === 'accepted')
      .map(inv => inv.recipientEmail.toLowerCase())
  );

  // Unified accepted connections list: includes both sides (inviter + invitee).
  // Deduplicates by co-parent email so cross-invitations only appear once.
  const acceptedConnections: Array<{ id?: string; coParentEmail: string; childName: string; updatedAt: string }> = [
    ...sentInvitations
      .filter(inv => inv.status === 'accepted')
      .map(inv => ({ id: inv.id, coParentEmail: inv.recipientEmail, childName: inv.childName, updatedAt: inv.updatedAt })),
    ...receivedInvitations
      .filter(inv => inv.status === 'accepted' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase()))
      .map(inv => ({ id: inv.id, coParentEmail: inv.senderEmail, childName: inv.childName, updatedAt: inv.updatedAt })),
  ];

  // Notify parent of pending received invitation count whenever receivedInvitations changes
  useEffect(() => {
    if (onPendingInvitationsChange) {
      onPendingInvitationsChange(receivedInvitations.filter(inv => inv.status === 'pending').length);
    }
  }, [receivedInvitations, onPendingInvitationsChange]);

  // Load children on mount
  useEffect(() => {
    if (user) {
      loadChildren();
    }
  }, [user]);

  // Subscribe to real-time invitation updates
  useEffect(() => {
    if (!user || !user.email) {
      setError('Please ensure you are logged in with a valid email address');
      return;
    }

    setLoading(true);
    setError('');

    const unsubscribeSent = subscribeToSentInvitations(
      user.uid,
      (invitations) => {
        setSentInvitations(invitations);
        if (onCoParentUpdate) onCoParentUpdate(); // triggers hasActiveCoParents re-fetch in parent
        if (receivedInvitations.length > 0 || !loading) {
          setLoading(false);
        }
      },
      (err) => {
        if (isPremiumUser) {
          setError(`Failed to load sent invitations: ${err.message}`);
        }
        setLoading(false);
      }
    );

    const unsubscribeReceived = subscribeToReceivedInvitations(
      user.email.toLowerCase().trim(),
      (invitations) => {
        setReceivedInvitations(invitations);
        setLoading(false);
      },
      (err) => {
        setError(`Failed to load received invitations: ${err.message}. Please check that your email (${user.email}) matches the invitation recipient email.`);
        setLoading(false);
      }
    );

    return () => {
      unsubscribeSent();
      unsubscribeReceived();
    };
  }, [user, isPremiumUser]);

  const loadChildren = async () => {
    try {
      const childrenData = await getChildProfiles(user!.uid);
      setChildren(childrenData);
    } catch (err) {
      // Non-fatal: children list may be empty
    }
  };

  // Manual refresh function
  const loadInvitations = async () => {
    try {
      if (user) {
        setLoading(true);
        const sent = await getSentInvitations(user.uid);
        const received = await getReceivedInvitations(user.email || '');
        setSentInvitations(sent);
        setReceivedInvitations(received);
      }
    } catch (err) {
      setError(`Failed to load invitations: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshInvitations = async () => {
    setLoading(true);
    await loadInvitations();
    setLoading(false);
  };

  const handleOpenDialog = () => {
    if (!userProfile?.isPremium) {
      setShowPremiumDialog(true);
      return;
    }
    setActiveStep(0);
    setSelectedChildren([]);
    setInviteEmail('');
    setError('');
    setSuccess('');
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setActiveStep(0);
    setSelectedChildren([]);
    setInviteEmail('');
    setError('');
    setSuccess('');
  };

  const handleClosePremiumDialog = () => {
    setShowPremiumDialog(false);
  };

  const handleUpgradeAccount = () => {
    setShowPremiumDialog(false);
    navigate('/premium-upgrade');
  };

  const handleToggleChild = (childId: string) => {
    setSelectedChildren(prev =>
      prev.includes(childId) ? prev.filter(id => id !== childId) : [...prev, childId]
    );
  };

  const handleStepNext = () => {
    setActiveStep(prev => prev + 1);
  };

  const handleStepBack = () => {
    setActiveStep(prev => prev - 1);
  };

  const isNextDisabled = (): boolean => {
    if (activeStep === 0) return selectedChildren.length === 0;
    if (activeStep === 1) return !inviteEmail || !isValidEmail(inviteEmail);
    return false;
  };

  const handleSendInvitation = async () => {
    if (!user || selectedChildren.length === 0) return;

    if (!userProfile?.isPremium) {
      setError(t('coparent.invitation.errorPremiumRequired'));
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      // Send one invitation per selected child
      const sendPromises = selectedChildren.map(async (childId) => {
        const selectedChildData = children.find(child => child.id === childId);
        if (!selectedChildData) throw new Error(t('coparent.invitation.errorChildNotFound'));

        return sendCoParentInvitation(
          { recipientEmail: inviteEmail, childId },
          user.displayName || 'Unknown User',
          user.email || '',
          user.uid,
          selectedChildData.name
        );
      });

      await Promise.all(sendPromises);

      setSuccess(`Invitation sent to ${inviteEmail}`);
      loadInvitations();

      if (onCoParentUpdate) {
        onCoParentUpdate();
      }

      // Reset stepper to show success state, then close after brief delay
      setActiveStep(3);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to send invitation');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancelInvitation = async (invitationId?: string) => {
    if (!invitationId) return;
    setError('');
    setSuccess('');
    try {
      setLoading(true);
      await cancelSentInvitation(invitationId);
      loadInvitations();
      setSuccess(t('coparent.invitation.successCancelled'));
      if (onCoParentUpdate) onCoParentUpdate();
    } catch (err) {
      if (err instanceof Error) setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvitation = async (invitationId?: string) => {
    if (!invitationId || !user) return;
    setError('');
    setSuccess('');
    try {
      setLoading(true);
      await acceptInvitation(invitationId, user.uid);
      await loadInvitations();
      setSuccess(t('coparent.invitation.successAccepted'));
      if (onCoParentUpdate) onCoParentUpdate();
    } catch (err) {
      if (err instanceof Error) setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeclineInvitation = async (invitationId?: string) => {
    if (!invitationId) return;
    setError('');
    setSuccess('');
    try {
      setLoading(true);
      await declineInvitation(invitationId);
      loadInvitations();
      setSuccess(t('coparent.invitation.successDeclined'));
      if (onCoParentUpdate) onCoParentUpdate();
    } catch (err) {
      if (err instanceof Error) setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCoParent = async (coParentEmail: string, childId: string) => {
    if (!user) return;

    try {
      setLoading(true);
      setError('');

      const { data: coParentUsers, error: coParentErr } = await supabase
        .from('User')
        .select('*')
        .eq('email', coParentEmail.toLowerCase().trim());

      if (coParentErr || !coParentUsers || coParentUsers.length === 0) {
        throw new Error(t('coparent.invitation.errorCoParentNotFound'));
      }

      const coParentUser = coParentUsers[0];
      const coParentUserId = coParentUser.id;

      const [currentUserProfile, coParentProfile] = await Promise.all([
        getUserProfile(user.uid),
        getUserProfile(coParentUserId)
      ]);

      if (!currentUserProfile || !coParentProfile) {
        throw new Error(t('coparent.invitation.errorProfileNotFound'));
      }

      const { data: invitations } = await supabase
        .from('CoParentInvitation')
        .select('id')
        .eq('childId', childId)
        .eq('senderId', user.uid)
        .eq('recipientEmail', coParentEmail.toLowerCase().trim());

      if (invitations && invitations.length > 0) {
        await supabase
          .from('CoParentInvitation')
          .update({ status: 'removed', respondedAt: new Date().toISOString() })
          .eq('id', invitations[0].id);
      }

      const currentUserCoParents = Array.isArray(currentUserProfile.coParents) ? currentUserProfile.coParents : [];
      const updatedUserCoParents = currentUserCoParents.filter((cp: { userId: string }) => cp.userId !== coParentUserId);
      await supabase.from('User').update({ coParents: updatedUserCoParents }).eq('id', user.uid);

      const coParentCoParents = Array.isArray(coParentProfile.coParents) ? coParentProfile.coParents : [];
      const updatedCoParentCoParents = coParentCoParents.filter((cp: { userId: string }) => cp.userId !== user.uid);
      await supabase.from('User').update({ coParents: updatedCoParentCoParents }).eq('id', coParentUserId);

      setSuccess(t('coparent.invitation.successRemoved'));
      setTimeout(() => window.location.reload(), 2000);
    } catch (err) {
      if (err instanceof Error) {
        setError(t('coparent.invitation.errorRemoveFailed') + ': ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Render stepper content for each step
  const renderStepContent = (step: number) => {
    if (step === 0) {
      return (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Select which children to share with your co-parent:
          </Typography>
          {children.length === 0 ? (
            <Alert severity="info">No children found. Please add children first.</Alert>
          ) : (
            <Box>
              {children.map((child) => (
                <FormControlLabel
                  key={child.id}
                  control={
                    <Checkbox
                      checked={selectedChildren.includes(child.id || '')}
                      onChange={() => handleToggleChild(child.id || '')}
                      color="primary"
                    />
                  }
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar
                        sx={{
                          width: 28,
                          height: 28,
                          bgcolor: child.colorCode || '#1976d2',
                          fontSize: '0.75rem'
                        }}
                      >
                        {child.name.charAt(0).toUpperCase()}
                      </Avatar>
                      <Typography variant="body1">{child.name}</Typography>
                    </Box>
                  }
                  sx={{ display: 'flex', mb: 1, ml: 0 }}
                />
              ))}
            </Box>
          )}
        </Box>
      );
    }

    if (step === 1) {
      return (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Enter the email address of the person you want to invite as a co-parent:
          </Typography>
          <TextField
            fullWidth
            label="Co-parent's email address"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="example@email.com"
            type="email"
            helperText={inviteEmail && !isValidEmail(inviteEmail) ? 'Please enter a valid email address' : 'They must have a Kivity account or create one'}
            error={!!inviteEmail && !isValidEmail(inviteEmail)}
            disabled={loading}
            sx={{ mt: 1 }}
          />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            We'll send them an invitation email. They must accept to complete the connection.
          </Typography>
        </Box>
      );
    }

    if (step === 2) {
      const selectedChildNames = selectedChildren
        .map(id => children.find(c => c.id === id)?.name)
        .filter(Boolean)
        .join(', ');

      return (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Review and confirm the invitation details:
          </Typography>
          <Paper variant="outlined" sx={{ p: 2, mt: 1, borderRadius: 2 }}>
            <Box sx={{ mb: 1.5 }}>
              <Typography variant="caption" color="text.secondary">Sending to</Typography>
              <Typography variant="body1" fontWeight={600}>{inviteEmail}</Typography>
            </Box>
            <Divider sx={{ my: 1 }} />
            <Box>
              <Typography variant="caption" color="text.secondary">Children being shared</Typography>
              <Typography variant="body1" fontWeight={600}>{selectedChildNames}</Typography>
            </Box>
          </Paper>
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </Box>
      );
    }

    // Step 3 = success state
    return (
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Alert severity="success" sx={{ mb: 2 }}>
          Invitation sent to {inviteEmail}
        </Alert>
        <Typography variant="body2" color="text.secondary">
          Your co-parent will receive an email notification. Once they accept, you will both be able to share schedules.
        </Typography>
      </Box>
    );
  };

  return (
    <Box sx={{ width: '100%' }}>
      {/* Visual Flow Guide - shown for premium users or always as context */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="center"
        spacing={2}
        sx={{ mb: 3, p: 2, bgcolor: 'background.paper', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
      >
        <Box textAlign="center">
          <Avatar sx={{ bgcolor: 'primary.main', mx: 'auto', mb: 1, width: 36, height: 36 }}>1</Avatar>
          <Typography variant="caption">You invite</Typography>
        </Box>
        <ArrowForwardIcon color="disabled" />
        <Box textAlign="center">
          <Avatar sx={{ bgcolor: 'grey.400', mx: 'auto', mb: 1, width: 36, height: 36 }}>2</Avatar>
          <Typography variant="caption">They receive email</Typography>
        </Box>
        <ArrowForwardIcon color="disabled" />
        <Box textAlign="center">
          <Avatar sx={{ bgcolor: 'grey.400', mx: 'auto', mb: 1, width: 36, height: 36 }}>3</Avatar>
          <Typography variant="caption">They accept &amp; sync starts</Typography>
        </Box>
      </Stack>

      {/* Premium Feature Banner - Only show if no pending invitations */}
      {!isPremiumUser && receivedInvitations.filter(inv => inv.status === 'pending').length === 0 && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 2 },
            mb: 3,
            background: 'linear-gradient(45deg, #f8f0ff 30%, #f0f8ff 90%)',
            border: '1px solid #e0e0ff',
            borderRadius: 2
          }}
        >
          <Box sx={{
            display: 'flex',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: { xs: 1.5, sm: 2 },
            flexDirection: { xs: 'column', sm: 'row' }
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, width: { xs: '100%', sm: 'auto' } }}>
              <DiamondIcon color="primary" sx={{ fontSize: { xs: 24, sm: 28 } }} />
              <Box sx={{ flex: 1 }}>
                <Typography
                  variant={isMobile ? "body1" : "subtitle1"}
                  fontWeight="bold"
                  sx={{ fontSize: { xs: '0.95rem', sm: '1rem' } }}
                >
                  {t('coparent.invitation.premiumFeature')}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontSize: { xs: '0.85rem', sm: '0.875rem' } }}
                >
                  {t('coparent.invitation.premiumDesc')}
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              color="primary"
              size={isMobile ? "medium" : "small"}
              onClick={() => setShowPremiumDialog(true)}
              fullWidth={isMobile}
              sx={{
                ml: { xs: 0, sm: 'auto' },
                fontSize: { xs: '0.875rem', sm: '0.875rem' },
                whiteSpace: 'nowrap'
              }}
            >
              {t('coparent.invitation.upgradeButton')}
            </Button>
          </Box>
        </Paper>
      )}

      {/* Info Banner for Non-Premium Users with Pending Invitations */}
      {!isPremiumUser && receivedInvitations.filter(inv => inv.status === 'pending').length > 0 && (
        <Alert
          severity="success"
          icon={<CheckCircleIcon />}
          sx={{
            mb: 3,
            bgcolor: 'success.light',
            border: '2px solid',
            borderColor: 'success.main',
            '& .MuiAlert-icon': {
              fontSize: { xs: 24, sm: 28 }
            }
          }}
        >
          <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
            You can accept invitations without premium!
          </Typography>
          <Typography variant="body2">
            You have received co-parent invitations. You can accept them to start sharing schedules, even without a premium account. Upgrade to send your own invitations.
          </Typography>
        </Alert>
      )}

      {/* Debug Info - Show invitation counts for troubleshooting */}
      {(process.env.NODE_ENV === 'development' || !isPremiumUser) && (
        <Alert
          severity={receivedInvitations.filter(inv => inv.status === 'pending').length > 0 ? "success" : "info"}
          sx={{
            mb: 2,
            border: receivedInvitations.filter(inv => inv.status === 'pending').length > 0 ? '2px solid' : '1px solid',
            borderColor: receivedInvitations.filter(inv => inv.status === 'pending').length > 0 ? 'success.main' : 'info.main'
          }}
        >
          <Typography variant="body2" fontWeight="bold">
            Invitation Status
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            <strong>Received:</strong> {receivedInvitations.length} |
            <strong> Pending:</strong> {receivedInvitations.filter(inv => inv.status === 'pending').length} |
            <strong> Sent:</strong> {sentInvitations.length}
          </Typography>
          {user?.email && (
            <Typography variant="caption" display="block" sx={{ mt: 1, fontFamily: 'monospace' }}>
              Your email: {user.email} | Premium: {isPremiumUser ? 'Yes' : 'No'}
            </Typography>
          )}
          {receivedInvitations.filter(inv => inv.status === 'pending').length === 0 && !isPremiumUser && (
            <Typography variant="caption" display="block" sx={{ mt: 1, fontStyle: 'italic' }}>
              Tip: When someone sends you an invitation, it will appear here. Make sure they use the exact email address you registered with: {user?.email}
            </Typography>
          )}
        </Alert>
      )}

      {/* Main Action Button */}
      <Box sx={{
        mb: 3,
        display: 'flex',
        gap: { xs: 1, sm: 2 },
        alignItems: 'center',
        justifyContent: 'space-between',
        flexDirection: { xs: 'row', sm: 'row' }
      }}>
        <Button
          variant="contained"
          size={isMobile ? 'medium' : 'large'}
          startIcon={isPremiumUser ? <SendIcon /> : <LockIcon />}
          onClick={handleOpenDialog}
          disabled={loading}
          color={isPremiumUser ? "primary" : "secondary"}
          sx={{
            fontWeight: 600,
            boxShadow: 3,
            fontSize: { xs: '0.875rem', sm: '1rem' },
            px: { xs: 2, sm: 3 },
            py: { xs: 1, sm: 1.5 },
            flexGrow: { xs: 1, sm: 0 },
            '&:hover': { boxShadow: 6 }
          }}
        >
          {isPremiumUser ? (isMobile ? 'Invite' : 'Invite Co-Parent') : (isMobile ? 'Upgrade' : 'Upgrade to Invite')}
        </Button>

        <IconButton
          color="primary"
          onClick={handleRefreshInvitations}
          disabled={loading}
          title="Refresh"
          sx={{
            ml: { xs: 0, sm: 'auto' },
            border: '1px solid',
            borderColor: 'primary.main',
            borderRadius: 1
          }}
        >
          <RefreshIcon />
        </IconButton>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      )}

      {success && !openDialog && (
        <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>
      )}

      {/* Premium upgrade dialog */}
      <Dialog open={showPremiumDialog} onClose={handleClosePremiumDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          background: 'linear-gradient(45deg, #f0f8ff 30%, #e6f7ff 90%)',
        }}>
          <DiamondIcon color="primary" />
          {t('coparent.invitation.upgradeTitle')}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ py: 2 }}>
            <Typography variant="h6" gutterBottom>
              {t('coparent.invitation.premiumFeatureTitle')}
            </Typography>
            <Typography variant="body1" paragraph>
              {t('coparent.invitation.premiumPaymentDesc')}
            </Typography>
            <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
              {t('coparent.invitation.benefitsTitle')}
            </Typography>
            <Box component="ul" sx={{ pl: 2, mb: 2 }}>
              <Box component="li"><Typography variant="body2">{t('coparent.invitation.benefit1')}</Typography></Box>
              <Box component="li"><Typography variant="body2">{t('coparent.invitation.benefit2')}</Typography></Box>
              <Box component="li"><Typography variant="body2">{t('coparent.invitation.benefit3')}</Typography></Box>
              <Box component="li"><Typography variant="body2">{t('coparent.invitation.benefit4')}</Typography></Box>
            </Box>
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                {t('coparent.invitation.noteExisting')}
              </Typography>
            </Alert>
          </Box>
        </DialogContent>
        <DialogActions sx={{
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: { xs: 1, sm: 0 },
          px: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 2 }
        }}>
          <Button onClick={handleClosePremiumDialog} fullWidth={isMobile}>
            {t('coparent.invitation.cancelButton')}
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleUpgradeAccount}
            startIcon={<DiamondIcon />}
            fullWidth={isMobile}
          >
            {t('coparent.invitation.upgradeFor499')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Stepper Invitation Dialog */}
      {openDialog && (
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            {activeStep < 3 ? t('coparent.invitation.inviteTitle') : 'Invitation Sent'}
          </DialogTitle>
          <DialogContent>
            {activeStep < 3 && (
              <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 2 }}>
                {STEPPER_STEPS.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            )}
            {renderStepContent(activeStep)}
          </DialogContent>
          <DialogActions sx={{
            flexDirection: { xs: 'column-reverse', sm: 'row' },
            gap: { xs: 1, sm: 0 },
            px: { xs: 2, sm: 3 },
            pb: { xs: 2, sm: 2 }
          }}>
            {activeStep === 3 ? (
              <Button onClick={handleCloseDialog} variant="contained" fullWidth={isMobile}>
                Done
              </Button>
            ) : (
              <>
                <Button
                  onClick={activeStep === 0 ? handleCloseDialog : handleStepBack}
                  fullWidth={isMobile}
                  disabled={loading}
                >
                  {activeStep === 0 ? t('coparent.invitation.cancelButton') : 'Back'}
                </Button>
                {activeStep < 2 ? (
                  <Button
                    onClick={handleStepNext}
                    variant="contained"
                    color="primary"
                    disabled={isNextDisabled() || loading}
                    fullWidth={isMobile}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    onClick={handleSendInvitation}
                    variant="contained"
                    color="primary"
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
                    fullWidth={isMobile}
                  >
                    {t('coparent.invitation.sendButton')}
                  </Button>
                )}
              </>
            )}
          </DialogActions>
        </Dialog>
      )}

      {/* Action Needed Section (Received Pending Invitations) */}
      {receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length > 0 && (
        <Box ref={invitationsRef} sx={{ mb: { xs: 3, sm: 4 } }}>
          <Alert
            severity="warning"
            icon={<TimeIcon />}
            sx={{
              mb: 2,
              bgcolor: 'warning.light',
              border: '3px solid',
              borderColor: 'warning.main',
              boxShadow: 3,
              '& .MuiAlert-icon': { fontSize: { xs: 28, sm: 32 } }
            }}
          >
            <Typography
              variant={isMobile ? "subtitle1" : "h6"}
              sx={{ fontWeight: 700, mb: 1, fontSize: { xs: '1.1rem', sm: '1.35rem' }, color: 'warning.dark' }}
            >
              ACTION NEEDED: You have {receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length} pending invitation{receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length > 1 ? 's' : ''}
            </Typography>
            <Typography variant="body1" sx={{ mb: 1, fontWeight: 500 }}>
              {!isPremiumUser
                ? "You can accept these invitations without a premium account! Scroll down to see them and click Accept."
                : "Review and respond to the invitations below."
              }
            </Typography>
            {!isPremiumUser && (
              <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                Upgrade to premium to send your own invitations to other co-parents.
              </Typography>
            )}
          </Alert>
          <Typography
            variant={isMobile ? "subtitle1" : "h6"}
            sx={{
              mb: 2,
              fontWeight: 600,
              color: 'warning.main',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              fontSize: { xs: '1rem', sm: '1.25rem' }
            }}
          >
            <TimeIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
            Awaiting Your Reply ({receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length})
          </Typography>
          <Paper
            elevation={2}
            sx={{
              overflow: 'hidden',
              border: { xs: '1px solid', sm: '2px solid' },
              borderColor: 'warning.light',
              borderRadius: { xs: 2, sm: 2 }
            }}
          >
            <List sx={{ py: 0 }}>
              {receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).map((invitation, index) => (
                <React.Fragment key={invitation.id}>
                  {index > 0 && <Divider />}
                  <ListItem
                    sx={{
                      py: { xs: 2, sm: 2 },
                      px: { xs: 2, sm: 3 },
                      bgcolor: 'warning.50',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      '&:hover': { bgcolor: 'warning.100' }
                    }}
                  >
                    <Box sx={{ width: '100%' }}>
                      <Box sx={{ mb: 2 }}>
                        <Typography
                          variant="body1"
                          fontWeight="bold"
                          sx={{ fontSize: { xs: '0.95rem', sm: '1rem' }, wordBreak: 'break-word' }}
                        >
                          {invitation.senderName || invitation.senderEmail}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.85rem', sm: '0.875rem' } }}>
                          wants to co-parent for {invitation.childName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.75rem' } }}>
                          Sent {new Date(invitation.createdAt).toLocaleDateString()}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: { xs: 1, sm: 1 }, flexDirection: { xs: 'row', sm: 'row' }, width: '100%' }}>
                        <Button
                          variant="contained"
                          color="success"
                          startIcon={<CheckIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
                          onClick={() => handleAcceptInvitation(invitation.id)}
                          size={isMobile ? "medium" : "small"}
                          fullWidth={isMobile}
                          sx={{ fontSize: { xs: '0.85rem', sm: '0.875rem' }, py: { xs: 1, sm: 0.75 } }}
                        >
                          Accept
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<CloseIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
                          onClick={() => handleDeclineInvitation(invitation.id)}
                          size={isMobile ? "medium" : "small"}
                          fullWidth={isMobile}
                          sx={{ fontSize: { xs: '0.85rem', sm: '0.875rem' }, py: { xs: 1, sm: 0.75 } }}
                        >
                          Decline
                        </Button>
                      </Box>
                    </Box>
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Box>
      )}

      {/* Waiting for Response Section (Sent Pending Invitations) */}
      {sentInvitations.filter(inv => inv.status === 'pending').length > 0 && (
        <Box sx={{ mb: { xs: 3, sm: 4 } }}>
          <Typography
            variant={isMobile ? "subtitle1" : "h6"}
            sx={{
              mb: 2,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              fontSize: { xs: '1rem', sm: '1.25rem' }
            }}
          >
            <TimeIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
            Waiting on Them ({sentInvitations.filter(inv => inv.status === 'pending').length})
          </Typography>
          <Paper elevation={1} sx={{ overflow: 'hidden', borderRadius: { xs: 2, sm: 2 } }}>
            <List sx={{ py: 0 }}>
              {sentInvitations.filter(inv => inv.status === 'pending').map((invitation, index) => (
                <React.Fragment key={invitation.id}>
                  {index > 0 && <Divider />}
                  <ListItem
                    sx={{
                      py: { xs: 2, sm: 2 },
                      px: { xs: 2, sm: 3 },
                      pr: { xs: 6, sm: 8 },
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    secondaryAction={
                      <IconButton
                        edge="end"
                        onClick={() => handleCancelInvitation(invitation.id)}
                        title="Cancel invitation"
                        color="error"
                        size={isMobile ? "small" : "medium"}
                        sx={{
                          position: 'absolute',
                          right: { xs: 8, sm: 16 },
                          top: '50%',
                          transform: 'translateY(-50%)'
                        }}
                      >
                        <CancelIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
                      </IconButton>
                    }
                  >
                    <Box sx={{ maxWidth: 'calc(100% - 48px)' }}>
                      <Typography
                        variant="body1"
                        fontWeight="medium"
                        sx={{ fontSize: { xs: '0.95rem', sm: '1rem' }, wordBreak: 'break-word' }}
                      >
                        {invitation.recipientEmail}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.85rem', sm: '0.875rem' } }}>
                        For {invitation.childName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.75rem' } }}>
                        Sent {new Date(invitation.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Box>
      )}

      {/* Active Connections Section (accepted from either side) */}
      {acceptedConnections.length > 0 && (
        <Box sx={{ mb: { xs: 3, sm: 4 } }}>
          <Typography
            variant={isMobile ? "subtitle1" : "h6"}
            sx={{
              mb: 2,
              fontWeight: 600,
              color: 'success.main',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              fontSize: { xs: '1rem', sm: '1.25rem' }
            }}
          >
            <CheckCircleIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
            Active Connections ({acceptedConnections.length})
          </Typography>
          <Paper
            elevation={1}
            sx={{
              overflow: 'hidden',
              borderRadius: { xs: 2, sm: 2 },
              border: '1px solid',
              borderColor: 'success.light'
            }}
          >
            <List sx={{ py: 0 }}>
              {acceptedConnections.map((connection, index) => (
                <React.Fragment key={connection.id}>
                  {index > 0 && <Divider />}
                  <ListItem sx={{ py: { xs: 2, sm: 2 }, px: { xs: 2, sm: 3 } }}>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography
                            variant="body1"
                            fontWeight="medium"
                            sx={{ fontSize: { xs: '0.95rem', sm: '1rem' }, wordBreak: 'break-word' }}
                          >
                            {connection.coParentEmail}
                          </Typography>
                          <Chip label="Connected" color="success" size="small" />
                        </Box>
                      }
                      secondary={
                        <>
                          <Typography variant="body2" component="span" display="block">
                            For {connection.childName}
                          </Typography>
                          <Typography variant="caption" component="span" display="block" color="text.secondary">
                            Connected on {new Date(connection.updatedAt).toLocaleDateString()}
                          </Typography>
                        </>
                      }
                    />
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Box>
      )}

      {/* Empty State */}
      {sentInvitations.filter(inv => inv.status === 'pending').length === 0 &&
        receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length === 0 &&
        acceptedConnections.length === 0 && (
          <Paper
            elevation={0}
            sx={{ p: { xs: 4, sm: 6 }, textAlign: 'center', bgcolor: 'grey.50', borderRadius: { xs: 2, sm: 2 } }}
          >
            <CheckCircleIcon sx={{ fontSize: { xs: 48, sm: 64 }, color: 'success.main', mb: 2 }} />
            <Typography
              variant={isMobile ? "subtitle1" : "h6"}
              gutterBottom
              sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}
            >
              No Pending Invitations
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 3, fontSize: { xs: '0.875rem', sm: '0.875rem' }, px: { xs: 2, sm: 0 } }}
            >
              {isPremiumUser
                ? "You're all caught up! Invite a co-parent to start sharing schedules."
                : "You don't have any pending invitations. When someone sends you a co-parent invitation, it will appear here. Upgrade to premium to send your own invitations."
              }
            </Typography>
            {isPremiumUser && (
              <Button
                variant="contained"
                startIcon={<SendIcon />}
                onClick={handleOpenDialog}
                size={isMobile ? "medium" : "large"}
                sx={{ fontSize: { xs: '0.875rem', sm: '1rem' }, px: { xs: 3, sm: 4 } }}
              >
                Invite Co-Parent
              </Button>
            )}
            {!isPremiumUser && (
              <Button
                variant="contained"
                startIcon={<DiamondIcon />}
                onClick={() => setShowPremiumDialog(true)}
                size={isMobile ? "medium" : "large"}
                sx={{ fontSize: { xs: '0.875rem', sm: '1rem' }, px: { xs: 3, sm: 4 } }}
              >
                Upgrade to Send Invitations
              </Button>
            )}
          </Paper>
        )}

      {/* Loading State */}
      {loading && receivedInvitations.length === 0 && sentInvitations.length === 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 6 }}>
          <CircularProgress sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            Loading invitations...
          </Typography>
        </Box>
      )}

      <Snackbar
        open={!!error || !!success}
        autoHideDuration={6000}
        onClose={() => { setError(''); setSuccess(''); }}
      >
        <Alert
          onClose={() => { setError(''); setSuccess(''); }}
          severity={error ? "error" : "success"}
        >
          {error || success}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CoParentInvitations;
