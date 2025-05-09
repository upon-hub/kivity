import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Typography,
  Grid,
  Card,
  CardContent,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Snackbar,
  Alert,
  AlertColor,
  Tooltip,
  Chip
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { addChild, updateChild, deleteChild } from '../services/childProfileService';
import { Child } from '../types/child';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useTheme, useMediaQuery } from '@mui/material';

type SnackbarState = {
  open: boolean;
  message: string;
  severity: AlertColor;
};

const colors = [
  { name: 'Red', value: '#f44336' },
  { name: 'Pink', value: '#e91e63' },
  { name: 'Purple', value: '#9c27b0' },
  { name: 'Deep Purple', value: '#673ab7' },
  { name: 'Indigo', value: '#3f51b5' },
  { name: 'Blue', value: '#2196f3' },
  { name: 'Light Blue', value: '#03a9f4' },
  { name: 'Cyan', value: '#00bcd4' },
  { name: 'Teal', value: '#009688' },
  { name: 'Green', value: '#4caf50' },
  { name: 'Light Green', value: '#8bc34a' },
  { name: 'Lime', value: '#cddc39' },
  { name: 'Yellow', value: '#ffeb3b' },
  { name: 'Amber', value: '#ffc107' },
  { name: 'Orange', value: '#ff9800' },
  { name: 'Deep Orange', value: '#ff5722' },
  { name: 'Brown', value: '#795548' },
  { name: 'Grey', value: '#9e9e9e' },
  { name: 'Blue Grey', value: '#607d8b' }
];

