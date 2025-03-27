import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  CircularProgress,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Paper,
  Avatar,
  SelectChangeEvent
} from '@mui/material';
import { CreateChildProfileData, UpdateChildProfileData } from '../../types/child';

interface ChildProfileFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateChildProfileData | UpdateChildProfileData) => void;
  initialData?: CreateChildProfileData | UpdateChildProfileData;
  isLoading?: boolean;
  title?: string;
}

const COLORS = [
  { label: 'Blue', value: '#2196f3' },
  { label: 'Green', value: '#4caf50' },
  { label: 'Purple', value: '#9c27b0' },
  { label: 'Orange', value: '#ff9800' },
  { label: 'Red', value: '#f44336' },
  { label: 'Teal', value: '#009688' },
  { label: 'Pink', value: '#e91e63' },
  { label: 'Indigo', value: '#3f51b5' },
];

const ChildProfileForm: React.FC<ChildProfileFormProps> = ({
  open,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
  title = 'Add Child Profile',
}) => {
  const [formData, setFormData] = useState<CreateChildProfileData | UpdateChildProfileData>(
    initialData || {
      name: '',
      colorCode: COLORS[0].value,
      age: undefined,
      school: '',
      grade: '',
      notes: '',
      gender: 'other'
    }
  );

  const [errors, setErrors] = useState<{
    name?: string;
    age?: string;
  }>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | { name?: string; value: unknown }> | SelectChangeEvent) => {
    const { name, value } = e.target;
    if (name) {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: {name?: string; age?: string} = {};
    
    if (!formData.name) {
      newErrors.name = 'Name is required';
    }
    
    if (formData.age !== undefined && (isNaN(Number(formData.age)) || Number(formData.age) <= 0)) {
      newErrors.age = 'Please enter a valid age';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setErrors({});
    onSubmit(formData);
  };

  return (
    <Paper elevation={3} sx={{ p: 4, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h5" component="h2" gutterBottom>
        {title}
      </Typography>
      
      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Name"
              name="name"
              value={formData.name || ''}
              onChange={handleChange}
              error={!!errors.name}
              helperText={errors.name}
              required
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel id="color-label">Color</InputLabel>
              <Select
                name="colorCode"
                value={formData.colorCode || COLORS[0].value}
                onChange={handleChange}
                label="Color"
              >
                {COLORS.map((color) => (
                  <MenuItem key={color.value} value={color.value}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Box 
                        sx={{ 
                          width: 20, 
                          height: 20, 
                          borderRadius: '50%', 
                          bgcolor: color.value,
                          mr: 1
                        }} 
                      />
                      {color.label}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Age"
              name="age"
              type="number"
              value={formData.age || ''}
              onChange={handleChange}
              error={!!errors.age}
              helperText={errors.age}
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel id="gender-label">Gender</InputLabel>
              <Select
                labelId="gender-label"
                name="gender"
                value={formData.gender || 'other'}
                onChange={handleChange}
                label="Gender"
              >
                <MenuItem value="male">Male</MenuItem>
                <MenuItem value="female">Female</MenuItem>
                <MenuItem value="other">Other</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="School"
              name="school"
              value={formData.school || ''}
              onChange={handleChange}
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Grade"
              name="grade"
              value={formData.grade || ''}
              onChange={handleChange}
            />
          </Grid>
          
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Notes"
              name="notes"
              value={formData.notes || ''}
              onChange={handleChange}
              multiline
              rows={4}
            />
          </Grid>
          
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Box 
                component={Avatar}
                sx={{ 
                  width: 50, 
                  height: 50, 
                  borderRadius: '50%', 
                  bgcolor: formData.colorCode || COLORS[0].value,
                  mr: 2,
                }}
              />
              <Typography variant="body1">
                {formData.name || 'Child Name'} 
                {formData.age && ` (${formData.age})`}
              </Typography>
            </Box>
          </Grid>
          
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button 
                variant="outlined" 
                onClick={onClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                variant="contained" 
                color="primary"
                disabled={isLoading}
              >
                {isLoading ? 'Saving...' : 'Save'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Paper>
  );
};

export default ChildProfileForm; 