import React from 'react';
import {
  Box,
  Container,
  Paper,
  Typography,
  Button
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { Link as RouterLink } from 'react-router-dom';
import { PeopleAlt } from '@mui/icons-material';

const CoParentTools: React.FC = () => {
  const { userProfile } = useAuth();
  const isPremium = userProfile?.isPremium === true;

  if (!isPremium) {
    return null;
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 2 }}>
      <Paper sx={{ p: 3, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          <PeopleAlt sx={{ mt: 1 }} />
          <Box sx={{ width: '100%' }}>
            <Typography variant="h6" gutterBottom>
              About Co-Parenting
            </Typography>
            <Typography variant="body2" paragraph>
              Co-parenting allows you to share child activities and schedules with other caregivers. Send invitations to other parents or guardians to establish a co-parenting relationship.
            </Typography>
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
              <Button
                variant="contained"
                color="primary"
                component={RouterLink}
                to="/co-parent-management"
              >
                Manage Co-Parents
              </Button>
            </Box>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default CoParentTools; 