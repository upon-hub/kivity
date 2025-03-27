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
  Fab
} from '@mui/material';
import { 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext.tsx';
import { deepOrange, deepPurple, blue, pink, green } from '@mui/material/colors';

// Define Child type
interface Child {
  id: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  school?: string;
  grade?: string;
  interests?: string[];
  notes?: string;
  colorCode: string;
}

// Mock data - will be replaced with Firebase data in the future
const initialChildren: Child[] = [
  {
    id: '1',
    name: 'Emma Thompson',
    age: 8,
    gender: 'female',
    school: 'Lincoln Elementary',
    grade: '3rd Grade',
    interests: ['Swimming', 'Art', 'Reading'],
    notes: 'Allergic to nuts',
    colorCode: pink[500]
  },
  {
    id: '2',
    name: 'Liam Johnson',
    age: 10,
    gender: 'male',
    school: 'Washington Middle School',
    grade: '5th Grade',
    interests: ['Soccer', 'Math', 'Video games'],
    notes: '',
    colorCode: blue[500]
  }
];

const colors = [
  { name: 'Blue', value: blue[500] },
  { name: 'Pink', value: pink[500] },
  { name: 'Purple', value: deepPurple[500] },
  { name: 'Orange', value: deepOrange[500] },
  { name: 'Green', value: green[500] }
];

const emptyChild: Child = {
  id: '',
  name: '',
  age: 0,
  gender: 'other',
  school: '',
  grade: '',
  interests: [],
  notes: '',
  colorCode: blue[500]
};

const Children: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  
  const [children, setChildren] = useState<Child[]>(initialChildren);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [currentChild, setCurrentChild] = useState<Child>(emptyChild);
  const [interestsInput, setInterestsInput] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  const handleAddDialogOpen = () => {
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
    setCurrentChild({ ...currentChild, [name]: value });
  };

  const handleAddChild = () => {
    // Process interests string into array
    const interestsArray = interestsInput
      .split(',')
      .map(item => item.trim())
      .filter(item => item !== '');

    const newChild: Child = {
      ...currentChild,
      id: Date.now().toString(), // Simple ID generation for now
      interests: interestsArray
    };

    setChildren([...children, newChild]);
    setSnackbar({ open: true, message: 'Child added successfully!', severity: 'success' });
    handleDialogClose();
  };

  const handleUpdateChild = () => {
    // Process interests string into array
    const interestsArray = interestsInput
      .split(',')
      .map(item => item.trim())
      .filter(item => item !== '');

    const updatedChild: Child = {
      ...currentChild,
      interests: interestsArray
    };

    setChildren(children.map(child => 
      child.id === updatedChild.id ? updatedChild : child
    ));
    setSnackbar({ open: true, message: 'Child updated successfully!', severity: 'success' });
    handleDialogClose();
  };

  const handleDeleteChild = (id: string) => {
    setChildren(children.filter(child => child.id !== id));
    setSnackbar({ open: true, message: 'Child removed successfully!', severity: 'success' });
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
                    onClick={() => handleDeleteChild(child.id)}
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
    </Box>
  );
};

export default Children;