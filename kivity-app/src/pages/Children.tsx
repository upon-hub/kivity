import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  TextField, 
  Grid, 
  Card, 
  CardContent, 
  CardActions, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  IconButton,
  Divider,
  Avatar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  Alert,
  useTheme,
  useMediaQuery,
  Fab,
  CircularProgress
} from '@mui/material';
import { 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { 
  getChildProfiles, 
  addChild,
  updateChildProfile, 
  deleteChildProfile 
} from '../services/childProfileService';
import { Child } from '../types/child';
import { deepOrange, deepPurple, blue, pink, green } from '@mui/material/colors';
import { collection, query, where, getDocs } from '../config/firebase';
import { db } from '../config/firebase';

// Define colors for child profiles
const colors = [
  { name: 'Blue', value: blue[500] },
  { name: 'Pink', value: pink[500] },
  { name: 'Purple', value: deepPurple[500] },
  { name: 'Orange', value: deepOrange[500] },
  { name: 'Green', value: green[500] }
];

// Empty child template for new entries
const emptyChild: Omit<Child, 'id' | 'parentId' | 'createdAt'> = {
  name: '',
  age: 0,
  gender: 'other',
  school: '',
  grade: '',
  interests: [],
  notes: '',
  colorCode: blue[500],
  color: blue[500],
  updatedAt: new Date().toISOString()
};

const Children: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  
  const [children, setChildren] = useState<Child[]>([]);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [currentChild, setCurrentChild] = useState<any>(emptyChild);
  const [interestsInput, setInterestsInput] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [childToDelete, setChildToDelete] = useState<string | null>(null);

  // Debugging section - add this at the end
  const [showDebug, setShowDebug] = useState(false);
  const toggleDebug = () => setShowDebug(!showDebug);

  // Double-check database directly to verify children
  const [directDbChildren, setDirectDbChildren] = useState<any[]>([]);
  
  const checkDatabaseDirectly = async () => {
    if (!user) return;
    
    try {
      console.log('Checking database directly for children');
      
      // Get direct reference to childProfiles collection
      const childrenRef = collection(db, 'childProfiles');
      const childrenQuery = query(childrenRef, where("parentId", "==", user.uid));
      const childrenSnapshot = await getDocs(childrenQuery);
      
      const childrenData = childrenSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      console.log('Direct DB check - children found:', childrenData.length);
      setDirectDbChildren(childrenData);
    } catch (error) {
      console.error('Error in direct DB check:', error);
    }
  };

  // Fetch children data from Firebase
  useEffect(() => {
    fetchChildren();
  }, [user]);

  // Extract fetchChildren function to be able to call it elsewhere
  const fetchChildren = async () => {
    if (!user) {
      console.log('Children: No user found, skipping data fetch');
      return;
    }
    
    try {
      console.log('Children: Starting to fetch children data');
      setLoading(true);
      
      // Add a small delay to ensure Firestore has time to update
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log('Children: Fetching children for user:', user.uid);
      const childrenData = await getChildProfiles(user.uid);
      console.log('Children: Fetched children data:', childrenData ? 
        childrenData.map(c => ({ id: c.id, name: c.name })) : 'No data');
      
      setChildren(childrenData || []);
    } catch (error) {
      console.error('Children: Error fetching children:', error);
      setSnackbar({ 
        open: true, 
        message: 'Failed to load children profiles. Please try again.', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddDialogOpen = () => {
    console.log('Children: Opening Add Dialog');
    setCurrentChild(emptyChild);
    setInterestsInput('');
    setOpenAddDialog(true);
  };

  const handleEditDialogOpen = (child: Child) => {
    setCurrentChild(child);
    setInterestsInput(child.interests?.join(', ') || '');
    setOpenEditDialog(true);
  };

  const handleDialogClose = () => {
    console.log('Children: Closing Dialog');
    setOpenAddDialog(false);
    setOpenEditDialog(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'age') {
      setCurrentChild({ ...currentChild, [name]: parseInt(value) || 0 });
    } else if (name === 'interests') {
      setInterestsInput(value);
    } else {
      setCurrentChild({ ...currentChild, [name]: value });
    }
  };

  const handleSelectChange = (e: any) => {
    const { name, value } = e.target;
    if (name === 'colorCode') {
      // When colorCode changes, also update color to keep them in sync
      setCurrentChild({ ...currentChild, colorCode: value, color: value });
    } else {
      setCurrentChild({ ...currentChild, [name]: value });
    }
  };

  const handleAddChild = async () => {
    if (!user) {
      console.log('Children: No user found, cannot add child');
      return;
    }

    try {
      console.log('Children: Starting add child process');
      setLoading(true);
      
      // Process the interests input string into an array
      let interests: string[] = [];
      if (interestsInput) {
        interests = interestsInput.split(',').map(interest => interest.trim()).filter(Boolean);
      }
      
      const childData = {
        ...currentChild,
        interests,
        parentId: user.uid
      };
      
      console.log('Children: Adding child with data:', JSON.stringify(childData));

      // Close the dialog immediately before the async operation
      handleDialogClose();
      
      // Show a temporary loading indicator if needed
      const addedChild = await addChild(childData, user.uid);
      console.log('Children: Child added successfully with ID:', addedChild.id);
      
      // Instead of just adding to local state, refresh the entire list
      console.log('Children: Refreshing child list after adding new child');
      await fetchChildren();
      
      setSnackbar({ open: true, message: 'Child added successfully!', severity: 'success' });
    } catch (error) {
      console.error('Children: Error adding child:', error);
      setSnackbar({ 
        open: true, 
        message: `Failed to add child: ${error instanceof Error ? error.message : 'Unknown error'}`, 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateChild = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Process the interests input string into an array
      let interests: string[] = [];
      if (interestsInput) {
        interests = interestsInput.split(',').map(interest => interest.trim()).filter(Boolean);
      }
      
      const updatedData = {
        ...currentChild,
        interests,
        parentId: user.uid
      };

      await updateChildProfile(currentChild.id, updatedData);
      
      // Refresh the entire list instead of updating just one item
      fetchChildren();
      
      setSnackbar({ open: true, message: 'Child updated successfully!', severity: 'success' });
    } catch (error) {
      console.error('Error updating child:', error);
      setSnackbar({ 
        open: true, 
        message: `Failed to update child: ${error instanceof Error ? error.message : 'Unknown error'}`, 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
      handleDialogClose();
    }
  };

  const openDeleteDialog = (id: string) => {
    setChildToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteChild = async () => {
    if (!user || !childToDelete) return;
    
    try {
      setLoading(true);
      await deleteChildProfile(childToDelete);
      
      // Refresh the entire list instead of filtering locally
      fetchChildren();
      
      setSnackbar({ open: true, message: 'Child removed successfully!', severity: 'success' });
    } catch (error) {
      console.error('Error deleting child:', error);
      setSnackbar({ open: true, message: 'Failed to delete child. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setChildToDelete(null);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  return (
    <Box sx={{ p: isMobile ? 2 : 3 }}>
      <Box sx={{ 
        display: 'flex', 
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between', 
        alignItems: isMobile ? 'flex-start' : 'center', 
        mb: 3,
        gap: isMobile ? 2 : 0
      }}>
        <Typography 
          variant="h4" 
          component="h1"
          sx={{ 
            fontSize: { xs: '1.75rem', sm: '2.125rem' },
            fontWeight: 'bold' 
          }}
        >
          Children Management
        </Typography>
        {!isMobile && (
          <Button 
            variant="contained" 
            startIcon={<AddIcon />}
            onClick={handleAddDialogOpen}
            size={isMobile ? "medium" : "large"}
            sx={{ minWidth: '140px' }}
          >
            Add Child
          </Button>
        )}
      </Box>

      {/* Children List */}
      <Grid container spacing={isMobile ? 2 : 3}>
        {children.length === 0 ? (
          <Grid item xs={12}>
            <Paper sx={{ p: 3, textAlign: 'center' }}>
              <Typography 
                variant="body1" 
                color="text.secondary"
                sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
              >
                No children added yet. Click "Add Child" to get started.
              </Typography>
            </Paper>
          </Grid>
        ) : (
          children.map((child) => (
            <Grid item xs={12} sm={6} md={4} key={child.id}>
              <Card sx={{ 
                position: 'relative',
                borderTop: `4px solid ${child.colorCode}`,
                boxShadow: 3,
                height: '100%',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar 
                      sx={{ 
                        bgcolor: child.colorCode,
                        mr: 2,
                        width: { xs: 50, sm: 56 },
                        height: { xs: 50, sm: 56 },
                        fontSize: { xs: '1.5rem', sm: '1.75rem' }
                      }}
                    >
                      {child.name.charAt(0)}
                    </Avatar>
                    <Typography 
                      variant="h6" 
                      component="div"
                      sx={{ 
                        fontSize: { xs: '1.25rem', sm: '1.4rem' },
                        fontWeight: 'medium',
                        wordBreak: 'break-word'
                      }}
                    >
                      {child.name}
                    </Typography>
                  </Box>
                  
                  <Divider sx={{ my: 1.5 }} />
                  
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.9rem', sm: '0.95rem' } }}
                      >
                        Age
                      </Typography>
                      <Typography 
                        variant="body1"
                        sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
                      >
                        {child.age} years
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.9rem', sm: '0.95rem' } }}
                      >
                        Gender
                      </Typography>
                      <Typography 
                        variant="body1" 
                        sx={{ 
                          textTransform: 'capitalize',
                          fontSize: { xs: '1rem', sm: '1.1rem' }
                        }}
                      >
                        {child.gender}
                      </Typography>
                    </Grid>
                    
                    {child.school && (
                      <Grid item xs={12}>
                        <Typography 
                          variant="body2" 
                          color="text.secondary" 
                          sx={{ 
                            mt: 1,
                            fontSize: { xs: '0.9rem', sm: '0.95rem' }
                          }}
                        >
                          School
                        </Typography>
                        <Typography 
                          variant="body1"
                          sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
                        >
                          {child.school} {child.grade && `(${child.grade})`}
                        </Typography>
                      </Grid>
                    )}
                    
                    {child.interests && child.interests.length > 0 && (
                      <Grid item xs={12} sx={{ mt: 1 }}>
                        <Typography 
                          variant="body2" 
                          color="text.secondary"
                          sx={{ fontSize: { xs: '0.9rem', sm: '0.95rem' } }}
                        >
                          Interests
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                          {child.interests.map((interest, index) => (
                            <Typography 
                              key={index} 
                              component="span" 
                              variant="body2"
                              sx={{ 
                                bgcolor: child.colorCode + '33', // Add transparency 
                                color: 'text.primary',
                                px: 1,
                                py: 0.5,
                                borderRadius: 1,
                                fontSize: { xs: '0.9rem', sm: '0.95rem' }
                              }}
                            >
                              {interest}
                            </Typography>
                          ))}
                        </Box>
                      </Grid>
                    )}
                    
                    {child.notes && (
                      <Grid item xs={12} sx={{ mt: 1 }}>
                        <Typography 
                          variant="body2" 
                          color="text.secondary"
                          sx={{ fontSize: { xs: '0.9rem', sm: '0.95rem' } }}
                        >
                          Notes
                        </Typography>
                        <Typography 
                          variant="body2"
                          sx={{ 
                            fontStyle: 'italic',
                            mt: 0.5,
                            fontSize: { xs: '0.9rem', sm: '1rem' }
                          }}
                        >
                          {child.notes}
                        </Typography>
                      </Grid>
                    )}
                  </Grid>
                </CardContent>
                <CardActions sx={{ 
                  justifyContent: 'flex-end',
                  p: 2,
                  pt: 1
                }}>
                  <Button 
                    startIcon={<EditIcon />}
                    onClick={() => handleEditDialogOpen(child)}
                    color="primary"
                    size={isMobile ? "medium" : "small"}
                    sx={{ 
                      fontSize: { xs: '0.9rem', sm: '0.875rem' },
                      mr: 1 
                    }}
                  >
                    Edit
                  </Button>
                  <Button 
                    startIcon={<DeleteIcon />}
                    onClick={() => openDeleteDialog(child.id)}
                    color="error"
                    size={isMobile ? "medium" : "small"}
                    sx={{ fontSize: { xs: '0.9rem', sm: '0.875rem' } }}
                  >
                    Delete
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))
        )}
      </Grid>
      
      {/* Mobile Floating Action Button */}
      {isMobile && (
        <Fab 
          color="primary" 
          aria-label="add child"
          onClick={handleAddDialogOpen}
          sx={{ 
            position: 'fixed', 
            bottom: 16, 
            right: 16,
            zIndex: 1000
          }}
        >
          <AddIcon />
        </Fab>
      )}

      {/* Add Child Dialog */}
      <Dialog 
        open={openAddDialog} 
        onClose={handleDialogClose}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          Add New Child
          <IconButton
            aria-label="close"
            onClick={handleDialogClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                label="Name"
                name="name"
                value={currentChild.name}
                onChange={handleInputChange}
                autoFocus
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                label="Age"
                name="age"
                type="number"
                value={currentChild.age || ''}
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
            disabled={!currentChild.name || currentChild.age <= 0 || !currentChild.gender}
          >
            Add Child
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Child Dialog */}
      <Dialog 
        open={openEditDialog} 
        onClose={handleDialogClose}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          Edit Child
          <IconButton
            aria-label="close"
            onClick={handleDialogClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                label="Name"
                name="name"
                value={currentChild.name}
                onChange={handleInputChange}
                autoFocus
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                label="Age"
                name="age"
                type="number"
                value={currentChild.age || ''}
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
            disabled={!currentChild.name || currentChild.age <= 0 || !currentChild.gender}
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
    </Box>
  );
};

export default Children;