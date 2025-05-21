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
  Chip,
  CircularProgress,
  DialogContentText
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Share as ShareIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { addChild, updateChild, deleteChild, getAllAccessibleChildProfiles } from '../services/childProfileService';
import { Child } from '../types/child';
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
  
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [currentChild, setCurrentChild] = useState<Child>({...initialChildState});
  const [deleteId, setDeleteId] = useState('');
  const [interestsInput, setInterestsInput] = useState('');
  
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: '',
    severity: 'success'
  });
  
  const fetchChildren = async () => {
    if (!user) {
      console.log('fetchChildren: No user available');
      return;
    }
    
    setLoading(true);
    try {
      console.log('Fetching all accessible children for user ID:', user.uid);
      const childProfiles = await getAllAccessibleChildProfiles(user.uid);
      console.log('Service returned', childProfiles.length, 'accessible children profiles');
      setChildren(childProfiles);
      
      if (childProfiles.length === 0) {
        console.log('No children found for user', user.uid);
        setSnackbar({
          open: true,
          message: 'No children found. Please add a child using the + button.',
          severity: 'info'
        });
      }
    } catch (error) {
      console.error('Error fetching children:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack
        });
      }
      console.log('Current auth state:', { 
        uid: user?.uid,
        isAnonymous: user?.isAnonymous,
        emailVerified: user?.emailVerified
      });
      setSnackbar({
        open: true,
        message: 'Error loading children profiles: ' + (error instanceof Error ? error.message : 'Missing or insufficient permissions'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (user) {
      console.log('Children component: User detected, fetching all accessible children with user ID:', user.uid);
      fetchChildren();
    } else {
      console.log('Children component: No user detected, skipping fetchChildren');
    }
  }, [user]);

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
    if (!user) {
      setSnackbar({
        open: true,
        message: 'Please log in to add a child profile',
        severity: 'error'
      });
      return;
    }
    
    try {
      setLoading(true);
      const interests = interestsInput
        .split(',')
        .map(item => item.trim())
        .filter(item => item !== '');
      
      const childData: Omit<Child, 'id'> = {
        name: currentChild.name,
        age: currentChild.age || 0,
        gender: currentChild.gender || 'other',
        school: currentChild.school || '',
        grade: currentChild.grade || '',
        interests: interests.length > 0 ? interests : [],
        notes: currentChild.notes || '',
        colorCode: currentChild.colorCode || '#3f51b5',
        color: currentChild.colorCode || '#3f51b5',
        parentId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      const newChild = await addChild(childData, user.uid);
      setChildren(prev => [...prev, newChild]);
      handleDialogClose();
      setSnackbar({
        open: true,
        message: 'Child profile created successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error adding child:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack
        });
      }
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isPermissionError = errorMessage.includes('permission') || 
                                errorMessage.includes('unauthorized') || 
                                errorMessage.includes('permission_denied');
      setSnackbar({
        open: true,
        message: 'Failed to create child profile: ' + (isPermissionError 
          ? 'Missing or insufficient permissions. Please check you are properly logged in.' 
          : errorMessage),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateChild = async () => {
    if (!user || !currentChild.id) return;
    
    try {
      const interestsArray = interestsInput
        .split(',')
        .map(item => item.trim())
        .filter(item => item !== '');

      // Construct updateData with only the editable fields
      // from currentChild (which holds the form state)
      const updateData: Partial<Child> = {
        name: currentChild.name,
        age: currentChild.age, // Ensure age is a number if type expects it
        gender: currentChild.gender,
        school: currentChild.school,
        grade: currentChild.grade,
        interests: interestsArray.length > 0 ? interestsArray : [], // Firestore expects an array, even if empty for interests
        notes: currentChild.notes,
        colorCode: currentChild.colorCode,
        // `updatedAt` will be set by the service function `updateChildProfile`
      };
      
      // Remove undefined fields to avoid issues with Firestore
      Object.keys(updateData).forEach(key => 
        updateData[key as keyof Partial<Child>] === undefined && delete updateData[key as keyof Partial<Child>]
      );

      await updateChild(currentChild.id, updateData);
      fetchChildren(); 
      handleDialogClose();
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
    if (!deleteId || !user) return;
    
    try {
      await deleteChild(deleteId, user.uid);
      setChildren(prev => prev.filter(child => child.id !== deleteId));
      setDeleteDialogOpen(false);
      setSnackbar({
        open: true,
        message: 'Child profile deleted successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('[DELETE UI] Error deleting child:', error);
      if (error instanceof Error) {
        console.error('[DELETE UI] Error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack
        });
      }
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Failed to delete child profile',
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

  if (loading && children.length === 0) { // Show loading only if initially loading and no children yet
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const emptyStateContent = (
    <Box sx={{ textAlign: 'center', py: 4 }}>
      <Typography variant="body1" color="text.secondary">
        No children profiles added yet.
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Add a child profile to get started.
      </Typography>
      <Button
        variant="contained"
        color="primary"
        startIcon={<AddIcon />}
        onClick={handleAddDialogOpen}
        sx={{ mt: 2 }}
      >
        Add Your First Child
      </Button>
    </Box>
  );

  const childrenListContent = (
    <>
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
                  <Box>
                    <Typography variant="h5" component="h2">
                      {child.name}
                    </Typography>
                    {user && child.parentId !== user.uid && (
                      <Chip 
                        icon={<ShareIcon fontSize="small"/>}
                        label="Shared"
                        size="small"
                        color="info"
                        variant="outlined"
                        sx={{ mt: 0.5, ml: 0, fontSize: '0.75rem' }}
                      />
                    )}
                  </Box>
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
      {/* Co-Parent Management Link - this can stay or be moved based on final design */}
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
    </>
  );

  return (
    <Box sx={{ width: '100%', mb: 4 }}>
      {loading && children.length === 0 ? (
         <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
            <CircularProgress />
         </Box>
      ) : children.length === 0 ? emptyStateContent : childrenListContent}

      <Dialog 
        open={addDialogOpen} 
        onClose={handleDialogClose}
        maxWidth="sm" 
        fullWidth
      >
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

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Delete Child Profile</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this child profile? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteChild} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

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
    </Box>
  );
};

export default Children;