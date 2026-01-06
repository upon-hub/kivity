import React, { useState, useRef } from 'react';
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
  IconButton,
  SelectChangeEvent
} from '@mui/material';
import { CameraAlt as CameraIcon } from '@mui/icons-material';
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
      gender: 'other',
      photoURL: undefined
    }
  );

  const [errors, setErrors] = useState<{
    name?: string;
    age?: string;
  }>({});

  const [imageUploading, setImageUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | SelectChangeEvent<string>) => {
    const { name, value } = e.target;
    if (name) {
      setFormData({
        ...formData,
        [name]: name === 'age' ? (value === '' ? undefined : Number(value)) : value
      });
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be smaller than 5MB');
      return;
    }

    setImageUploading(true);

    try {
      // Convert image to base64 for preview and storage
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64String = e.target?.result as string;
        setFormData({
          ...formData,
          photoURL: base64String
        });
        setImageUploading(false);
      };
      reader.onerror = () => {
        alert('Error reading image file');
        setImageUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Error uploading image. Please try again.');
      setImageUploading(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const removePhoto = () => {
    setFormData({
      ...formData,
      photoURL: undefined
    });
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
          {/* Avatar Upload Section */}
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" gutterBottom>
                Profile Picture
              </Typography>
              <Box sx={{ position: 'relative' }}>
                <Avatar
                  src={formData.photoURL || undefined}
                  alt={formData.name || 'Child'}
                  sx={{
                    width: 120,
                    height: 120,
                    fontSize: '2.5rem',
                    cursor: 'pointer',
                    border: '3px solid',
                    borderColor: formData.colorCode || COLORS[0].value,
                    '&:hover': {
                      opacity: 0.8
                    }
                  }}
                  onClick={handleAvatarClick}
                >
                  {!formData.photoURL && (formData.name ? formData.name[0].toUpperCase() : '?')}
                </Avatar>
                {imageUploading && (
                  <CircularProgress
                    size={40}
                    sx={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)'
                    }}
                  />
                )}
                <IconButton
                  sx={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    backgroundColor: formData.colorCode || COLORS[0].value,
                    color: 'white',
                    '&:hover': {
                      backgroundColor: formData.colorCode || COLORS[0].value,
                      opacity: 0.8
                    }
                  }}
                  onClick={handleAvatarClick}
                  size="small"
                >
                  <CameraIcon />
                </IconButton>
              </Box>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                ref={fileInputRef}
                style={{ display: 'none' }}
              />
              <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleAvatarClick}
                  disabled={imageUploading}
                >
                  {formData.photoURL ? 'Change Photo' : 'Add Photo'}
                </Button>
                {formData.photoURL && (
                  <Button
                    variant="text"
                    size="small"
                    color="error"
                    onClick={removePhoto}
                  >
                    Remove
                  </Button>
                )}
              </Box>
            </Box>
          </Grid>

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
              label="Age (optional)"
              name="age"
              type="number"
              value={formData.age || ''}
              onChange={handleChange}
              error={!!errors.age}
              helperText={errors.age}
              placeholder="Enter age"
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
                {formData.age && formData.age > 0 && ` (${formData.age})`}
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