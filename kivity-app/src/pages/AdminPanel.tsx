import React, { useState, useEffect } from 'react';
import { 
  Container, Typography, Tabs, Tab, Box, Paper, 
  Divider, Button, List, ListItem, ListItemText, Alert 
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { getUserProfile } from '../services/userService';
import DirectCoParentService from '../components/CoParent/DirectCoParentService';
import { functions, db } from '../config/firebase';
import { httpsCallable } from 'firebase/functions';
import { doc, updateDoc } from 'firebase/firestore';
import { UserProfile } from '../types/user';

// Types for Cloud Function responses
interface ListUsersResponse {
  users: UserProfile[];
  lastDoc: string | null;
  hasMore: boolean;
}

// Create placeholder components for admin features
// These would be implemented in separate files in a real application
const UserManagement = () => <Typography>User Management Component Placeholder</Typography>;
const SystemSettings = () => <Typography>System Settings Component Placeholder</Typography>;

export default function AdminPanel() {
  const { user, isAdmin: userIsAdmin } = useAuth();
  const [tab, setTab] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSiteAdmin, setIsSiteAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    // Check admin status from user profile
    const checkAdminRoles = async () => {
      if (user) {
        try {
          setLoading(true);
          // Use the isAdmin from AuthContext as the initial value
          setIsAdmin(userIsAdmin);
          
          // Check for site admin privileges specifically
          const userProfile = await getUserProfile(user.uid);
          setIsSiteAdmin(userProfile?.isSiteAdmin === true);
          
          // For debugging
          console.log('AdminPanel: User is admin:', userIsAdmin);
          console.log('AdminPanel: User is site admin:', userProfile?.isSiteAdmin);
        } catch (error) {
          console.error('Error checking admin status:', error);
          setError('Failed to check admin status');
        } finally {
          setLoading(false);
        }
      }
    };
    
    checkAdminRoles();
  }, [user, userIsAdmin]);
  
  // Function to handle making the current user an admin (for initial setup)
  const makeUserAdmin = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Update the user document directly
      await updateDoc(doc(db, 'users', user.uid), { 
        isAdmin: true 
      });
      
      console.log('Admin privileges granted, refreshing page...');
      setIsAdmin(true);
      
      // Reload the page to ensure AuthContext picks up the change
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error: any) {
      console.error('Error making user admin:', error);
      setError(`Failed to update admin status: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  
  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    console.log('Changing tab to:', newValue);
    setTab(newValue);
  };
  
  if (loading) {
    return (
      <Container maxWidth="lg">
        <Typography variant="h4" sx={{ my: 4 }}>Admin Panel</Typography>
        <Typography>Loading...</Typography>
      </Container>
    );
  }
  
  // If not an admin, show an access denied message
  if (!isAdmin && !isSiteAdmin) {
    return (
      <Container maxWidth="lg">
        <Typography variant="h4" sx={{ my: 4 }}>Admin Panel</Typography>
        <Alert severity="error" sx={{ my: 2 }}>
          You do not have permission to access the admin panel.
        </Alert>
        
        {error && (
          <Alert severity="error" sx={{ my: 2 }}>
            {error}
          </Alert>
        )}
        
        <Box my={2}>
          <Typography variant="h6" sx={{ mb: 2 }}>Request Admin Access</Typography>
          <Typography paragraph>
            If you need admin access, please contact the site administrator.
          </Typography>
          
          {/* This button is for initial setup only - remove in production */}
          <Button 
            variant="contained" 
            color="primary"
            onClick={makeUserAdmin}
            disabled={loading}
            sx={{ mr: 2 }}
          >
            Make Me Admin (Initial Setup Only)
          </Button>
          
          {/* Debug button */}
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => window.location.reload()}
            disabled={loading}
          >
            Refresh Page
          </Button>
        </Box>
      </Container>
    );
  }
  
  return (
    <Container maxWidth="lg">
      <Typography variant="h4" sx={{ my: 4 }}>Admin Panel</Typography>
      
      {error && (
        <Alert severity="error" sx={{ my: 2 }}>
          {error}
        </Alert>
      )}
      
      <Paper sx={{ mb: 4 }}>
        <Tabs 
          value={tab} 
          onChange={handleTabChange}
          aria-label="admin panel tabs"
        >
          <Tab label="User Tools" id="tab-0" aria-controls="tabpanel-0" />
          {isAdmin && <Tab label="System Admin" id="tab-1" aria-controls="tabpanel-1" />}
          {isSiteAdmin && <Tab label="Site Admin" id="tab-2" aria-controls="tabpanel-2" />}
        </Tabs>
        
        <Box p={3} role="tabpanel" id="tabpanel-0" aria-labelledby="tab-0" hidden={tab !== 0}>
          {tab === 0 && (
            <>
              <Typography variant="h6">User Administration Tools</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                These tools are available to all users with admin access and help with common user management tasks.
              </Typography>
              
              <Divider sx={{ my: 2 }} />
              
              <Typography variant="subtitle1" sx={{ mb: 1 }}>Co-Parent Management</Typography>
              <DirectCoParentService />
            </>
          )}
        </Box>
          
        <Box p={3} role="tabpanel" id="tabpanel-1" aria-labelledby="tab-1" hidden={tab !== 1}>
          {tab === 1 && isAdmin && (
            <>
              <Typography variant="h6">System Administration</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                These tools allow system administrators to manage users and application settings.
              </Typography>
              
              <Divider sx={{ my: 2 }} />
              
              <Box>
                <Typography variant="subtitle1" sx={{ mb: 1 }}>User Management</Typography>
                <UserManagerComponent />
              </Box>
            </>
          )}
        </Box>
          
        <Box p={3} role="tabpanel" id="tabpanel-2" aria-labelledby="tab-2" hidden={tab !== 2}>
          {tab === 2 && isSiteAdmin && (
            <>
              <Typography variant="h6">Site Administration</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                These tools are only available to site administrators and provide access to global site settings.
              </Typography>
              
              <Divider sx={{ my: 2 }} />
              
              <Box>
                <Typography variant="subtitle1" sx={{ mb: 1 }}>System Settings</Typography>
                <SystemSettingsComponent />
              </Box>
              
              <Box mt={4}>
                <Typography variant="subtitle1" sx={{ mb: 1 }}>Admin User Management</Typography>
                <AdminUserManagerComponent />
              </Box>
            </>
          )}
        </Box>
      </Paper>
    </Container>
  );
}

// Placeholder components for admin features
// These would be implemented in separate files in a real application

const UserManagerComponent = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const listAllUsers = httpsCallable<{limit: number}, ListUsersResponse>(functions, 'listAllUsers');
      const result = await listAllUsers({ limit: 20 });
      // Now TypeScript knows result.data is a ListUsersResponse
      setUsers(result.data.users);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchUsers();
  }, []);
  
  return (
    <Box>
      <Typography variant="h6">User List</Typography>
      
      {error && <Alert severity="error">{error}</Alert>}
      
      {loading ? (
        <Typography>Loading users...</Typography>
      ) : (
        <List>
          {users.map((user: any) => (
            <ListItem key={user.id} divider>
              <ListItemText 
                primary={`${user.firstName} ${user.lastName}`} 
                secondary={user.email} 
              />
              <Box>
                <Button size="small" variant="outlined">
                  View
                </Button>
              </Box>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

const SystemSettingsComponent = () => {
  return (
    <Box>
      <Typography paragraph>
        System settings allow configuration of global application behavior.
      </Typography>
      
      <Alert severity="info" sx={{ my: 2 }}>
        This feature is under development.
      </Alert>
    </Box>
  );
};

const AdminUserManagerComponent = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const listAllUsers = httpsCallable<{limit: number}, ListUsersResponse>(functions, 'listAllUsers');
      const result = await listAllUsers({ limit: 10 });
      // Now TypeScript knows result.data is a ListUsersResponse
      setUsers(result.data.users);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchUsers();
  }, []);
  
  const updateUserAdmin = async (userId: string, isAdmin: boolean) => {
    try {
      const updateUserAdminStatus = httpsCallable(functions, 'updateUserAdminStatus');
      await updateUserAdminStatus({ userId, isAdmin });
      await fetchUsers(); // Refresh the list
    } catch (err: any) {
      console.error('Error updating user admin status:', err);
      alert(`Error: ${err.message}`);
    }
  };
  
  return (
    <Box>
      <Typography variant="h6">Admin User Management</Typography>
      
      {error && <Alert severity="error">{error}</Alert>}
      
      {loading ? (
        <Typography>Loading users...</Typography>
      ) : (
        <List>
          {users.map((user: any) => (
            <ListItem key={user.id} divider>
              <ListItemText 
                primary={`${user.firstName} ${user.lastName}`} 
                secondary={`${user.email} (${user.isAdmin ? 'Admin' : 'Regular User'})`} 
              />
              <Box>
                <Button 
                  size="small" 
                  variant="outlined" 
                  color={user.isAdmin ? "error" : "primary"}
                  onClick={() => updateUserAdmin(user.id, !user.isAdmin)}
                >
                  {user.isAdmin ? 'Remove Admin' : 'Make Admin'}
                </Button>
              </Box>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
}; 