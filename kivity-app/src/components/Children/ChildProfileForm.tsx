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
  { name: 'Blue', value: '#2196f3' },
  { name: 'Green', value: '#4caf50' },
  { name: 'Purple', value: '#9c27b0' },
  { name: 'Red', value: '#f44336' },
  { name: 'Orange', value: '#ff9800' },
  { name: 'Pink', value: '#e91e63' },
  { name: 'Teal', value: '#009688' },
  { name: 'Indigo', value: '#3f51b5' },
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
      color: COLORS[0].value,
      age: undefined,
      school: '',
      grade: '',
      notes: '',
    }
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | { name?: string; value: unknown }>) => {
    const { name, value } = e.target;
    if (name) {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                label="Name"
                name="name"
                value={formData.name || ''}
                onChange={handleChange}
                autoFocus
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Color</InputLabel>
                <Select
                  name="color"
                  value={formData.color || COLORS[0].value}
                  onChange={handleChange}
                  label="Color"
                >
                  {COLORS.map((color) => (
                    <MenuItem
                      key={color.value}
                      value={color.value}
                      sx={{ 
                        borderLeft: `4px solid ${color.value}`,
                        paddingLeft: 2 
                      }}
                    >
                      {color.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Age"
                name="age"
                type="number"
                value={formData.age || ''}
                onChange={handleChange}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="School"
                name="school"
                value={formData.school || ''}
                onChange={handleChange}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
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
                multiline
                rows={3}
                value={formData.notes || ''}
                onChange={handleChange}
              />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 50,
                    height: 50,
                    borderRadius: '50%',
                    bgcolor: formData.color || COLORS[0].value,
                    mr: 2,
                  }}
                />
                <Typography>Preview Color</Typography>
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isLoading}
            startIcon={isLoading ? <CircularProgress size={20} /> : undefined}
          >
            {isLoading ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ChildProfileForm; 