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

// Import Supabase
import { supabase } from '../config/supabase';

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

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  const loadSystemStats = async () => {
    try {
      setLoading(true);

      const [usersCount, childrenCount, activitiesCount, usersReq] = await Promise.all([
        supabase.from('User').select('id', { count: 'exact', head: true }),
        supabase.from('ChildProfile').select('id', { count: 'exact', head: true }),
        supabase.from('Activity').select('id', { count: 'exact', head: true }),
        supabase.from('User').select('isPremium')
      ]);

      const totalUsers = usersCount.count || 0;
      const totalChildren = childrenCount.count || 0;
      const totalActivities = activitiesCount.count || 0;

      let premiumUsers = 0;
      (usersReq.data || []).forEach((u: any) => {
        if (u.isPremium) premiumUsers++;
      });

      // Quick orphaned activities check
      const { data: acts } = await supabase.from('Activity').select('id, childId');
      const { data: kidIds } = await supabase.from('ChildProfile').select('id');
      const validKidIds = new Set((kidIds || []).map(k => k.id));

      let orphaned = 0;
      (acts || []).forEach(a => {
        if (a.childId && !validKidIds.has(a.childId)) {
          orphaned++;
        }
      });

      setSystemStats({
        totalUsers,
        premiumUsers,
        totalChildren,
        orphanedActivities: orphaned,
        totalActivities
      });
    } catch (err) {
      console.error('Error loading system statistics:', err);
      setError('Failed to load system statistics');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      setLoading(true);

      const [usersReq, childrenReq] = await Promise.all([
        supabase.from('User').select('*'),
        supabase.from('ChildProfile').select('parentId')
      ]);

      const childrenByParent: Record<string, number> = {};
      (childrenReq.data || []).forEach(child => {
        if (child.parentId) {
          childrenByParent[child.parentId] = (childrenByParent[child.parentId] || 0) + 1;
        }
      });

      const loadedUsers = (usersReq.data || []).map(u => ({
        id: u.id,
        email: u.email || 'No email',
        displayName: u.displayName || u.name || 'Unknown',
        isPremium: u.isPremium === true,
        isAdmin: u.role === 'ADMIN',
        lastLogin: u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never',
        childrenCount: childrenByParent[u.id] || 0,
        createdAt: u.createdAt,
        phoneNumber: u.phone
      }));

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

  const loadChildren = async () => {
    try {
      setLoading(true);

      if (user) {
        const { logAdminAccess } = await import('../services/auditLogService');
        await logAdminAccess(
          user.uid,
          user.email || 'unknown',
          'VIEW_CHILDREN_METADATA' as any,
          'CHILD_PROFILE' as any,
          undefined,
          { viewMode: 'metadata_only' }
        );
      }

      const [childrenReq, usersReq] = await Promise.all([
        supabase.from('ChildProfile').select('*'),
        supabase.from('User').select('id')
      ]);

      const userIds = new Set((usersReq.data || []).map(u => u.id));

      const loadedChildren: any[] = [];
      const foundOrphanedChildren: any[] = [];

      (childrenReq.data || []).forEach(childData => {
        const isOrphaned = !userIds.has(childData.parentId);
        const childInfo = {
          id: childData.id,
          name: `Child Profile #${childData.id.substring(0, 8)}`,
          parentId: childData.parentId,
          parentEmail: `Parent ID: ${childData.parentId?.substring(0, 8) || 'Unknown'}`,
          colorCode: childData.colorCode || '#1976d2',
          createdAt: childData.createdAt,
          isOrphaned
        };

        loadedChildren.push(childInfo);
        if (isOrphaned) foundOrphanedChildren.push(childInfo);
      });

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

  const handleViewUserDetails = (u: any) => {
    setSelectedUser(u);
    setUserDialogOpen(true);
  };

  const handleViewChildDetails = (c: any) => {
    setSelectedChild(c);
    setChildDialogOpen(true);
  };

  const handleDeleteOrphanedChild = async (c: any) => {
    setSelectedChild(c);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteChild = async () => {
    if (!selectedChild || !user) return;
    try {
      setLoading(true);
      const { logAdminAccess } = await import('../services/auditLogService');
      await logAdminAccess(
        user.uid,
        user.email || 'unknown',
        'DELETE_ORPHANED_DATA' as any,
        'CHILD_PROFILE' as any,
        selectedChild.id,
        { reason: 'orphaned_child_cleanup' }
      );

      await supabase.from('ChildProfile').delete().eq('id', selectedChild.id);

      setSuccess(`Successfully deleted orphaned child profile: ${selectedChild.id.substring(0, 8)}`);
      setDeleteConfirmOpen(false);
      setSelectedChild(null);

      await loadChildren();
      await loadSystemStats();
    } catch (err: any) {
      console.error('Error deleting child:', err);
      setError(`Failed to delete child: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePremium = async (userId: string, currentStatus: boolean) => {
    if (!user) return;
    try {
      setLoading(true);

      const { logAdminAccess } = await import('../services/auditLogService');
      await logAdminAccess(
        user.uid,
        user.email || 'unknown',
        'MANAGE_USER' as any,
        'USER' as any,
        userId,
        { action: currentStatus ? 'remove_premium' : 'grant_premium' }
      );

      await supabase.from('User').update({
        isPremium: !currentStatus,
        updatedAt: new Date().toISOString()
      }).eq('id', userId);

      setSuccess(`Successfully ${!currentStatus ? 'granted' : 'removed'} premium status`);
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
      const [childrenReq, activitiesReq] = await Promise.all([
        supabase.from('ChildProfile').select('id'),
        supabase.from('Activity').select('*')
      ]);

      const childIds = new Set((childrenReq.data || []).map(c => c.id));
      const orphaned: any[] = [];

      (activitiesReq.data || []).forEach(activityData => {
        const hasValidChild = activityData.childId && childIds.has(activityData.childId);
        if (!hasValidChild) {
          orphaned.push({
            id: activityData.id,
            title: activityData.title || 'Untitled Activity',
            childId: activityData.childId || 'None',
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
      await logAdminAccess(
        user.uid,
        user.email || 'unknown',
        'DELETE_ORPHANED_DATA' as any,
        'ACTIVITY' as any,
        undefined,
        { count: activityIds.length, activityIds }
      );

      for (const id of activityIds) {
        await supabase.from('Activity').delete().eq('id', id);
      }

      setSuccess(`Successfully deleted ${activityIds.length} orphaned activities`);
      setOrphanedActivitiesDialogOpen(false);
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

  const filteredChildren = children.filter(child =>
    child.id.toLowerCase().includes(childSearchTerm.toLowerCase()) ||
    child.parentId?.toLowerCase().includes(childSearchTerm.toLowerCase()) ||
    child.colorCode.toLowerCase().includes(childSearchTerm.toLowerCase())
  );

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
              User: {user.email} | Admin Status: {isAdmin ? 'Yes' : 'No'}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(null)}>{success}</Alert>}

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', borderRadius: '12px' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{systemStats.totalUsers}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Total Users</Typography>
                </Box>
                <PeopleIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white', borderRadius: '12px' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{systemStats.premiumUsers}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Premium Users</Typography>
                </Box>
                <SecurityIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white', borderRadius: '12px' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{systemStats.totalChildren}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Total Children</Typography>
                </Box>
                <ChildCareIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', color: 'white', borderRadius: '12px' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{systemStats.totalActivities}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Total Activities</Typography>
                </Box>
                <AnalyticsIcon sx={{ fontSize: 40, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ background: systemStats.orphanedActivities > 0 ? 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' : 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)', color: 'white', borderRadius: '12px' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{systemStats.orphanedActivities}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Orphaned Activities</Typography>
                </Box>
                {systemStats.orphanedActivities > 0 ? <WarningIcon sx={{ fontSize: 40, opacity: 0.8 }} /> : <CheckIcon sx={{ fontSize: 40, opacity: 0.8 }} />}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ borderRadius: '16px', overflow: 'hidden', backgroundColor: isDarkMode ? '#121212' : '#ffffff' }}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant={isMobile ? 'scrollable' : 'fullWidth'}
          scrollButtons="auto"
          sx={{
            backgroundColor: isDarkMode ? '#1e1e1e' : '#f5f5f5',
            '& .MuiTab-root': { fontWeight: 600, textTransform: 'none', fontSize: '1rem', minHeight: 64 }
          }}
        >
          <Tab icon={<DashboardIcon />} label="Overview" iconPosition="start" />
          <Tab icon={<PeopleIcon />} label="User Management" iconPosition="start" />
          <Tab icon={<ChildCareIcon />} label="Children Management" iconPosition="start" />
          <Tab icon={<SecurityIcon />} label="Co-Parent Tools" iconPosition="start" />
          <Tab icon={<EmailIcon />} label="Invitations & Email" iconPosition="start" />
          <Tab icon={<SettingsIcon />} label="System Settings" iconPosition="start" />
        </Tabs>

        <TabPanel value={currentTab} index={0}>
          <Typography variant="h5" gutterBottom>System Overview</Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            Welcome to the Kivity Administration Portal. Use the tabs above to manage users, children, and system settings.
          </Typography>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadSystemStats} disabled={loading}>
            Refresh Statistics
          </Button>
        </TabPanel>

        <TabPanel value={currentTab} index={1}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5">User Management</Typography>
            <Button variant="contained" startIcon={<RefreshIcon />} onClick={loadUsers} disabled={loading}>Refresh Users</Button>
          </Box>
          <TextField
            fullWidth variant="outlined" placeholder="Search users by email or name..."
            value={userSearchTerm} onChange={(e) => setUserSearchTerm(e.target.value)}
            InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} /> }}
            sx={{ mb: 3 }}
          />
          <Grid container spacing={2}>
            {filteredUsers.map((u) => (
              <Grid item xs={12} md={6} lg={4} key={u.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar sx={{ mr: 2, bgcolor: u.isAdmin ? 'error.main' : 'primary.main' }}>
                        {u.email.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="subtitle1" noWrap>{u.displayName || 'No name'}</Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>{u.email}</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                      {u.isPremium && <Chip label="Premium" color="primary" size="small" />}
                      {u.isAdmin && <Chip label="Admin" color="error" size="small" />}
                      <Chip label={`${u.childrenCount} children`} variant="outlined" size="small" />
                    </Box>
                    <Typography variant="caption" color="text.secondary">Last login: {u.lastLogin}</Typography>
                  </CardContent>
                  <CardActions>
                    <Button size="small" startIcon={<EditIcon />} onClick={() => handleViewUserDetails(u)}>View Details</Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={2}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5">Children Management</Typography>
            <Button variant="contained" startIcon={<RefreshIcon />} onClick={loadChildren} disabled={loading}>Refresh</Button>
          </Box>
          {orphanedChildren.length > 0 && (
            <Alert severity="warning" sx={{ mb: 3 }}>Found {orphanedChildren.length} orphaned children.</Alert>
          )}
          <TextField
            fullWidth variant="outlined" placeholder="Search by ID..."
            value={childSearchTerm} onChange={(e) => setChildSearchTerm(e.target.value)}
            InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} /> }}
            sx={{ mb: 3 }}
          />
          <Grid container spacing={2}>
            {filteredChildren.map((c) => (
              <Grid item xs={12} md={6} lg={4} key={c.id}>
                <Card sx={{ borderLeft: `4px solid ${c.colorCode}`, backgroundColor: c.isOrphaned ? 'error.light' : 'background.paper' }}>
                  <CardContent>
                    <Typography variant="h6" noWrap>{c.name}</Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>Parent: {c.parentEmail}</Typography>
                    <Box sx={{ display: 'flex', gap: 1, mb: 2, mt: 1 }}>
                      {c.isOrphaned && <Chip label="Orphaned" color="error" size="small" />}
                    </Box>
                  </CardContent>
                  <CardActions>
                    <Button size="small" startIcon={<EditIcon />} onClick={() => handleViewChildDetails(c)}>Details</Button>
                    {c.isOrphaned && (
                      <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => handleDeleteOrphanedChild(c)}>Delete</Button>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={3}>
          <Typography variant="h5" gutterBottom>Co-Parent Relationship Tools</Typography>
          <Alert severity="info" sx={{ mt: 2 }}>
            These tools have been deprecated and removed. Co-parent tools are now fully integrated with Supabase edge and frontend direct access.
          </Alert>
        </TabPanel>

        <TabPanel value={currentTab} index={4}>
          <Typography variant="h5" gutterBottom>Invitations & Email</Typography>
          <Alert severity="info" sx={{ mt: 2 }}>
            These tools have been deprecated and removed. Email admin tools are now fully managed directly via Supabase Auth and database tables.
          </Alert>
        </TabPanel>

        <TabPanel value={currentTab} index={5}>
          <Typography variant="h5" gutterBottom>System Settings</Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6">Premium Management</Typography>
                  <Button variant="contained" color="primary" fullWidth onClick={() => setPremiumDialogOpen(true)}>Manage Premium Users</Button>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6">Orphaned Activities</Typography>
                  <Button variant="contained" color="warning" fullWidth onClick={loadOrphanedActivities} disabled={systemStats.orphanedActivities === 0}>
                    View & Clean Up ({systemStats.orphanedActivities})
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>
      </Paper>

      {/* Dialogs */}
      <Dialog open={userDialogOpen} onClose={() => setUserDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>User Details</DialogTitle>
        <DialogContent>
          {selectedUser && (
            <Box sx={{ pt: 2 }}>
              <Typography variant="h6">{selectedUser.displayName}</Typography>
              <Typography variant="body1">{selectedUser.email}</Typography>
              <Typography variant="body2">ID: {selectedUser.id}</Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                {selectedUser.isPremium && <Chip label="Premium" color="primary" size="small" />}
                {selectedUser.isAdmin && <Chip label="Admin" color="error" size="small" />}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUserDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={childDialogOpen} onClose={() => setChildDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Child Profile Details</DialogTitle>
        <DialogContent>
          {selectedChild && (
            <Box sx={{ pt: 2 }}>
              <Typography variant="h6">{selectedChild.name}</Typography>
              <Typography variant="body1">Parent ID: {selectedChild.parentId}</Typography>
              <Typography variant="body2">ID: {selectedChild.id}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setChildDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this orphaned child profile?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button onClick={confirmDeleteChild} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={premiumDialogOpen} onClose={() => setPremiumDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Premium User Management</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField fullWidth placeholder="Search by email..." value={premiumUserSearch} onChange={(e) => setPremiumUserSearch(e.target.value)} sx={{ mb: 2 }} />
            <List>
              {users.filter(u => u.email.toLowerCase().includes(premiumUserSearch.toLowerCase())).map(u => (
                <ListItem key={u.id}>
                  <ListItemText primary={u.displayName} secondary={u.email} />
                  <Button variant={u.isPremium ? 'outlined' : 'contained'} color={u.isPremium ? 'error' : 'primary'} size="small" onClick={() => handleTogglePremium(u.id, u.isPremium)}>
                    {u.isPremium ? 'Remove Premium' : 'Grant Premium'}
                  </Button>
                </ListItem>
              ))}
            </List>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPremiumDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={orphanedActivitiesDialogOpen} onClose={() => setOrphanedActivitiesDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Orphaned Activities ({orphanedActivities.length})</DialogTitle>
        <DialogContent>
          <List>
            {orphanedActivities.map(activity => (
              <ListItem key={activity.id}>
                <ListItemText primary={activity.title} secondary={`Date: ${activity.date || 'N/A'}`} />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOrphanedActivitiesDialogOpen(false)}>Cancel</Button>
          {orphanedActivities.length > 0 && (
            <Button onClick={() => handleDeleteOrphanedActivities(orphanedActivities.map(a => a.id))} color="error" variant="contained">
              Delete All
            </Button>
          )}
        </DialogActions>
      </Dialog>

    </Container>
  );
};

export default AdminPortal;