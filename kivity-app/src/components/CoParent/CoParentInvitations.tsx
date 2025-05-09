import React, { useState, useEffect } from 'react';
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
  ListItemSecondaryAction,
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
  useMediaQuery
} from '@mui/material';
import {
  Send as SendIcon,
  Delete as DeleteIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  AccessTime as TimeIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { getChildProfiles } from '../../services/childProfileService';
import {
  createInvitation,
  getSentInvitations,
  getReceivedInvitations,
  cancelInvitation,
  updateInvitationStatus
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
  writeBatch
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Link as RouterLink } from 'react-router-dom';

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
  const [tabValue, setTabValue] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form state
  const [email, setEmail] = useState('');
  const [selectedChild, setSelectedChild] = useState('');
  const [children, setChildren] = useState<Child[]>([]);
  
  // Invitations state
  const [sentInvitations, setSentInvitations] = useState<CoParentInvitation[]>([]);
  const [receivedInvitations, setReceivedInvitations] = useState<CoParentInvitation[]>([]);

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
        const sent = await getSentInvitations(user.uid);
        const received = await getReceivedInvitations(user.email || '');
        console.log('Loaded invitations - Sent:', sent, 'Received:', received);
        setSentInvitations(sent);
        setReceivedInvitations(received);
      }
    } catch (error) {
      console.error('Error loading invitations:', error);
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
      setError('This is a premium feature. Please upgrade your account to invite co-parents.');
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

  const handleSendInvitation = async () => {
    if (!user || !selectedChild) return;
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const selectedChildData = children.find(child => child.id === selectedChild);
      if (!selectedChildData) {
        throw new Error('Selected child not found');
      }

      await createInvitation(
        { recipientEmail: email, childId: selectedChild },
        user.displayName || 'Unknown User',
        user.email || '',
        user.uid,
        selectedChildData.name
      );

      setSuccess('Invitation sent successfully!');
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
      await cancelInvitation(invitationId);
      loadInvitations();
      setSuccess('Invitation cancelled successfully');
      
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
    if (!invitationId) return;
    setError('');
    setSuccess('');
    try {
      setLoading(true);
      await updateInvitationStatus(invitationId, 'accepted');
      loadInvitations();
      setSuccess('Invitation accepted successfully');
      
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

  const handleRejectInvitation = async (invitationId?: string) => {
    if (!invitationId) return;
    setError('');
    setSuccess('');
    try {
      setLoading(true);
      await updateInvitationStatus(invitationId, 'rejected');
      loadInvitations();
      setSuccess('Invitation rejected successfully');
      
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
        throw new Error('Co-parent user not found');
      }
      
      const coParentUserId = coParentSnapshot.docs[0].id;
      
      // Get both user profiles
      const currentUserProfile = await getUserProfile(user.uid);
      const coParentProfile = await getUserProfile(coParentUserId);
      
      if (!currentUserProfile || !coParentProfile) {
        throw new Error('Could not find user profiles');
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
      
      setSuccess('Co-parent relationship removed successfully');
      setTimeout(() => window.location.reload(), 2000);
    } catch (error: any) {
      console.error('Error removing co-parent:', error);
      setError('Failed to remove co-parent: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'pending':
        return <Chip size="small" icon={<TimeIcon />} label="Pending" color="warning" />;
      case 'accepted':
        return <Chip size="small" icon={<CheckIcon />} label="Accepted" color="success" />;
      case 'rejected':
        return <Chip size="small" icon={<CloseIcon />} label="Rejected" color="error" />;
      case 'expired':
        return <Chip size="small" icon={<TimeIcon />} label="Expired" color="default" />;
      default:
        return null;
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="co-parent invitation tabs">
          <Tab label="Sent Invitations" />
          <Tab label="Received Invitations" />
        </Tabs>
        <Box>
          <IconButton 
            color="primary" 
            onClick={handleRefreshInvitations} 
            disabled={loading}
            title="Refresh Invitations"
            sx={{ mr: 1 }}
          >
            <RefreshIcon />
          </IconButton>
          <Button 
            variant="contained" 
            startIcon={<SendIcon />} 
            onClick={handleOpenDialog}
            size={isMobile ? "small" : "medium"}
          >
            Send Invitation
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>
      )}
      
      {isAdmin && (
        <Box sx={{ mt: 2, mb: 2 }}>
          <Button 
            component={RouterLink} 
            to="/admin-tools" 
            variant="contained" 
            color="secondary"
            sx={{ mb: 2 }}
          >
            Go to Admin Tools
          </Button>
        </Box>
      )}

      {openDialog && (
        <Dialog 
          open={openDialog} 
          onClose={handleCloseDialog}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            Invite Co-Parent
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
                When you invite someone to be a co-parent:
              </Typography>
              <Box component="ul" sx={{ m: 0, pl: 2 }}>
                <Box component="li" sx={{ mb: 0.5 }}>
                  <Typography variant="body2">If they already have a Kivity account, they'll see the invitation here</Typography>
                </Box>
                <Box component="li">
                  <Typography variant="body2">If they don't have an account yet, the system will invite them to create one</Typography>
                </Box>
              </Box>
            </Box>
            
            <TextField
              margin="normal"
              fullWidth
              label="Co-Parent Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter the email address of the other parent"
              helperText="This should be the email they use (or will use) for their Kivity account"
            />
            
            <FormControl fullWidth margin="normal">
              <InputLabel>Child to Share</InputLabel>
              <Select
                value={selectedChild}
                onChange={(e) => setSelectedChild(e.target.value as string)}
                label="Child to Share"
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
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button 
              onClick={handleSendInvitation} 
              variant="contained" 
              color="primary"
              disabled={!email || !selectedChild || loading}
              startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
            >
              Send Invitation
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <TabPanel value={tabValue} index={0}>
        {sentInvitations.length === 0 ? (
          <Box sx={{ py: 3, textAlign: 'center' }}>
            <Typography variant="body1" sx={{ mb: 2 }}>No sent invitations yet.</Typography>
            <Button 
              variant="outlined" 
              startIcon={<SendIcon />}
              onClick={handleOpenDialog}
            >
              Send your first invitation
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
                        if (window.confirm('Are you sure you want to remove this co-parent relationship? This action cannot be undone.')) {
                          handleRemoveCoParent(invitation.recipientEmail, invitation.childId);
                        }
                      }}
                      startIcon={<DeleteIcon />}
                    >
                      Remove Co-parent
                    </Button>
                  ) : null
                }
              >
                <ListItemText
                  primary={
                    <>
                      To: {invitation.recipientEmail}
                      {invitation.childName && (
                        <Typography component="span" variant="body2" color="text.secondary">
                          {' '}(Child: {invitation.childName})
                        </Typography>
                      )}
                    </>
                  }
                  secondary={
                    <>
                      <Typography component="span" variant="body2" color="text.primary">
                        Status: {getStatusChip(invitation.status)}
                      </Typography>
                      <br />
                      <Typography component="span" variant="body2">
                        Sent: {new Date(invitation.createdAt).toLocaleDateString()}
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
          <Typography variant="body1" sx={{ py: 2 }}>No received invitations.</Typography>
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
                        onClick={() => handleRejectInvitation(invitation.id)}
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
                      From: {invitation.senderEmail}
                      {invitation.childName && (
                        <Typography component="span" variant="body2" color="text.secondary">
                          {' '}(Child: {invitation.childName})
                        </Typography>
                      )}
                    </>
                  }
                  secondary={
                    <>
                      <Typography component="span" variant="body2" color="text.primary">
                        Status: {getStatusChip(invitation.status)}
                      </Typography>
                      <br />
                      <Typography component="span" variant="body2">
                        Received: {new Date(invitation.createdAt).toLocaleDateString()}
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