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
  Divider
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
  Diamond as DiamondIcon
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
import { 
  doc, 
  updateDoc, 
  arrayRemove, 
  collection, 
  query, 
  where, 
  getDocs, 
  serverTimestamp,
  writeBatch,
  getDoc
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';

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
  onPendingInvitationsChange?: (hasPending: boolean) => void;
}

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
  
  // Form state
  const [email, setEmail] = useState('');
  const [selectedChild, setSelectedChild] = useState('');
  const [children, setChildren] = useState<Child[]>([]);
  
  // Invitations state
  const [sentInvitations, setSentInvitations] = useState<CoParentInvitation[]>([]);
  const [receivedInvitations, setReceivedInvitations] = useState<CoParentInvitation[]>([]);
  const invitationsRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);

  const isPremiumUser = userProfile?.isPremium === true;

  // Load children on mount
  useEffect(() => {
    if (user) {
      loadChildren();
    }
  }, [user]);

  // Subscribe to real-time invitation updates
  useEffect(() => {
    if (!user || !user.email) {
      console.log('No user or email, skipping invitation subscription');
      setError('Please ensure you are logged in with a valid email address');
      return;
    }

    console.log('Setting up real-time invitation listeners for user:', user.email, 'Premium:', isPremiumUser);
    setLoading(true);
    setError(''); // Clear any previous errors

    // Subscribe to sent invitations (only relevant for premium users, but load anyway)
    const unsubscribeSent = subscribeToSentInvitations(
      user.uid,
      (invitations) => {
        console.log('Real-time update: Sent invitations', invitations.length);
        setSentInvitations(invitations);
        // Only set loading false if received invitations are also loaded
        if (receivedInvitations.length > 0 || !loading) {
          setLoading(false);
        }
      },
      (error) => {
        console.error('Error in sent invitations listener:', error);
        // Don't show error for non-premium users trying to load sent invitations
        if (isPremiumUser) {
          setError(`Failed to load sent invitations: ${error.message}`);
        }
        setLoading(false);
      }
    );

    // Subscribe to received invitations - CRITICAL for non-premium users
    const unsubscribeReceived = subscribeToReceivedInvitations(
      user.email.toLowerCase().trim(), // Normalize email
      (invitations) => {
        console.log('Real-time update: Received invitations', invitations.length, 'Pending:', invitations.filter(inv => inv.status === 'pending').length);
        console.log('Received invitations details:', invitations.map(inv => ({
          id: inv.id,
          senderEmail: inv.senderEmail,
          recipientEmail: inv.recipientEmail,
          status: inv.status
        })));
        setReceivedInvitations(invitations);
        setLoading(false);
        // Show success message if invitations were loaded
        if (invitations.filter(inv => inv.status === 'pending').length > 0) {
          console.log('✅ User has pending invitations:', invitations.filter(inv => inv.status === 'pending').length);
        } else {
          console.log('ℹ️ No pending invitations found for user:', user.email);
        }
      },
      (error) => {
        console.error('Error in received invitations listener:', error);
        setError(`Failed to load received invitations: ${error.message}. Please check that your email (${user.email}) matches the invitation recipient email.`);
        setLoading(false);
      }
    );

    // Cleanup subscriptions on unmount
    return () => {
      console.log('Cleaning up invitation listeners');
      unsubscribeSent();
      unsubscribeReceived();
    };
  }, [user, isPremiumUser]);

  const loadChildren = async () => {
    try {
      const childrenData = await getChildProfiles(user!.uid);
      setChildren(childrenData);
    } catch (error) {
      console.error('Error loading children:', error);
    }
  };

  // Manual refresh function (kept for backward compatibility)
  const loadInvitations = async () => {
    try {
      if (user) {
        console.log('Manual refresh: Loading invitations for user:', user.email);
        setLoading(true);

        const sent = await getSentInvitations(user.uid);
        const received = await getReceivedInvitations(user.email || '');

        setSentInvitations(sent);
        setReceivedInvitations(received);

        console.log('Manual refresh complete:', { sent: sent.length, received: received.length });
      }
    } catch (error) {
      console.error('Error loading invitations:', error);
      setError(`Failed to load invitations: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEmail('');
    setSelectedChild('');
    setError('');
    setSuccess('');
  };

  const handleClosePremiumDialog = () => {
    setShowPremiumDialog(false);
  };

  // Navigate to the premium upgrade page
  const handleUpgradeAccount = () => {
    // Close the premium dialog first
    setShowPremiumDialog(false);
    
    // Navigate using React Router instead of window.location
    navigate('/premium-upgrade');
  };

  const handleSendInvitation = async () => {
    if (!user || !selectedChild) return;
    
    // Double-check premium status before sending invitation
    if (!userProfile?.isPremium) {
      setError(t('coparent.invitation.errorPremiumRequired'));
      return;
    }
    
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const selectedChildData = children.find(child => child.id === selectedChild);
      if (!selectedChildData) {
        throw new Error(t('coparent.invitation.errorChildNotFound'));
      }

      await sendCoParentInvitation(
        { recipientEmail: email, childId: selectedChild },
        user.displayName || 'Unknown User',
        user.email || '',
        user.uid,
        selectedChildData.name
      );

      setSuccess(t('coparent.invitation.successSent'));
      loadInvitations();

      // Notify parent component of the update
      if (onCoParentUpdate) {
        onCoParentUpdate();
      }

      setOpenDialog(false);
      setEmail('');
      setSelectedChild('');
    } catch (error: any) {
      setError(error.message);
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

      // Add notification to parent component after successful operation
      if (onCoParentUpdate) {
        onCoParentUpdate();
      }
    } catch (error: any) {
      setError(error.message);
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
      loadInvitations();
      setSuccess(t('coparent.invitation.successAccepted'));

      // Add notification to parent component after successful operation
      if (onCoParentUpdate) {
        onCoParentUpdate();
      }
    } catch (error: any) {
      setError(error.message);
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

      // Add notification to parent component after successful operation
      if (onCoParentUpdate) {
        onCoParentUpdate();
      }
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Add new function to remove co-parent relationship
  const handleRemoveCoParent = async (coParentEmail: string, childId: string) => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError('');
      
      // First, find the co-parent's user ID from their email
      const coParentQuery = query(
        collection(db, 'users'),
        where('email', '==', coParentEmail)
      );
      const coParentSnapshot = await getDocs(coParentQuery);

      if (coParentSnapshot.empty) {
        throw new Error(t('coparent.invitation.errorCoParentNotFound'));
      }

      const coParentUserId = coParentSnapshot.docs[0].id;

      // Get both user profiles
      const currentUserProfile = await getUserProfile(user.uid);
      const coParentProfile = await getUserProfile(coParentUserId);

      if (!currentUserProfile || !coParentProfile) {
        throw new Error(t('coparent.invitation.errorProfileNotFound'));
      }

      // First update the invitation status
      const invitationQuery = query(
        collection(db, 'coParentInvitations'),
        where('childId', '==', childId),
        where('senderId', '==', user.uid),
        where('recipientEmail', '==', coParentEmail)
      );
      const invitationSnapshot = await getDocs(invitationQuery);
      
      if (!invitationSnapshot.empty) {
        const invitationDoc = invitationSnapshot.docs[0];
        await updateDoc(doc(db, 'coParentInvitations', invitationDoc.id), {
          status: 'removed',
          updatedAt: serverTimestamp()
        });
      }

      // Then remove the co-parent entries
      const batch = writeBatch(db);

      // Remove from current user's profile
      const currentUserRef = doc(db, 'users', user.uid);
      const coParentEntry = currentUserProfile.coParents?.find((cp: { userId: string }) => cp.userId === coParentUserId);
      if (coParentEntry) {
        batch.update(currentUserRef, {
          coParents: arrayRemove(coParentEntry)
        });
      }

      // Remove from co-parent's profile
      const coParentRef = doc(db, 'users', coParentUserId);
      const userEntry = coParentProfile.coParents?.find((cp: { userId: string }) => cp.userId === user.uid);
      if (userEntry) {
        batch.update(coParentRef, {
          coParents: arrayRemove(userEntry)
        });
      }

      // Commit all changes in one batch
      await batch.commit();

      setSuccess(t('coparent.invitation.successRemoved'));
      setTimeout(() => window.location.reload(), 2000);
    } catch (error: any) {
      console.error('Error removing co-parent:', error);
      setError(t('coparent.invitation.errorRemoveFailed') + ': ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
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
            ✨ You can accept invitations without premium!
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
            📬 Invitation Status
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
              💡 Tip: When someone sends you an invitation, it will appear here. Make sure they use the exact email address you registered with: {user?.email}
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
            '&:hover': {
              boxShadow: 6
            }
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

      {success && (
        <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>
      )}

      {/* Premium upgrade dialog */}
      <Dialog
        open={showPremiumDialog}
        onClose={handleClosePremiumDialog}
        maxWidth="sm"
        fullWidth
      >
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
          <Button
            onClick={handleClosePremiumDialog}
            fullWidth={isMobile}
          >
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

      {/* Invitation dialog */}
      {openDialog && (
        <Dialog 
          open={openDialog} 
          onClose={handleCloseDialog}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            {t('coparent.invitation.inviteTitle')}
          </DialogTitle>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
            )}
            {success && (
              <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>
            )}

            <Box sx={{ mt: 2, mb: 3 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                {t('coparent.invitation.inviteInfo')}
              </Typography>
              <Box component="ul" sx={{ m: 0, pl: 2 }}>
                <Box component="li" sx={{ mb: 0.5 }}>
                  <Typography variant="body2">{t('coparent.invitation.inviteInfo1')}</Typography>
                </Box>
                <Box component="li">
                  <Typography variant="body2">{t('coparent.invitation.inviteInfo2')}</Typography>
                </Box>
              </Box>
            </Box>

            <TextField
              margin="normal"
              fullWidth
              label={t('coparent.invitation.emailLabel')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('coparent.invitation.emailPlaceholder')}
              helperText={t('coparent.invitation.emailHelper')}
              disabled={loading}
            />

            <FormControl fullWidth margin="normal">
              <InputLabel>{t('coparent.invitation.childLabel')}</InputLabel>
              <Select
                value={selectedChild}
                onChange={(e) => setSelectedChild(e.target.value as string)}
                label={t('coparent.invitation.childLabel')}
                disabled={loading}
              >
                {children.map((child) => (
                  <MenuItem key={child.id} value={child.id}>
                    {child.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions sx={{
            flexDirection: { xs: 'column-reverse', sm: 'row' },
            gap: { xs: 1, sm: 0 },
            px: { xs: 2, sm: 3 },
            pb: { xs: 2, sm: 2 }
          }}>
            <Button
              onClick={handleCloseDialog}
              fullWidth={isMobile}
            >
              {t('coparent.invitation.cancelButton')}
            </Button>
            <Button
              onClick={handleSendInvitation}
              variant="contained"
              color="primary"
              disabled={!email || !selectedChild || loading}
              startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
              fullWidth={isMobile}
            >
              {t('coparent.invitation.sendButton')}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Action Needed Section (Received Pending Invitations) - Always show for non-premium users */}
      {receivedInvitations.filter(inv => inv.status === 'pending').length > 0 && (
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
              '& .MuiAlert-icon': {
                fontSize: { xs: 28, sm: 32 }
              }
            }}
          >
            <Typography
              variant={isMobile ? "subtitle1" : "h6"}
              sx={{
                fontWeight: 700,
                mb: 1,
                fontSize: { xs: '1.1rem', sm: '1.35rem' },
                color: 'warning.dark'
              }}
            >
              ⚠️ ACTION NEEDED: You have {receivedInvitations.filter(inv => inv.status === 'pending').length} pending invitation{receivedInvitations.filter(inv => inv.status === 'pending').length > 1 ? 's' : ''}
            </Typography>
            <Typography variant="body1" sx={{ mb: 1, fontWeight: 500 }}>
              {!isPremiumUser 
                ? "✨ You can accept these invitations without a premium account! Scroll down to see them and click Accept."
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
            Pending Invitations ({receivedInvitations.filter(inv => inv.status === 'pending').length})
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
              {receivedInvitations.filter(inv => inv.status === 'pending').map((invitation, index) => (
                <React.Fragment key={invitation.id}>
                  {index > 0 && <Divider />}
                  <ListItem
                    sx={{
                      py: { xs: 2, sm: 2 },
                      px: { xs: 2, sm: 3 },
                      bgcolor: 'warning.50',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      '&:hover': {
                        bgcolor: 'warning.100'
                      }
                    }}
                  >
                    <Box sx={{ width: '100%' }}>
                      <Box sx={{ mb: 2 }}>
                        <Typography
                          variant="body1"
                          fontWeight="bold"
                          sx={{
                            fontSize: { xs: '0.95rem', sm: '1rem' },
                            wordBreak: 'break-word'
                          }}
                        >
                          {invitation.senderName || invitation.senderEmail}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ fontSize: { xs: '0.85rem', sm: '0.875rem' } }}
                        >
                          wants to co-parent for {invitation.childName}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ fontSize: { xs: '0.75rem', sm: '0.75rem' } }}
                        >
                          Sent {new Date(invitation.createdAt).toLocaleDateString()}
                        </Typography>
                      </Box>
                      <Box sx={{
                        display: 'flex',
                        gap: { xs: 1, sm: 1 },
                        flexDirection: { xs: 'row', sm: 'row' },
                        width: '100%'
                      }}>
                        <Button
                          variant="contained"
                          color="success"
                          startIcon={<CheckIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
                          onClick={() => handleAcceptInvitation(invitation.id)}
                          size={isMobile ? "medium" : "small"}
                          fullWidth={isMobile}
                          sx={{
                            fontSize: { xs: '0.85rem', sm: '0.875rem' },
                            py: { xs: 1, sm: 0.75 }
                          }}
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
                          sx={{
                            fontSize: { xs: '0.85rem', sm: '0.875rem' },
                            py: { xs: 1, sm: 0.75 }
                          }}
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
            Waiting for Response ({sentInvitations.filter(inv => inv.status === 'pending').length})
          </Typography>
          <Paper
            elevation={1}
            sx={{
              overflow: 'hidden',
              borderRadius: { xs: 2, sm: 2 }
            }}
          >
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
                        sx={{
                          fontSize: { xs: '0.95rem', sm: '1rem' },
                          wordBreak: 'break-word'
                        }}
                      >
                        {invitation.recipientEmail}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.85rem', sm: '0.875rem' } }}
                      >
                        For {invitation.childName}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.75rem', sm: '0.75rem' } }}
                      >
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
       receivedInvitations.filter(inv => inv.status === 'pending').length === 0 && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 6 },
            textAlign: 'center',
            bgcolor: 'grey.50',
            borderRadius: { xs: 2, sm: 2 }
          }}
        >
          <CheckCircleIcon sx={{
            fontSize: { xs: 48, sm: 64 },
            color: 'success.main',
            mb: 2
          }} />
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
            sx={{
              mb: 3,
              fontSize: { xs: '0.875rem', sm: '0.875rem' },
              px: { xs: 2, sm: 0 }
            }}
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
              sx={{
                fontSize: { xs: '0.875rem', sm: '1rem' },
                px: { xs: 3, sm: 4 }
              }}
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
              sx={{
                fontSize: { xs: '0.875rem', sm: '1rem' },
                px: { xs: 3, sm: 4 }
              }}
            >
              Upgrade to Send Invitations
            </Button>
          )}
        </Paper>
      )}

      {/* Loading State - Show when loading invitations */}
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
        onClose={() => {
          setError('');
          setSuccess('');
        }}
      >
        <Alert 
          onClose={() => {
            setError('');
            setSuccess('');
          }} 
          severity={error ? "error" : "success"}
        >
          {error || success}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CoParentInvitations; 