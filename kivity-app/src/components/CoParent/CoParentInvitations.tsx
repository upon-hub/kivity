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
  Snackbar,
  useMediaQuery,
  Paper,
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
import { useLanguage } from '../../contexts/LanguageContext';

// Props interface
interface CoParentInvitationsProps {
  onCoParentUpdate?: () => void;
}

const STEPPER_STEPS = ['Select Children', 'Enter Email', 'Confirm & Send'];

const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

const CoParentInvitations: React.FC<CoParentInvitationsProps> = ({ onCoParentUpdate }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile, isAdmin } = useAuth();
  const { t } = useLanguage();
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
        setError(`Failed to load sent invitations: ${err.message}`);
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
  }, [user]);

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
      {/* Header row: section title + invite button */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h6" fontWeight={600}>
          Invitations
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          <IconButton
            size="small"
            onClick={handleRefreshInvitations}
            disabled={loading}
            title="Refresh"
          >
            <RefreshIcon fontSize="small" />
          </IconButton>
          <Button
            variant="contained"
            size="small"
            startIcon={<SendIcon />}
            onClick={handleOpenDialog}
            disabled={loading}
          >
            {isMobile ? 'Invite' : 'Invite Co-Parent'}
          </Button>
        </Stack>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && !openDialog && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {process.env.NODE_ENV === 'development' && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <strong>Dev:</strong> received={receivedInvitations.length} pending={receivedInvitations.filter(i => i.status === 'pending').length} sent={sentInvitations.length} email={user?.email}
        </Alert>
      )}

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

      {/* Received Pending Invitations */}
      {receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length > 0 && (
        <Box ref={invitationsRef} sx={{ mb: 3 }}>
          <Alert severity="warning" icon={<TimeIcon />} sx={{ mb: 2 }}>
            You have {receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length} invitation{receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length > 1 ? 's' : ''} waiting for your response.
          </Alert>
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

      {/* Empty State */}
      {sentInvitations.filter(inv => inv.status === 'pending').length === 0 &&
        receivedInvitations.filter(inv => inv.status === 'pending' && !activeConnectionEmails.has(inv.senderEmail.toLowerCase())).length === 0 && (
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
              You're all caught up! Invite a co-parent to start sharing schedules.
            </Typography>
            <Button
              variant="contained"
              startIcon={<SendIcon />}
              onClick={handleOpenDialog}
              size={isMobile ? "medium" : "large"}
              sx={{ fontSize: { xs: '0.875rem', sm: '1rem' }, px: { xs: 3, sm: 4 } }}
            >
              Invite Co-Parent
            </Button>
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
