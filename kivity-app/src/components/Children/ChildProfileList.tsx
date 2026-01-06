import React from 'react';
import {
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  IconButton,
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Tooltip,
  useTheme,
  useMediaQuery,
  Chip
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { Child } from '../../types/child';

interface ChildProfileListProps {
  children: Child[];
  onEdit: (childId: string) => void;
  onDelete: (childId: string) => void;
  onViewSchedule: (childId: string) => void;
}

const ChildProfileList = React.memo<ChildProfileListProps>(({
  children,
  onEdit,
  onDelete,
  onViewSchedule,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleViewSchedule = (childId: string | undefined) => {
    if (childId) {
      onViewSchedule(childId);
    }
  };

  const handleDelete = (childId: string | undefined) => {
    if (childId) {
      onDelete(childId);
    }
  };

  if (children.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="body1" color="text.secondary">
          No children profiles added yet.
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Add a child profile to get started.
        </Typography>
      </Box>
    );
  }

  return (
    <Grid container spacing={3}>
      {children.map((child) => (
        <Grid item xs={12} sm={6} md={4} key={child.id}>
          <Card 
            sx={{ 
              height: '100%',
              borderLeft: 6,
              borderColor: child.colorCode || theme.palette.primary.main
            }}
          >
            <CardContent>
              {/* Avatar Section */}
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar
                  src={child.photoURL || undefined}
                  alt={child.name}
                  sx={{
                    width: 60,
                    height: 60,
                    mr: 2,
                    border: '3px solid',
                    borderColor: child.colorCode || theme.palette.primary.main,
                    fontSize: '1.5rem'
                  }}
                >
                  {!child.photoURL && child.name ? child.name[0].toUpperCase() : '?'}
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" component="h2" gutterBottom>
                    {child.name}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box sx={{ flexGrow: 1 }}></Box>
                <Box>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => handleViewSchedule(child.id)}
                  >
                    <ScheduleIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => child.id && onEdit(child.id)}
                    sx={{ mx: 1 }}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleDelete(child.id)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
              </Box>

              <Box sx={{ mb: 1.5 }}>
                {child.age && (
                  <Typography color="text.secondary" gutterBottom>
                    Age: {child.age}
                  </Typography>
                )}
                {child.grade && (
                  <Typography color="text.secondary" gutterBottom>
                    Grade: {child.grade}
                  </Typography>
                )}
                {child.school && (
                  <Typography color="text.secondary" gutterBottom>
                    School: {child.school}
                  </Typography>
                )}
              </Box>

              {child.interests && child.interests.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Interests:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {child.interests.map((interest, index) => (
                      <Chip
                        key={index}
                        label={interest}
                        size="small"
                        sx={{ 
                          backgroundColor: theme.palette.mode === 'dark' 
                            ? 'rgba(255, 255, 255, 0.08)' 
                            : 'rgba(0, 0, 0, 0.08)'
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              {child.notes && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Notes:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {child.notes}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
});

ChildProfileList.displayName = 'ChildProfileList';

export default ChildProfileList; 