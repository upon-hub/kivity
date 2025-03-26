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
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { ChildProfile } from '../../types/child';

interface ChildProfileListProps {
  children: ChildProfile[];
  onEdit: (child: ChildProfile) => void;
  onDelete: (childId: string) => void;
  onViewSchedule: (childId: string) => void;
}

const ChildProfileList: React.FC<ChildProfileListProps> = ({
  children,
  onEdit,
  onDelete,
  onViewSchedule,
}) => {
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
    <Grid container spacing={2}>
      {children.map((child) => (
        <Grid item xs={12} sm={6} md={4} key={child.id}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderLeft: `6px solid ${child.color}`,
            }}
          >
            <CardContent sx={{ flexGrow: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: child.color,
                    width: 50,
                    height: 50,
                    mr: 2,
                  }}
                >
                  {child.name.substring(0, 1)}
                </Avatar>
                <Box>
                  <Typography variant="h6" component="div">
                    {child.name}
                  </Typography>
                  {child.age && (
                    <Typography variant="body2" color="text.secondary">
                      Age: {child.age}
                    </Typography>
                  )}
                </Box>
              </Box>

              {(child.school || child.grade) && (
                <Box sx={{ mb: 1 }}>
                  {child.school && (
                    <Typography variant="body2">School: {child.school}</Typography>
                  )}
                  {child.grade && (
                    <Typography variant="body2">Grade: {child.grade}</Typography>
                  )}
                </Box>
              )}

              {child.notes && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mt: 1,
                    maxHeight: 80,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                  }}
                >
                  {child.notes}
                </Typography>
              )}
            </CardContent>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                p: 1,
                borderTop: '1px solid rgba(0, 0, 0, 0.12)',
              }}
            >
              <Tooltip title="View Schedule">
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => onViewSchedule(child.id)}
                >
                  <ScheduleIcon />
                </IconButton>
              </Tooltip>
              <Box>
                <Tooltip title="Edit">
                  <IconButton size="small" color="primary" onClick={() => onEdit(child)}>
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => onDelete(child.id)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default ChildProfileList; 