import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Alert,
  Button,
  Tabs,
  Tab,
  Grid,
  Card,
  CardContent,
  CardActions,
  TextField,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Divider,
  useTheme,
  useMediaQuery,
  Badge,
  Tooltip
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  ChildCare as ChildCareIcon,
  Settings as SettingsIcon,
  Security as SecurityIcon,
  Analytics as AnalyticsIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AdminPanelSettings as AdminIcon,
  Warning as WarningIcon,
  CheckCircle as CheckIcon,
  Block as BlockIcon,
  Refresh as RefreshIcon,
  Email as EmailIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import AdminCoParentTool from '../admin/AdminCoParentTool';
import InvitationAndEmailAdmin from '../components/Admin/InvitationAndEmailAdmin';

// Import services we'll need
import { getUserProfile } from '../services/userService';
import { getAllAccessibleChildProfiles, getChildProfile } from '../services/childProfileService';
import { cleanupOrphanedChildrenAccess } from '../services/coParentService';
import { db, collection, getDocs, query, where, orderBy } from '../config/firebase';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const AdminPortal: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDarkMode = theme.palette.mode === 'dark';
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [currentTab, setCurrentTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // User management state
  const [users, setUsers] = useState<any[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [userDialogOpen, setUserDialogOpen] = useState(false);

  // Children management state
  const [children, setChildren] = useState<any[]>([]);
  const [childSearchTerm, setChildSearchTerm] = useState('');
  const [orphanedChildren, setOrphanedChildren] = useState<any[]>([]);
  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [childDialogOpen, setChildDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // System Settings state
  const [premiumDialogOpen, setPremiumDialogOpen] = useState(false);
  const [premiumUserSearch, setPremiumUserSearch] = useState('');
  const [orphanedActivitiesDialogOpen, setOrphanedActivitiesDialogOpen] = useState(false);
  const [orphanedActivities, setOrphanedActivities] = useState<any[]>([]);

  // System stats
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    premiumUsers: 0,
    totalChildren: 0,
    orphanedActivities: 0,
    totalActivities: 0
  });

  // Early return logic extracted and moved to the end of the component evaluation
  // to comply with ESLint react-hooks/rules-of-hooks

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  // Load system statistics
  const loadSystemStats = async () => {
    try {
      setLoading(true);

      // Load users
      const usersCollection = collection(db, 'users');
      const usersSnapshot = await getDocs(usersCollection);
      const totalUsers = usersSnapshot.size;

      let premiumUsers = 0;
      usersSnapshot.forEach(doc => {
        const userData = doc.data();
        if (userData.isPremium === true) {
          premiumUsers++;
        }
      });

      // Load children
      const childrenCollection = collection(db, 'childProfiles');
      const childrenSnapshot = await getDocs(childrenCollection);
      const totalChildren = childrenSnapshot.size;

      // Load activities
      const activitiesCollection = collection(db, 'activities');
      const activitiesSnapshot = await getDocs(activitiesCollection);
      const totalActivities = activitiesSnapshot.size;

      // Find orphaned activities (activities without valid children)
      let orphanedActivities = 0;
      const childIds = new Set();
      childrenSnapshot.forEach(doc => childIds.add(doc.id));

      activitiesSnapshot.forEach(doc => {
        const activityData = doc.data();
        const hasValidChild = activityData.childId && childIds.has(activityData.childId);
        const hasValidChildren = activityData.children && Array.isArray(activityData.children) &&
          activityData.children.some((id: string) => childIds.has(id));

        if (!hasValidChild && !hasValidChildren) {
          orphanedActivities++;
        }
      });

      setSystemStats({
        totalUsers,
        premiumUsers,
        totalChildren,
        orphanedActivities,
        totalActivities
      });
    } catch (err) {
      console.error('Error loading system statistics:', err);
      setError('Failed to load system statistics');
    } finally {
      setLoading(false);
    }
  };

  // Load users for management
  const loadUsers = async () => {
    try {
      setLoading(true);

      // Load all users
      const usersCollection = collection(db, 'users');
      const usersSnapshot = await getDocs(usersCollection);

      // Load all children to count per user
      const childrenCollection = collection(db, 'childProfiles');
      const childrenSnapshot = await getDocs(childrenCollection);
      const childrenByParent: Record<string, number> = {};

      childrenSnapshot.forEach(doc => {
        const childData = doc.data();
        if (childData.parentId) {
          childrenByParent[childData.parentId] = (childrenByParent[childData.parentId] || 0) + 1;
        }
      });

      const loadedUsers: any[] = [];
      usersSnapshot.forEach(doc => {
        const userData = doc.data();
        loadedUsers.push({
          id: doc.id,
          email: userData.email || 'No email',
          displayName: userData.displayName || userData.name || 'Unknown',
          isPremium: userData.isPremium === true,
          isAdmin: userData.isAdmin === true,
          lastLogin: userData.lastLoginAt ? new Date(userData.lastLoginAt).toLocaleDateString() : 'Never',
          childrenCount: childrenByParent[doc.id] || 0,
          createdAt: userData.createdAt,
          phoneNumber: userData.phoneNumber
        });
      });

      // Sort by most recent activity
      loadedUsers.sort((a, b) => {
        if (a.lastLogin === 'Never' && b.lastLogin === 'Never') return 0;
        if (a.lastLogin === 'Never') return 1;
        if (b.lastLogin === 'Never') return -1;
        return new Date(b.lastLogin).getTime() - new Date(a.lastLogin).getTime();
      });

      setUsers(loadedUsers);
    } catch (err) {
      console.error('Error loading users:', err);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  // Load children metadata only (GDPR/ISO 27001 compliant)
  // ✅ Admin can see: IDs, colors, timestamps, orphaned status
  // ❌ Admin CANNOT see: Names, ages, schools, parent emails (PII)
  const loadChildren = async () => {
    try {
      setLoading(true);

      // Import audit logging
      const { logAdminAccess } = await import('../services/auditLogService');
      const { AdminAction, ResourceType } = await import('../types/auditLog');

      // Log admin access to child metadata
      if (user) {
        await logAdminAccess(
          user.uid,
          user.email || 'unknown',
          AdminAction.VIEW_CHILDREN_METADATA,
          ResourceType.CHILD_PROFILE,
          undefined,
          { viewMode: 'metadata_only' }
        );
      }

      // Load all children
      const childrenCollection = collection(db, 'childProfiles');
      const childrenSnapshot = await getDocs(childrenCollection);

      // Load all users to check for orphaned children
      const usersCollection = collection(db, 'users');
      const usersSnapshot = await getDocs(usersCollection);
      const userIds = new Set();

      usersSnapshot.forEach(doc => {
        userIds.add(doc.id);
      });

      const loadedChildren: any[] = [];
      const foundOrphanedChildren: any[] = [];

      childrenSnapshot.forEach(doc => {
        const childData = doc.data();

        // ✅ SECURE: Only load metadata, NO PII
        const childInfo = {
          id: doc.id,
          // Display profile number instead of name (privacy-preserving)
          name: `Child Profile #${doc.id.substring(0, 8)}`,
          parentId: childData.parentId,
          // Show parent ID, not email (metadata only)
          parentEmail: `Parent ID: ${childData.parentId?.substring(0, 8) || 'Unknown'}`,
          // ❌ NO age exposed
          age: undefined,
          // ❌ NO school exposed
          school: undefined,
          // ✅ Color code is metadata, not PII
          colorCode: childData.colorCode || '#1976d2',
          // ✅ Timestamps are metadata
          createdAt: childData.createdAt,
          // ✅ Orphaned status is system health metric
          isOrphaned: !userIds.has(childData.parentId)
        };

        loadedChildren.push(childInfo);

        if (childInfo.isOrphaned) {
          foundOrphanedChildren.push(childInfo);
        }
      });

      // Sort by creation date (newest first) instead of name
      loadedChildren.sort((a, b) => {
        if (!a.createdAt && !b.createdAt) return 0;
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      setChildren(loadedChildren);
      setOrphanedChildren(foundOrphanedChildren);
    } catch (err) {
      console.error('Error loading children:', err);
      setError('Failed to load children');
    } finally {
      setLoading(false);
    }
  };

  // Handler functions for user management
  const handleViewUserDetails = (user: any) => {
    setSelectedUser(user);
    setUserDialogOpen(true);
  };

  // Handler functions for child management
  const handleViewChildDetails = (child: any) => {
    setSelectedChild(child);
    setChildDialogOpen(true);
  };

  const handleDeleteOrphanedChild = async (child: any) => {
    setSelectedChild(child);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteChild = async () => {
    if (!selectedChild || !user) return;

    try {
      setLoading(true);

      // Import audit logging
      const { logAdminAccess } = await import('../services/auditLogService');
      const { AdminAction, ResourceType } = await import('../types/auditLog');
      const { deleteDoc, doc } = await import('firebase/firestore');

      // Log admin action
      await logAdminAccess(
        user.uid,
        user.email || 'unknown',
        AdminAction.DELETE_ORPHANED_DATA,
        ResourceType.CHILD_PROFILE,
        selectedChild.id,
        { reason: 'orphaned_child_cleanup' }
      );

      // Delete the child profile
      await deleteDoc(doc(db, 'childProfiles', selectedChild.id));

      setSuccess(`Successfully deleted orphaned child profile: ${selectedChild.id.substring(0, 8)}`);
      setDeleteConfirmOpen(false);
      setSelectedChild(null);

      // Reload children list
      await loadChildren();
      await loadSystemStats();
    } catch (err: any) {
      console.error('Error deleting child:', err);
      setError(`Failed to delete child: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // System Settings handlers
  const handleTogglePremium = async (userId: string, currentStatus: boolean) => {
    if (!user) return;

    try {
      setLoading(true);

      // Import required functions
      const { logAdminAccess } = await import('../services/auditLogService');
      const { AdminAction, ResourceType } = await import('../types/auditLog');
      const { updateDoc, doc } = await import('firebase/firestore');

      // Log admin action
      await logAdminAccess(
        user.uid,
        user.email || 'unknown',
        AdminAction.MANAGE_USER,
        ResourceType.USER,
        userId,
        { action: currentStatus ? 'remove_premium' : 'grant_premium' }
      );

      // Update user premium status
      await updateDoc(doc(db, 'users', userId), {
        isPremium: !currentStatus,
        premiumUpdatedAt: new Date().toISOString(),
        premiumUpdatedBy: user.uid
      });

      setSuccess(`Successfully ${!currentStatus ? 'granted' : 'removed'} premium status`);

      // Reload users list
      await loadUsers();
      await loadSystemStats();
    } catch (err: any) {
      console.error('Error toggling premium:', err);
      setError(`Failed to update premium status: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadOrphanedActivities = async () => {
    try {
      setLoading(true);

      // Load all children IDs
      const childrenCollection = collection(db, 'childProfiles');
      const childrenSnapshot = await getDocs(childrenCollection);
      const childIds = new Set();
      childrenSnapshot.forEach(doc => childIds.add(doc.id));

      // Load all activities
      const activitiesCollection = collection(db, 'activities');
      const activitiesSnapshot = await getDocs(activitiesCollection);

      const orphaned: any[] = [];

      activitiesSnapshot.forEach(doc => {
        const activityData = doc.data();
        const hasValidChild = activityData.childId && childIds.has(activityData.childId);
        const hasValidChildren = activityData.children && Array.isArray(activityData.children) &&
          activityData.children.some((id: string) => childIds.has(id));

        if (!hasValidChild && !hasValidChildren) {
          orphaned.push({
            id: doc.id,
            title: activityData.title || 'Untitled Activity',
            childId: activityData.childId || 'None',
            children: activityData.children || [],
            date: activityData.date,
            parentId: activityData.parentId
          });
        }
      });

      setOrphanedActivities(orphaned);
      setOrphanedActivitiesDialogOpen(true);
    } catch (err) {
      console.error('Error loading orphaned activities:', err);
      setError('Failed to load orphaned activities');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOrphanedActivities = async (activityIds: string[]) => {
    if (!user) return;

    try {
      setLoading(true);

      const { logAdminAccess } = await import('../services/auditLogService');
      const { AdminAction, ResourceType } = await import('../types/auditLog');
      const { deleteDoc, doc } = await import('firebase/firestore');

      // Log admin action
      await logAdminAccess(
        user.uid,
        user.email || 'unknown',
        AdminAction.DELETE_ORPHANED_DATA,
        ResourceType.ACTIVITY,
        undefined,
        { count: activityIds.length, activityIds }
      );

      // Delete all orphaned activities
      for (const activityId of activityIds) {
        await deleteDoc(doc(db, 'activities', activityId));
      }

      setSuccess(`Successfully deleted ${activityIds.length} orphaned activities`);
      setOrphanedActivitiesDialogOpen(false);

      // Reload stats
      await loadSystemStats();
    } catch (err: any) {
      console.error('Error deleting orphaned activities:', err);
      setError(`Failed to delete orphaned activities: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin) {
      loadSystemStats();
      loadUsers();
      loadChildren();
    }
  }, [user, isAdmin]);

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    user.displayName?.toLowerCase().includes(userSearchTerm.toLowerCase())
  );

  // Search by metadata only (ID, parent ID, color code)
  const filteredChildren = children.filter(child =>
    child.id.toLowerCase().includes(childSearchTerm.toLowerCase()) ||
    child.parentId?.toLowerCase().includes(childSearchTerm.toLowerCase()) ||
    child.colorCode.toLowerCase().includes(childSearchTerm.toLowerCase())
  );

  // Access control
  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          You must be logged in to access the administration portal.
        </Alert>
        <Box sx={{ mt: 2 }}>
          <Button variant="contained" onClick={() => navigate('/login')}>
            Go to Login
          </Button>
        </Box>
      </Container>
    );
  }

  // Debug mode disabled - proper admin access required
  const debugMode = false;

  if (!isAdmin && !debugMode) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          Access Denied: You do not have administrator privileges.
        </Alert>
        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="body2">
            <strong>Debug Info:</strong><br />
            Current user: {user.email}<br />
            Admin status: {isAdmin ? 'Yes' : 'No'}<br />
            Required admin email: whm1919@hotmail.com
          </Typography>
        </Alert>
        <Box sx={{ mt: 2 }}>
          <Button variant="contained" onClick={() => navigate('/')}>
            Go to Dashboard
          </Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 2, mb: 4 }}>
      {/* Header */}
      <Paper sx={{
        p: 3,
        mb: 3,
        background: isDarkMode
          ? 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)'
          : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        borderRadius: '16px'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <AdminIcon sx={{ fontSize: 40 }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
              Administration Portal
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Comprehensive system management and user administration
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.7, mt: 1 }}>
              User: {user.email} | Admin Status: {isAdmin ? 'Yes' : 'No'} | Debug Mode: {debugMode ? 'On' : 'Off'}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Status Messages */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* System Overview Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            borderRadius: '12px'
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {systemStats.totalUsers}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Users
                  </Typography>
                </Box>
                <PeopleIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            color: 'white',
            borderRadius: '12px'
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {systemStats.premiumUsers}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Premium Users
                  </Typography>
                </Box>
                <SecurityIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            color: 'white',
            borderRadius: '12px'
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {systemStats.totalChildren}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Children
                  </Typography>
                </Box>
                <ChildCareIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            color: 'white',
            borderRadius: '12px'
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {systemStats.totalActivities}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Activities
                  </Typography>
                </Box>
                <AnalyticsIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            background: systemStats.orphanedActivities > 0
              ? 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)'
              : 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
            color: 'white',
            borderRadius: '12px'
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {systemStats.orphanedActivities}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Orphaned Activities
                  </Typography>
                </Box>
                {systemStats.orphanedActivities > 0 ? (
                  <WarningIcon sx={{ fontSize: 40, opacity: 0.8 }} />
                ) : (
                  <CheckIcon sx={{ fontSize: 40, opacity: 0.8 }} />
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Content Tabs */}
      <Paper sx={{
        borderRadius: '16px',
        overflow: 'hidden',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff'
      }}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant={isMobile ? 'scrollable' : 'fullWidth'}
          scrollButtons="auto"
          sx={{
            backgroundColor: isDarkMode ? '#1e1e1e' : '#f5f5f5',
            '& .MuiTab-root': {
              fontWeight: 600,
              textTransform: 'none',
              fontSize: '1rem',
              minHeight: 64,
              color: isDarkMode ? '#9CA3AF' : '#666666',
              '&.Mui-selected': {
                color: isDarkMode ? '#FFFFFF' : '#333333',
              }
            }
          }}
        >
          <Tab icon={<DashboardIcon />} label="Overview" iconPosition="start" />
          <Tab icon={<PeopleIcon />} label="User Management" iconPosition="start" />
          <Tab icon={<ChildCareIcon />} label="Children Management" iconPosition="start" />
          <Tab icon={<SecurityIcon />} label="Co-Parent Tools" iconPosition="start" />
          <Tab icon={<EmailIcon />} label="Invitations & Email" iconPosition="start" />
          <Tab icon={<SettingsIcon />} label="System Settings" iconPosition="start" />
        </Tabs>

        {/* Tab Content */}
        <TabPanel value={currentTab} index={0}>
          <Typography variant="h5" gutterBottom>
            System Overview
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            Welcome to the Kivity Administration Portal. Use the tabs above to manage users, children, co-parent relationships, and system settings.
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Quick Actions
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Button
                      variant="outlined"
                      startIcon={<RefreshIcon />}
                      onClick={loadSystemStats}
                      disabled={loading}
                    >
                      Refresh Statistics
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<WarningIcon />}
                      color="warning"
                      onClick={() => setCurrentTab(3)}
                    >
                      Co-Parent Cleanup Tools
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    System Health
                  </Typography>
                  <List dense>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: 'success.main' }}>
                          <CheckIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary="Database Connection"
                        secondary="Operational"
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: systemStats.orphanedActivities > 0 ? 'warning.main' : 'success.main' }}>
                          {systemStats.orphanedActivities > 0 ? <WarningIcon /> : <CheckIcon />}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary="Data Integrity"
                        secondary={systemStats.orphanedActivities > 0 ? `${systemStats.orphanedActivities} orphaned activities` : 'All clean'}
                      />
                    </ListItem>
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={1}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5">
              User Management
            </Typography>
            <Button
              variant="contained"
              startIcon={<RefreshIcon />}
              onClick={loadUsers}
              disabled={loading}
            >
              Refresh Users
            </Button>
          </Box>

          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search users by email or name..."
            value={userSearchTerm}
            onChange={(e) => setUserSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
            }}
            sx={{ mb: 3 }}
          />

          <Grid container spacing={2}>
            {filteredUsers.map((user) => (
              <Grid item xs={12} md={6} lg={4} key={user.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar sx={{ mr: 2, bgcolor: user.isAdmin ? 'error.main' : 'primary.main' }}>
                        {user.email.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="subtitle1" noWrap>
                          {user.displayName || 'No name'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {user.email}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                      {user.isPremium && (
                        <Chip label="Premium" color="primary" size="small" />
                      )}
                      {user.isAdmin && (
                        <Chip label="Admin" color="error" size="small" />
                      )}
                      <Chip
                        label={`${user.childrenCount} children`}
                        variant="outlined"
                        size="small"
                      />
                    </Box>

                    <Typography variant="caption" color="text.secondary">
                      Last login: {user.lastLogin}
                    </Typography>
                  </CardContent>
                  <CardActions>
                    <Button
                      size="small"
                      startIcon={<EditIcon />}
                      onClick={() => handleViewUserDetails(user)}
                    >
                      View Details
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={2}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5">
              Children Management
            </Typography>
            <Button
              variant="contained"
              startIcon={<RefreshIcon />}
              onClick={loadChildren}
              disabled={loading}
            >
              Refresh Children
            </Button>
          </Box>

          {orphanedChildren.length > 0 && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              Found {orphanedChildren.length} orphaned children (children whose parent accounts no longer exist).
            </Alert>
          )}

          <Alert severity="info" sx={{ mb: 2 }}>
            🔒 Privacy Mode: Only metadata (IDs, colors, timestamps) is shown. No child PII is accessible.
          </Alert>

          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search by Child ID, Parent ID, or Color Code..."
            value={childSearchTerm}
            onChange={(e) => setChildSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
            }}
            sx={{ mb: 3 }}
          />

          <Grid container spacing={2}>
            {filteredChildren.map((child) => (
              <Grid item xs={12} md={6} lg={4} key={child.id}>
                <Card sx={{
                  borderLeft: `4px solid ${child.colorCode}`,
                  backgroundColor: child.isOrphaned ? 'error.light' : 'background.paper'
                }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar
                        sx={{
                          mr: 2,
                          bgcolor: child.colorCode,
                          color: 'white'
                        }}
                      >
                        {child.name.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h6" noWrap>
                          {child.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          Parent: {child.parentEmail}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                      {child.age && (
                        <Chip label={`Age ${child.age}`} size="small" variant="outlined" />
                      )}
                      {child.school && (
                        <Chip label={child.school} size="small" variant="outlined" />
                      )}
                      {child.isOrphaned && (
                        <Chip label="Orphaned" color="error" size="small" />
                      )}
                    </Box>

                    <Typography variant="caption" color="text.secondary">
                      Child ID: {child.id}
                    </Typography>
                  </CardContent>
                  <CardActions>
                    <Button
                      size="small"
                      startIcon={<EditIcon />}
                      onClick={() => handleViewChildDetails(child)}
                    >
                      View Details
                    </Button>
                    {child.isOrphaned && (
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteIcon />}
                        onClick={() => handleDeleteOrphanedChild(child)}
                      >
                        Delete
                      </Button>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>

          {filteredChildren.length === 0 && !loading && (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body1" color="text.secondary">
                No children found matching your search criteria.
              </Typography>
            </Box>
          )}
        </TabPanel>

        <TabPanel value={currentTab} index={3}>
          <Typography variant="h5" gutterBottom>
            Co-Parent Relationship Tools
          </Typography>
          <AdminCoParentTool />
        </TabPanel>

        <TabPanel value={currentTab} index={4}>
          <InvitationAndEmailAdmin />
        </TabPanel>

        <TabPanel value={currentTab} index={5}>
          <Typography variant="h5" gutterBottom>
            System Settings
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Manage premium features, clean up orphaned data, and configure system settings.
          </Typography>

          <Grid container spacing={3}>
            {/* Premium Management Card */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <SecurityIcon sx={{ mr: 1, color: 'primary.main' }} />
                    <Typography variant="h6">
                      Premium Management
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    Grant or remove premium features for users without requiring payment.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    onClick={() => setPremiumDialogOpen(true)}
                  >
                    Manage Premium Users
                  </Button>
                </CardContent>
              </Card>
            </Grid>

            {/* Orphaned Activities Cleanup Card */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <WarningIcon sx={{ mr: 1, color: 'warning.main' }} />
                    <Typography variant="h6">
                      Orphaned Activities
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    Clean up activities that are not linked to any valid child profiles.
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Chip
                      label={`${systemStats.orphanedActivities} orphaned`}
                      color={systemStats.orphanedActivities > 0 ? 'warning' : 'success'}
                      size="small"
                    />
                    <Button
                      variant="contained"
                      color="warning"
                      fullWidth
                      onClick={loadOrphanedActivities}
                      disabled={systemStats.orphanedActivities === 0}
                    >
                      View & Clean Up
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* System Health Card */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <CheckIcon sx={{ mr: 1, color: 'success.main' }} />
                    <Typography variant="h6">
                      System Health
                    </Typography>
                  </Box>
                  <List dense>
                    <ListItem>
                      <ListItemText
                        primary="Database Status"
                        secondary="Operational"
                      />
                      <Chip label="OK" color="success" size="small" />
                    </ListItem>
                    <ListItem>
                      <ListItemText
                        primary="Orphaned Children"
                        secondary={`${orphanedChildren.length} found`}
                      />
                      <Chip
                        label={orphanedChildren.length === 0 ? 'Clean' : 'Needs Cleanup'}
                        color={orphanedChildren.length === 0 ? 'success' : 'warning'}
                        size="small"
                      />
                    </ListItem>
                  </List>
                </CardContent>
              </Card>
            </Grid>

            {/* Quick Stats Card */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <AnalyticsIcon sx={{ mr: 1, color: 'info.main' }} />
                    <Typography variant="h6">
                      Quick Statistics
                    </Typography>
                  </Box>
                  <List dense>
                    <ListItem>
                      <ListItemText primary="Total Users" />
                      <Typography variant="body2">{systemStats.totalUsers}</Typography>
                    </ListItem>
                    <ListItem>
                      <ListItemText primary="Premium Users" />
                      <Typography variant="body2">{systemStats.premiumUsers}</Typography>
                    </ListItem>
                    <ListItem>
                      <ListItemText primary="Total Children" />
                      <Typography variant="body2">{systemStats.totalChildren}</Typography>
                    </ListItem>
                    <ListItem>
                      <ListItemText primary="Total Activities" />
                      <Typography variant="body2">{systemStats.totalActivities}</Typography>
                    </ListItem>
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>
      </Paper>

      {/* User Details Dialog */}
      <Dialog
        open={userDialogOpen}
        onClose={() => setUserDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          User Details
        </DialogTitle>
        <DialogContent>
          {selectedUser && (
            <Box sx={{ pt: 2 }}>
              <Typography variant="h6" gutterBottom>
                {selectedUser.displayName || 'No Name'}
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">
                    Email:
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    {selectedUser.email}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">
                    User ID (for manual operations):
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={selectedUser.id}
                    InputProps={{
                      readOnly: true,
                    }}
                    sx={{ mt: 0.5 }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">
                    Children Count:
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    {selectedUser.childrenCount}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">
                    Last Login:
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    {selectedUser.lastLogin}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">
                    Status:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                    {selectedUser.isPremium && (
                      <Chip label="Premium" color="primary" size="small" />
                    )}
                    {selectedUser.isAdmin && (
                      <Chip label="Admin" color="error" size="small" />
                    )}
                    {!selectedUser.isPremium && !selectedUser.isAdmin && (
                      <Chip label="Free Tier" variant="outlined" size="small" />
                    )}
                  </Box>
                </Grid>
              </Grid>

              <Alert severity="info" sx={{ mt: 3 }}>
                <Typography variant="body2">
                  <strong>For Manual Operations:</strong><br />
                  Use the User ID above to manually manage relationships, assign children, or update co-parent connections in the "Co-Parent Tools" tab.
                </Typography>
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUserDialogOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Child Details Dialog */}
      <Dialog
        open={childDialogOpen}
        onClose={() => setChildDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Child Profile Details (Privacy Mode)
        </DialogTitle>
        <DialogContent>
          {selectedChild && (
            <Box sx={{ pt: 2 }}>
              <Alert severity="info" sx={{ mb: 3 }}>
                🔒 Privacy Mode: Only metadata is shown. No child PII accessible.
              </Alert>

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">
                    Child Profile ID (for manual operations):
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={selectedChild.id}
                    InputProps={{
                      readOnly: true,
                    }}
                    sx={{ mt: 0.5 }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">
                    Parent User ID (for manual operations):
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={selectedChild.parentId || 'Unknown'}
                    InputProps={{
                      readOnly: true,
                    }}
                    sx={{ mt: 0.5 }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">
                    Color Code:
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        backgroundColor: selectedChild.colorCode,
                        borderRadius: 1,
                        border: '1px solid #ddd'
                      }}
                    />
                    <Typography variant="body1">
                      {selectedChild.colorCode}
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">
                    Status:
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    {selectedChild.isOrphaned ? (
                      <Chip label="Orphaned (No Parent)" color="error" size="small" />
                    ) : (
                      <Chip label="Active" color="success" size="small" />
                    )}
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">
                    Created At:
                  </Typography>
                  <Typography variant="body1">
                    {selectedChild.createdAt ? new Date(selectedChild.createdAt).toLocaleDateString() : 'Unknown'}
                  </Typography>
                </Grid>
              </Grid>

              <Alert severity="warning" sx={{ mt: 3 }}>
                <Typography variant="body2">
                  <strong>For Manual Operations:</strong><br />
                  Use the Child ID and Parent ID above to manually manage parent-child relationships in the "Co-Parent Tools" tab.
                </Typography>
              </Alert>

              {selectedChild.isOrphaned && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    <strong>Orphaned Profile:</strong><br />
                    This child profile has no active parent account. You can safely delete it using the "Delete" button on the child card.
                  </Typography>
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setChildDialogOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <WarningIcon color="error" />
            Confirm Delete
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedChild && (
            <Box>
              <Alert severity="warning" sx={{ mb: 2 }}>
                This action cannot be undone!
              </Alert>

              <Typography variant="body1" gutterBottom>
                Are you sure you want to delete this orphaned child profile?
              </Typography>

              <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid #ddd' }}>
                <Typography variant="body2" color="text.secondary">
                  Child ID:
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                  {selectedChild.id}
                </Typography>
              </Box>

              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                This will permanently remove the child profile from the database. All associated activities will become orphaned.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteConfirmOpen(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmDeleteChild}
            color="error"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} /> : <DeleteIcon />}
          >
            {loading ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Premium Management Dialog */}
      <Dialog
        open={premiumDialogOpen}
        onClose={() => setPremiumDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Premium User Management</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Alert severity="info" sx={{ mb: 3 }}>
              Grant or remove premium features for users. Changes take effect immediately.
            </Alert>

            <TextField
              fullWidth
              placeholder="Search by email or name..."
              value={premiumUserSearch}
              onChange={(e) => setPremiumUserSearch(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1 }} />
              }}
              sx={{ mb: 2 }}
            />

            <List>
              {users
                .filter(u =>
                  u.email.toLowerCase().includes(premiumUserSearch.toLowerCase()) ||
                  u.displayName?.toLowerCase().includes(premiumUserSearch.toLowerCase())
                )
                .map(user => (
                  <ListItem
                    key={user.id}
                    secondaryAction={
                      <Button
                        variant={user.isPremium ? 'outlined' : 'contained'}
                        color={user.isPremium ? 'error' : 'primary'}
                        size="small"
                        onClick={() => handleTogglePremium(user.id, user.isPremium)}
                        disabled={loading}
                      >
                        {user.isPremium ? 'Remove Premium' : 'Grant Premium'}
                      </Button>
                    }
                  >
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: user.isPremium ? 'primary.main' : 'grey.400' }}>
                        {user.email.charAt(0).toUpperCase()}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={user.displayName || 'No name'}
                      secondary={`${user.email} • ${user.childrenCount} children`}
                    />
                    {user.isPremium && (
                      <Chip label="Premium" color="primary" size="small" sx={{ mr: 1 }} />
                    )}
                  </ListItem>
                ))}
            </List>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPremiumDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Orphaned Activities Dialog */}
      <Dialog
        open={orphanedActivitiesDialogOpen}
        onClose={() => setOrphanedActivitiesDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <WarningIcon color="warning" />
            Orphaned Activities ({orphanedActivities.length})
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Alert severity="warning" sx={{ mb: 3 }}>
              These activities are not linked to any valid child profiles. They can be safely deleted.
            </Alert>

            {orphanedActivities.length > 0 ? (
              <List>
                {orphanedActivities.map(activity => (
                  <ListItem key={activity.id}>
                    <ListItemText
                      primary={activity.title}
                      secondary={`Activity ID: ${activity.id.substring(0, 16)}... • Date: ${activity.date || 'N/A'}`}
                    />
                    <Chip label="Orphaned" color="warning" size="small" />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No orphaned activities found.
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOrphanedActivitiesDialogOpen(false)} disabled={loading}>
            Cancel
          </Button>
          {orphanedActivities.length > 0 && (
            <Button
              onClick={() => handleDeleteOrphanedActivities(orphanedActivities.map(a => a.id))}
              color="error"
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={16} /> : <DeleteIcon />}
            >
              {loading ? 'Deleting...' : `Delete All (${orphanedActivities.length})`}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminPortal;