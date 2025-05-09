import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Divider,
  Grid,
  SelectChangeEvent
} from '@mui/material';
import { adminManageCoParent } from '../../services/coParentService';
import { useAuth } from '../../contexts/AuthContext';
import { getUserProfile } from '../../services/userService';
import { getChildProfiles } from '../../services/childProfileService';
import { Child } from '../../types/child';
import { 
  collection, 
  query, 
  where, 
  getDocs,
  db
} from '../../config/firebase';

export default function AdminCoParentFix() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    action: 'add',
    coParentEmail: '',
    childId: ''
  });
  const [userId, setUserId] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [fetchingUser, setFetchingUser] = useState(false);
  const [children, setChildren] = useState<Child[]>([]);
  const [fetchingChildren, setFetchingChildren] = useState(false);

  // Check if the current user is an admin
  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) return;
      
      try {
        const profile = await getUserProfile(user.uid);
        if (profile && (profile.isAdmin || profile.isSiteAdmin)) {
          setIsAdmin(true);
        }
      } catch (error) {
        console.error('Error checking admin status:', error);
      }
    };
    
    checkAdmin();
  }, [user]);

  // Find a user by email
  const findUserByEmail = async () => {
    if (!userEmail) {
      setError('Please enter an email address');
      return;
    }
    
    setFetchingUser(true);
    try {
      const usersCollection = collection(db, 'users');
      const userQuery = query(usersCollection, where('email', '==', userEmail));
      const querySnapshot = await getDocs(userQuery);
      
      if (querySnapshot.empty) {
        setError(`No user found with email: ${userEmail}`);
        setUserId('');
        return;
      }
      
      // Get the first matching user
      const doc = querySnapshot.docs[0];
      setUserId(doc.id);
      setSuccess(`Found user: ${doc.data().firstName || ''} ${doc.data().lastName || ''}`);
      
      // Load this user's children
      loadUserChildren(doc.id);
      
    } catch (error: any) {
      console.error('Error finding user:', error);
      setError(`Error finding user: ${error.message}`);
      setUserId('');
    } finally {
      setFetchingUser(false);
    }
  };
  
  // Load children for a user
  const loadUserChildren = async (uid: string) => {
    setFetchingChildren(true);
    try {
      const childrenData = await getChildProfiles(uid);
      setChildren(childrenData);
    } catch (error: any) {
      console.error('Error loading children:', error);
      setError(`Error loading children: ${error.message}`);
    } finally {
      setFetchingChildren(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSelectChange = (e: SelectChangeEvent) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    if (!userId || !formData.coParentEmail || (formData.action === 'add' && !formData.childId)) {
      setError('All fields are required');
      setLoading(false);
      return;
    }

    try {
      const result = await adminManageCoParent(
        formData.action as 'add' | 'remove',
        userId,
        formData.coParentEmail,
        formData.action === 'add' ? formData.childId : undefined
      );

      if (result.success) {
        setSuccess(result.message);
        if (formData.action === 'add') {
          setFormData({
            ...formData,
            childId: '',
            coParentEmail: ''
          });
        }
      } else {
        setError(result.message);
      }
    } catch (error: any) {
      console.error('Error managing co-parent relationship:', error);
      setError(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <Paper sx={{ p: 3, mt: 2 }}>
        <Typography variant="h6" color="error">
          Admin Access Required
        </Typography>
        <Typography>
          You need admin privileges to access this feature.
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Co-Parent Relationship Repair Tool
      </Typography>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        This tool helps fix co-parent relationships when normal methods aren't working.
      </Alert>
      
      {/* User search section */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          Step 1: Find User by Email
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <TextField
            label="User Email"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            fullWidth
            variant="outlined"
            size="small"
            placeholder="Enter the email of the parent whose children you want to share"
          />
          <Button 
            variant="contained" 
            onClick={findUserByEmail} 
            disabled={fetchingUser || !userEmail}
          >
            {fetchingUser ? <CircularProgress size={24} /> : 'Find User'}
          </Button>
        </Box>
        
        {userId && (
          <Alert severity="success" sx={{ mb: 2 }}>
            User found! ID: {userId.slice(0, 6)}...{userId.slice(-4)}
          </Alert>
        )}
      </Box>
      
      <Divider sx={{ my: 3 }} />
      
      {/* Main form */}
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Typography variant="subtitle1" gutterBottom>
          Step 2: Manage Co-Parent Relationship
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth required>
              <InputLabel>Action</InputLabel>
              <Select
                name="action"
                value={formData.action}
                onChange={handleSelectChange}
                label="Action"
              >
                <MenuItem value="add">Add Co-Parent</MenuItem>
                <MenuItem value="remove">Remove Co-Parent</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              name="coParentEmail"
              label="Co-Parent Email"
              value={formData.coParentEmail}
              onChange={handleChange}
              fullWidth
              required
              placeholder="Email address of co-parent to add/remove"
            />
          </Grid>
          
          {formData.action === 'add' && (
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Child to Share</InputLabel>
                <Select
                  name="childId"
                  value={formData.childId}
                  onChange={handleSelectChange}
                  label="Child to Share"
                  disabled={!userId || fetchingChildren || children.length === 0}
                >
                  {children.map((child) => (
                    <MenuItem key={child.id} value={child.id}>
                      {child.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              {userId && children.length === 0 && !fetchingChildren && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  This user has no children to share
                </Alert>
              )}
            </Grid>
          )}
          
          <Grid item xs={12}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading || !userId || !formData.coParentEmail || (formData.action === 'add' && !formData.childId)}
              sx={{ mt: 2 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Update Relationship'}
            </Button>
          </Grid>
        </Grid>
        
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        
        {success && (
          <Alert severity="success" sx={{ mt: 2 }}>
            {success}
          </Alert>
        )}
      </Box>
    </Paper>
  );
} 