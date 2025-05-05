import React from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  useTheme,
  useMediaQuery
} from '@mui/material';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';

export default function CoParents() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Co-Parents Management
      </Typography>
      
      <Box sx={{ mb: 4 }}>
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 3,
            bgcolor: 'primary.light',
            color: 'primary.contrastText',
            borderRadius: 2
          }}
        >
          <Typography variant="h6" gutterBottom>
            About Co-Parenting
          </Typography>
          <Typography>
            Co-parenting allows you to share child activities and schedules with other caregivers.
            Send invitations to other parents or guardians to establish a co-parenting relationship.
          </Typography>
        </Paper>

        <Box sx={{ mb: 4 }}>
          <CoParentList />
        </Box>

        <Box>
          <CoParentInvitations />
        </Box>
      </Box>
    </Container>
  );
} 