const initialChildState: Child = {
  name: '',
  age: 0,
  gender: 'other',
  colorCode: '#3f51b5',
  color: '#3f51b5',
  parentId: '',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

const Children: React.FC = () => {
  const theme = useTheme();
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const { user, userProfile } = useAuth();
  const [showDebug, setShowDebug] = useState(false);
  
  const toggleDebug = () => setShowDebug(!showDebug);
  
  // Component state
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [directDbChildren, setDirectDbChildren] = useState<any[]>([]);
  
  // Child form state
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [currentChild, setCurrentChild] = useState<Child>({...initialChildState});
  const [deleteId, setDeleteId] = useState('');
  const [interestsInput, setInterestsInput] = useState('');
  
  // Notification state
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: '',
    severity: 'success'
  });
  
  const checkDatabaseDirectly = async () => {
    if (!user) return;
    
    try {
      // Perform a direct Firestore query to get all children for this user
      const childrenRef = collection(db, 'children');
      const q = query(childrenRef, where('parentId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      const dbChildren: any[] = [];
      querySnapshot.forEach((doc) => {
        dbChildren.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setDirectDbChildren(dbChildren);
      console.log('Direct DB check found:', dbChildren.length, 'children');
    } catch (error) {
      console.error('Error in direct DB check:', error);
    }
  };
  
  const fetchChildren = async () => {
    if (!user) return;
    
    try {
      // Perform a direct Firestore query to get all children for this user
      const childrenRef = collection(db, 'children');
      const q = query(childrenRef, where('parentId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      const dbChildren: Child[] = [];
      querySnapshot.forEach((doc) => {
        dbChildren.push({
          id: doc.id,
          ...doc.data() as Omit<Child, 'id'>
        });
      });
      
      setChildren(dbChildren);
      console.log('Fetched children:', dbChildren.length);
    } catch (error) {
      console.error('Error fetching children:', error);
      setSnackbar({
        open: true,
        message: 'Error loading children profiles',
        severity: 'error'
      });
    }
  };
  
  useEffect(() => {
    if (user) {
      fetchChildren();
    }
  }, []);

  const handleAddDialogOpen = () => {
    setCurrentChild({...initialChildState});
    setInterestsInput('');
    setAddDialogOpen(true);
  };

  const handleEditDialogOpen = (child: Child) => {
    setCurrentChild({...child});
    setInterestsInput(child.interests?.join(', ') || '');
    setEditDialogOpen(true);
  };

  const handleDialogClose = () => {
    setAddDialogOpen(false);
    setEditDialogOpen(false);
    setCurrentChild({...initialChildState});
    setInterestsInput('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name === 'interests') {
      setInterestsInput(value);
    } else {
      setCurrentChild(prev => ({
        ...prev,
        [name]: name === 'age' ? Number(value) || 0 : value
      }));
    }
  };

  const handleSelectChange = (e: any) => {
    const { name, value } = e.target;
    
    setCurrentChild(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddChild = async () => {
    if (!user) return;
    
    try {
      const interests = interestsInput
        .split(',')
        .map(item => item.trim())
        .filter(item => item !== '');
      
      // Create child object with interests
      const childData: Omit<Child, 'id'> = {
        ...currentChild,
        interests: interests.length > 0 ? interests : undefined,
        parentId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      // Send to Firebase
      await addChild(childData, user.uid);
      
      // Update local state
      fetchChildren();
      
      // Close dialog
      handleDialogClose();
      
      // Show success notification
      setSnackbar({
        open: true,
        message: 'Child profile created successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error adding child:', error);
      setSnackbar({
        open: true,
        message: 'Failed to create child profile',
        severity: 'error'
      });
    }
  };

  const handleUpdateChild = async () => {
    if (!user || !currentChild.id) return;
    
    try {
      const interests = interestsInput
        .split(',')
        .map(item => item.trim())
        .filter(item => item !== '');
      
      // Create update object
      const updateData: Partial<Child> = {
        ...currentChild,
        interests: interests.length > 0 ? interests : undefined,
        updatedAt: new Date().toISOString()
      };
      
      // Send to Firebase
      await updateChild(currentChild.id, updateData);
      
      // Update local state
      fetchChildren();
      
      // Close dialog
      handleDialogClose();
      
      // Show success notification
      setSnackbar({
        open: true,
        message: 'Child profile updated successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating child:', error);
      setSnackbar({
        open: true,
        message: 'Failed to update child profile',
        severity: 'error'
      });
    }
  };

  const openDeleteDialog = (id: string) => {
    setDeleteId(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteChild = async () => {
    if (!deleteId) return;
    
    try {
      // Delete from Firebase
      await deleteChild(deleteId);
      
      // Update local state
      setChildren(prev => prev.filter(child => child.id !== deleteId));
      
      // Close dialog
      setDeleteDialogOpen(false);
      
      // Show success notification
      setSnackbar({
        open: true,
        message: 'Child profile deleted successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error deleting child:', error);
      setSnackbar({
        open: true,
        message: 'Failed to delete child profile',
        severity: 'error'
      });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({
      ...prev,
      open: false
    }));
  };

  return (
    <Box sx={{ width: '100%', mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Children
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={handleAddDialogOpen}
        >
          Add Child
        </Button>
      </Box>

      {children.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="body1" paragraph>
            You haven't added any children yet.
          </Typography>
          <Button
            variant="outlined"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleAddDialogOpen}
          >
            Add Your First Child
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {children.map((child) => (
            <Grid item xs={12} sm={6} md={4} key={child.id}>
              <Card 
                sx={{ 
                  height: '100%',
                  borderTop: '4px solid',
                  borderColor: child.colorCode || '#3f51b5'
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography variant="h5" component="h2">
                      {child.name}
                    </Typography>
                    <Box>
                      <Tooltip title="Edit">
                        <IconButton 
                          size="small" 
                          onClick={() => handleEditDialogOpen(child)}
                          aria-label="edit"
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton 
                          size="small"
                          onClick={() => openDeleteDialog(child.id!)}
                          aria-label="delete"
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                  
                  <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
                    Age: {child.age}
                  </Typography>
                  
                  <Typography variant="body1" color="text.secondary">
                    Gender: {child.gender}
                  </Typography>
                  
                  {child.school && (
                    <Typography variant="body1" color="text.secondary">
                      School: {child.school}
                    </Typography>
                  )}
                  
                  {child.grade && (
                    <Typography variant="body1" color="text.secondary">
                      Grade: {child.grade}
                    </Typography>
                  )}
                  
                  {child.interests && child.interests.length > 0 && (
                    <>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontWeight: 'bold' }}>
                        Interests:
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                        {child.interests.map((interest, index) => (
                          <Chip 
                            key={index} 
                            label={interest} 
                            size="small" 
                            sx={{ bgcolor: `${child.colorCode}20` }}
                          />
                        ))}
                      </Box>
                    </>
                  )}
                  
                  {child.notes && (
                    <>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontWeight: 'bold' }}>
                        Notes:
                      </Typography>
                      <Typography variant="body2" paragraph>
                        {child.notes}
                      </Typography>
                    </>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add Child Dialog */}
      <Dialog open={addDialogOpen} onClose={handleDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>Add Child</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                label="Name"
                name="name"
                value={currentChild.name}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Age"
                name="age"
                type="number"
                value={currentChild.age}
                onChange={handleInputChange}
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel id="gender-label">Gender</InputLabel>
                <Select
                  labelId="gender-label"
                  name="gender"
                  value={currentChild.gender}
                  onChange={handleSelectChange}
                  label="Gender"
                >
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="School"
                name="school"
                value={currentChild.school || ''}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Grade"
                name="grade"
                value={currentChild.grade || ''}
                onChange={handleInputChange}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Interests (comma separated)"
                name="interests"
                value={interestsInput}
                onChange={handleInputChange}
                placeholder="Swimming, Art, Reading, etc."
                helperText="Enter interests separated by commas"
              />
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel id="color-label">Color Code</InputLabel>
                <Select
                  labelId="color-label"
                  name="colorCode"
                  value={currentChild.colorCode}
                  onChange={handleSelectChange}
                  label="Color Code"
                >
                  {colors.map((color) => (
                    <MenuItem key={color.name} value={color.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ 
                          width: 20, 
                          height: 20, 
                          borderRadius: '50%', 
                          bgcolor: color.value,
                          mr: 1 
                        }} />
                        {color.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                name="notes"
                value={currentChild.notes || ''}
                onChange={handleInputChange}
                multiline
                rows={3}
                placeholder="Any special notes, allergies, etc."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button 
            onClick={handleAddChild} 
            variant="contained"
            disabled={!currentChild.name || (currentChild.age !== undefined && currentChild.age < 0) || !currentChild.gender}
          >
            Add Child
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Child Dialog */}
      <Dialog open={editDialogOpen} onClose={handleDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Child</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                label="Name"
                name="name"
                value={currentChild.name}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Age"
                name="age"
                type="number"
                value={currentChild.age}
                onChange={handleInputChange}
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel id="gender-label-edit">Gender</InputLabel>
                <Select
                  labelId="gender-label-edit"
                  name="gender"
                  value={currentChild.gender}
                  onChange={handleSelectChange}
                  label="Gender"
                >
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="School"
                name="school"
                value={currentChild.school || ''}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Grade"
                name="grade"
                value={currentChild.grade || ''}
                onChange={handleInputChange}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Interests (comma separated)"
                name="interests"
                value={interestsInput}
                onChange={handleInputChange}
                placeholder="Swimming, Art, Reading, etc."
                helperText="Enter interests separated by commas"
              />
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel id="color-label-edit">Color Code</InputLabel>
                <Select
                  labelId="color-label-edit"
                  name="colorCode"
                  value={currentChild.colorCode}
                  onChange={handleSelectChange}
                  label="Color Code"
                >
                  {colors.map((color) => (
                    <MenuItem key={color.name} value={color.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ 
                          width: 20, 
                          height: 20, 
                          borderRadius: '50%', 
                          bgcolor: color.value,
                          mr: 1 
                        }} />
                        {color.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                name="notes"
                value={currentChild.notes || ''}
                onChange={handleInputChange}
                multiline
                rows={3}
                placeholder="Any special notes, allergies, etc."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button 
            onClick={handleUpdateChild} 
            variant="contained"
            disabled={!currentChild.name || (currentChild.age !== undefined && currentChild.age <= 0) || !currentChild.gender}
          >
            Update Child
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Debug section - Add this at the end, just before closing the main Box */}
      <Box sx={{ mt: 4, pt: 2, borderTop: '1px dashed #ccc' }}>
        <Button 
          variant="outlined" 
          color="secondary" 
          size="small" 
          onClick={() => {
            toggleDebug();
            if (!showDebug) {
              checkDatabaseDirectly();
            }
          }}
          sx={{ mb: 2 }}
        >
          {showDebug ? 'Hide Debug Info' : 'Show Debug Info'}
        </Button>
        
        {showDebug && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="h6">Debug Information</Typography>
            
            <Typography variant="subtitle1" sx={{ mt: 2 }}>
              Children in Component State: {children.length}
            </Typography>
            <Box component="pre" sx={{ p: 2, bgcolor: '#f5f5f5', borderRadius: 1, overflow: 'auto', fontSize: '0.75rem' }}>
              {JSON.stringify(children, null, 2)}
            </Box>
            
            <Typography variant="subtitle1" sx={{ mt: 2 }}>
              Children in Database (Direct Check): {directDbChildren.length}
            </Typography>
            <Box component="pre" sx={{ p: 2, bgcolor: '#f5f5f5', borderRadius: 1, overflow: 'auto', fontSize: '0.75rem' }}>
              {JSON.stringify(directDbChildren, null, 2)}
            </Box>
            
            <Typography variant="subtitle1" sx={{ mt: 2 }}>User Info:</Typography>
            <Box component="pre" sx={{ p: 2, bgcolor: '#f5f5f5', borderRadius: 1, overflow: 'auto', fontSize: '0.75rem' }}>
              {JSON.stringify({
                uid: user?.uid,
                email: user?.email,
                displayName: user?.displayName
              }, null, 2)}
            </Box>
            
            <Box sx={{ mt: 2 }}>
              <Button variant="contained" size="small" onClick={checkDatabaseDirectly}>
                Refresh Database Check
              </Button>
              <Button 
                variant="contained" 
                color="primary" 
                size="small" 
                onClick={fetchChildren}
                sx={{ ml: 2 }}
              >
                Refresh Children List
              </Button>
            </Box>
          </Box>
        )}
      </Box>

      {/* Co-Parent Management Link */}
      {userProfile?.isPremium && (
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <Paper sx={{ p: 3, textAlign: 'center', maxWidth: 600 }}>
            <Typography variant="h6" gutterBottom>
              Co-Parent Management
            </Typography>
            <Typography variant="body2" paragraph>
              Manage co-parent relationships and invitations from the dedicated Co-Parent Management page.
            </Typography>
            <Button 
              variant="contained" 
              color="primary"
              component={RouterLink}
              to="/co-parent-management"
            >
              Go to Co-Parent Management
            </Button>
          </Paper>
        </Box>
      )}
    </Box>
  );
};

export default Children;