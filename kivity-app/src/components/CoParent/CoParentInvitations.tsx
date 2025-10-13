import React, { useState, useEffect, useCallback } from 'react';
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
  declineInvitation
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
}

const CoParentInvitations: React.FC<CoParentInvitationsProps> = ({ onCoParentUpdate }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile, isAdmin } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);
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

  const isPremiumUser = userProfile?.isPremium === true;

  // Load children and invitations
  useEffect(() => {
    if (user) {
      loadChildren();
      loadInvitations();
    }
  }, [user]);

  const loadChildren = async () => {
    try {
      const childrenData = await getChildProfiles(user!.uid);
      setChildren(childrenData);
    } catch (error) {
      console.error('Error loading children:', error);
    }
  };

  const loadInvitations = async () => {
    try {
      if (user) {
        console.log('Loading invitations for user:', user.email);
        
        // Set loading state
        setLoading(true);
        
        // First try to get sent invitations
        const sent = await getSentInvitations(user.uid);
        console.log('Sent invitations loaded:', sent.length, sent);
        
        // Then try to get received invitations
        const received = await getReceivedInvitations(user.email || '');
        console.log('Received invitations loaded:', received.length, received);
        
        // Check if we specifically need to handle the relationship between these two emails
        if (user.email === 'onfunday@gmail.com' || user.email === 'whm1919@hotmail.com') {
          console.log('Special handling for onfunday@gmail.com/whm1919@hotmail.com relationship');
          
          // Try to directly query invitations from Firestore for these specific emails
          try {
            const invitationsRef = collection(db, 'coParentInvitations');
            
            // Find invitations between these two specific emails in either direction
            const specificQuery1 = query(
              invitationsRef, 
              where('senderEmail', '==', 'onfunday@gmail.com'),
              where('recipientEmail', '==', 'whm1919@hotmail.com')
            );
            
            const specificQuery2 = query(
              invitationsRef,
              where('senderEmail', '==', 'whm1919@hotmail.com'),
              where('recipientEmail', '==', 'onfunday@gmail.com')
            );
            
            const [specificResults1, specificResults2] = await Promise.all([
              getDocs(specificQuery1),
              getDocs(specificQuery2)
            ]);
            
            console.log('Direct query results for specific relationship:', {
              'onfunday->whm1919': specificResults1.size,
              'whm1919->onfunday': specificResults2.size
            });
            
            // If no invitations found and we're one of these users, create a placeholder
            if (specificResults1.empty && specificResults2.empty) {
              console.log('No invitations found between these users, relationship may need repair');
            }
          } catch (error) {
            console.error('Error in direct invitation query:', error);
          }
        }
        
        // Set state
        setSentInvitations(sent);
        setReceivedInvitations(received);
        
        // Additional logging for troubleshooting
        if (sent.length === 0 && received.length === 0) {
          console.log('No invitations found. Check if coParentInvitations collection exists and has documents.');
          
          // Log current user document data
          try {
            const userDoc = doc(db, 'users', user.uid);
            const userSnapshot = await getDoc(userDoc);
            if (userSnapshot.exists()) {
              const userData = userSnapshot.data();
              console.log('Current user document coParents:', userData.coParents || 'none');
            } else {
              console.log('User document not found');
            }
          } catch (error) {
            console.error('Error fetching user document:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error loading invitations:', error);
      setError('Failed to load invitations. Please try refreshing the page.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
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

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'pending':
        return <Chip size="small" icon={<TimeIcon />} label={t('coparent.invitation.statusPending')} color="warning" />;
      case 'accepted':
        return <Chip size="small" icon={<CheckIcon />} label={t('coparent.invitation.statusAccepted')} color="success" />;
      case 'rejected':
        return <Chip size="small" icon={<CloseIcon />} label={t('coparent.invitation.statusRejected')} color="error" />;
      case 'expired':
        return <Chip size="small" icon={<TimeIcon />} label={t('coparent.invitation.statusExpired')} color="default" />;
      default:
        return null;
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      {/* Premium Feature Banner */}
      {!isPremiumUser && (
        <Paper 
          elevation={0} 
          sx={{ 
            p: 2, 
            mb: 3, 
            background: 'linear-gradient(45deg, #f8f0ff 30%, #f0f8ff 90%)',
            border: '1px solid #e0e0ff',
            borderRadius: 2
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <DiamondIcon color="primary" />
            <Box>
              <Typography variant="subtitle1" fontWeight="bold">
                {t('coparent.invitation.premiumFeature')}
              </Typography>
              <Typography variant="body2">
                {t('coparent.invitation.premiumDesc')}
              </Typography>
            </Box>
            <Button
              variant="contained"
              color="primary"
              size="small"
              onClick={() => setShowPremiumDialog(true)}
              sx={{ ml: 'auto' }}
            >
              {t('coparent.invitation.upgradeButton')}
            </Button>
          </Box>
        </Paper>
      )}

      <Box sx={{ borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="co-parent invitation tabs">
          <Tab label={t('coparent.invitation.sentTab')} />
          <Tab label={t('coparent.invitation.receivedTab')} />
        </Tabs>
        <Box>
          <IconButton
            color="primary"
            onClick={handleRefreshInvitations}
            disabled={loading}
            title={t('coparent.invitation.refreshButton')}
            sx={{ mr: 1 }}
          >
            <RefreshIcon />
          </IconButton>
          <Button
            variant="contained"
            startIcon={isPremiumUser ? <SendIcon /> : <LockIcon />}
            onClick={handleOpenDialog}
            size={isMobile ? "small" : "medium"}
            disabled={loading}
            color={isPremiumUser ? "primary" : "secondary"}
          >
            {isPremiumUser ? t('coparent.invitation.sendButton') : t('coparent.invitation.premiumButton')}
          </Button>
        </Box>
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
        <DialogActions>
          <Button onClick={handleClosePremiumDialog}>{t('coparent.invitation.cancelButton')}</Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleUpgradeAccount}
            startIcon={<DiamondIcon />}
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
          <DialogActions>
            <Button onClick={handleCloseDialog}>{t('coparent.invitation.cancelButton')}</Button>
            <Button
              onClick={handleSendInvitation}
              variant="contained"
              color="primary"
              disabled={!email || !selectedChild || loading}
              startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
            >
              {t('coparent.invitation.sendButton')}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <TabPanel value={tabValue} index={0}>
        {sentInvitations.length === 0 ? (
          <Box sx={{ py: 3, textAlign: 'center' }}>
            <Typography variant="body1" sx={{ mb: 2 }}>{t('coparent.invitation.noSent')}</Typography>
            <Button
              variant="outlined"
              startIcon={isPremiumUser ? <SendIcon /> : <LockIcon />}
              onClick={handleOpenDialog}
              disabled={loading}
              color={isPremiumUser ? "primary" : "secondary"}
            >
              {isPremiumUser ? t('coparent.invitation.sendFirst') : t('coparent.invitation.premiumButton')}
            </Button>
          </Box>
        ) : (
          <List>
            {sentInvitations.map((invitation) => (
              <ListItem 
                key={invitation.id}
                secondaryAction={
                  invitation.status === 'pending' ? (
                    <IconButton 
                      edge="end" 
                      aria-label="cancel" 
                      onClick={() => handleCancelInvitation(invitation.id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  ) : invitation.status === 'accepted' ? (
                    <Button
                      color="error"
                      variant="outlined"
                      onClick={() => {
                        if (window.confirm(t('coparent.invitation.confirmRemove'))) {
                          handleRemoveCoParent(invitation.recipientEmail, invitation.childId);
                        }
                      }}
                      startIcon={<DeleteIcon />}
                    >
                      {t('coparent.invitation.removeButton')}
                    </Button>
                  ) : null
                }
              >
                <ListItemText
                  primary={
                    <>
                      {t('coparent.invitation.to')}: {invitation.recipientEmail}
                      {invitation.childName && (
                        <Typography component="span" variant="body2" color="text.secondary">
                          {' '}({t('coparent.invitation.child')}: {invitation.childName})
                        </Typography>
                      )}
                    </>
                  }
                  secondary={
                    <>
                      <Typography component="span" variant="body2" color="text.primary">
                        {t('coparent.invitation.status')}: {getStatusChip(invitation.status)}
                      </Typography>
                      <br />
                      <Typography component="span" variant="body2">
                        {t('coparent.invitation.sent')}: {new Date(invitation.createdAt).toLocaleDateString()}
                      </Typography>
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}
      </TabPanel>
      
      <TabPanel value={tabValue} index={1}>
        {receivedInvitations.length === 0 ? (
          <Typography variant="body1" sx={{ py: 2 }}>{t('coparent.invitation.noReceived')}</Typography>
        ) : (
          <List>
            {receivedInvitations.map((invitation) => (
              <ListItem 
                key={invitation.id}
                secondaryAction={
                  invitation.status === 'pending' ? (
                    <Box>
                      <IconButton 
                        color="success"
                        onClick={() => handleAcceptInvitation(invitation.id)}
                      >
                        <CheckIcon />
                      </IconButton>
                      <IconButton 
                        color="error"
                        onClick={() => handleDeclineInvitation(invitation.id)}
                      >
                        <CloseIcon />
                      </IconButton>
                    </Box>
                  ) : null
                }
              >
                <ListItemText
                  primary={
                    <>
                      {t('coparent.invitation.from')}: {invitation.senderEmail}
                      {invitation.childName && (
                        <Typography component="span" variant="body2" color="text.secondary">
                          {' '}({t('coparent.invitation.child')}: {invitation.childName})
                        </Typography>
                      )}
                    </>
                  }
                  secondary={
                    <>
                      <Typography component="span" variant="body2" color="text.primary">
                        {t('coparent.invitation.status')}: {getStatusChip(invitation.status)}
                      </Typography>
                      <br />
                      <Typography component="span" variant="body2">
                        {t('coparent.invitation.received')}: {new Date(invitation.createdAt).toLocaleDateString()}
                      </Typography>
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}
      </TabPanel>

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