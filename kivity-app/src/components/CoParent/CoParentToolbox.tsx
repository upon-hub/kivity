import React, { useState } from 'react';
import {
  Box,
  Button,
  Paper,
  Typography,
  Tabs,
  Tab,
  Container,
  useTheme
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import CoParentInvitations from './CoParentInvitations';
import CoParentList from './CoParentList';
import AdminCoParentFix from './AdminCoParentFix';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`co-parent-tabpanel-${index}`}
      aria-labelledby={`co-parent-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box p={3}>
          {children}
        </Box>
      )}
    </div>
  );
}

export default function CoParentToolbox() {
  const theme = useTheme();
  const { isAdmin } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  
  const handleChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 2 }}>
      <Paper>
        <Tabs
          value={tabValue}
          onChange={handleChange}
          indicatorColor="primary"
          textColor="primary"
          variant="fullWidth"
        >
          <Tab label="CO-PARENT MANAGEMENT" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Box>
            <Typography variant="h6" gutterBottom>Co-Parent Management</Typography>
            <Typography variant="body2" paragraph>
              Manage your co-parent relationships and invitations. Send invitations to other caregivers to share your child's activities and schedule.
            </Typography>
            
            <Box mt={3}>
              <CoParentInvitations />
            </Box>
            
            <Box mt={4}>
              <CoParentList />
            </Box>
            
            <Box mt={4} textAlign="center">
              <Button
                variant="contained"
                color="primary"
                component={RouterLink}
                to="/co-parent-management"
              >
                Go to Full Co-Parent Management
              </Button>
            </Box>
          </Box>
        </TabPanel>
      </Paper>
    </Container>
  );
} 