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
  FormControlLabel,
  Checkbox,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Divider,
  Alert,
  CircularProgress,
  Paper,
  useTheme,
  Tab,
  Tabs,
  Grid,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  Snackbar,
  useMediaQuery
} from '@mui/material';
import {
  Send as SendIcon,
  Delete as DeleteIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Email as EmailIcon,
  AccessTime as TimeIcon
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
  arrayUnion, 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import DirectCoParentService from './DirectCoParentService';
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

const CoParentInvitations: React.FC = () => {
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

  // 修复共同父母关系的函数
  // Function to repair co-parent relationship
  const handleRepairCoParentRelationship = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // 1. Get current user profile
      // 获取当前用户资料
      const currentUserProfile = await getUserProfile(user.uid);
      if (!currentUserProfile) {
        throw new Error('Current user profile not found');
      }
      
      // 2. Get accepted invitations
      // 获取已接受的邀请
      const receivedInvitations = await getReceivedInvitations(user.email || '');
      const acceptedInvitations = receivedInvitations.filter(inv => inv.status === 'accepted');
      
      if (acceptedInvitations.length === 0) {
        setError('No accepted invitations found');
        return;
      }
      
      // 3. Process each accepted invitation
      // 处理每个已接受的邀请
      for (const invitation of acceptedInvitations) {
        // Get original parent's profile
        // 获取原始父母的资料
        const originalParentProfile = await getUserProfile(invitation.senderId);
        if (!originalParentProfile) continue;
        
        // Create co-parent entries
        // 创建共同父母条目
        const now = new Date().toISOString();
        
        // Entry for original parent's profile
        // 原始父母资料中的条目
        const coParentEntry = {
          userId: user.uid,
          email: user.email || '',
          name: `${currentUserProfile.firstName || ''} ${currentUserProfile.lastName || ''}`.trim(),
          sharedChildren: [invitation.childId],
          since: now
        };
        
        // Entry for co-parent's profile
        // 共同父母资料中的条目
        const originalParentEntry = {
          userId: invitation.senderId,
          email: invitation.senderEmail,
          name: invitation.senderName,
          sharedChildren: [invitation.childId],
          since: now
        };
        
        // Update original parent's profile
        // 更新原始父母的资料
        const originalParentRef = doc(db, 'users', invitation.senderId);
        await updateDoc(originalParentRef, {
          coParents: arrayUnion(coParentEntry)
        });
        
        // Update co-parent's profile
        // 更新共同父母的资料
        const coParentRef = doc(db, 'users', user.uid);
        await updateDoc(coParentRef, {
          coParents: arrayUnion(originalParentEntry)
        });
      }
      
      setSuccess('Co-parent relationship repaired successfully! Please refresh the page.');
      setTimeout(() => window.location.reload(), 2000);
    } catch (error: any) {
      console.error('Error repairing co-parent relationship:', error);
      setError('修复时发生错误: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="co-parent invitation tabs">
          <Tab label="Sent Invitations" />
          <Tab label="Received Invitations" />
        </Tabs>
        <Button 
          variant="contained" 
          startIcon={<SendIcon />} 
          onClick={handleOpenDialog}
          size={isMobile ? "small" : "medium"}
        >
          Send Invitation
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>
      )}
      
      <Box sx={{ mt: 2, mb: 2 }}>
        <DirectCoParentService />
      </Box>
      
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

      <TabPanel value={tabValue} index={0}>
        {sentInvitations.length === 0 ? (
          <Typography variant="body1" sx={{ py: 2 }}>No sent invitations.</Typography>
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
      
      <Box sx={{ mt: 3, mb: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="subtitle1" fontWeight="bold">
          如果看不到共享儿童，请使用以下按钮修复：
        </Typography>
        
        <Typography variant="body2" sx={{ mb: 1 }}>
          由于Firebase安全规则限制，只有原始父母可以发送邀请，共同父母无法自动创建关系。您可以尝试修复现有关系或获取详细步骤。如果您看到"No accepted invitations"错误，请确保您使用正确的账户登录。
          <br />
          <i>Due to Firebase security rules, only the original parent can send invitations. Co-parents cannot automatically create relationships. If you see a "No accepted invitations" error, please make sure you're logged in with the correct account. The original parent (who owns the children) should send the invitation, and the co-parent should accept it.</i>
        </Typography>
        
        <Button 
          variant="contained" 
          color="error" 
          onClick={handleRepairCoParentRelationship}
          disabled={loading}
          sx={{ fontWeight: 'bold' }}
        >
          修复共同父母关系 / Repair Co-parent Relationship
        </Button>
        
        <Typography variant="body2" color="text.secondary">
          如果方法1不起作用，请使用方法2获取邀请步骤：
        </Typography>
        
        <Button 
          variant="contained" 
          color="warning" 
          onClick={async () => {
            if (!user) return;
            
            try {
              setLoading(true);
              
              // Get email from input or use current user's email
              const parentEmail = prompt("请输入拥有儿童的父母邮箱 (Enter the email of the parent who has the children):");
              if (!parentEmail) {
                setError('邮箱是必填的 (Email is required)');
                setLoading(false);
                return;
              }
              
              // Instead of trying to create invitations, show instructions
              setSuccess(`
                由于安全限制，我们无法代表父母自动创建邀请。请按照以下步骤操作：
                
                1. 请联系邮箱为 ${parentEmail} 的父母
                2. 请他们登录此应用并为您发送邀请
                3. 他们需要点击"Send Invitation"按钮并输入您的邮箱：${user.email || ''}
                4. 一旦您收到邀请，请点击"接受"按钮
                5. 然后使用"方法1"按钮修复关系
                
                Due to security restrictions, we cannot automatically create invitations on behalf of the parent. Please follow these steps:
                
                1. Contact the parent with email ${parentEmail}
                2. Ask them to log in to this app and send you an invitation
                3. They should click the "Send Invitation" button and enter your email: ${user.email || ''}
                4. Once you receive the invitation, click the "Accept" button
                5. Then use the "Method 1" button to fix the relationship
              `);
              
              setLoading(false);
            } catch (error: any) {
              console.error('Error:', error);
              setError('错误: ' + error.message);
              setLoading(false);
            }
          }}
          disabled={loading}
          sx={{ fontWeight: 'bold' }}
        >
          方法2: 显示邀请步骤指引
        </Button>
      </Box>

      <Dialog open={openDialog} onClose={handleCloseDialog}>
        <DialogTitle>Invite Co-Parent</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>
          )}
          <TextField
            margin="normal"
            fullWidth
            label="Co-Parent Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Child</InputLabel>
            <Select
              value={selectedChild}
              onChange={(e) => setSelectedChild(e.target.value as string)}
              label="Child"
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
            disabled={!email || !selectedChild || loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Send Invitation'}
          </Button>
        </DialogActions>
      </Dialog>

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