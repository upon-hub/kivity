import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Tabs,
  Tab,
  useTheme
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import CoParentInvitations from './CoParentInvitations';
import CoParentList from './CoParentList';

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
      id={`co-parent-tab-${index}`}
      aria-labelledby={`co-parent-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 2 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const CoParentToolsPanel: React.FC = () => {
  const theme = useTheme();
  const { isAdmin } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [coParentUpdated, setCoParentUpdated] = useState(0);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <Paper sx={{ width: '100%', mt: 2 }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: theme.palette.background.default }}>
        <Tabs 
          value={tabValue}
          onChange={handleTabChange}
          aria-label="co-parent tools tabs"
          variant="fullWidth"
        >
          <Tab label="CO-PARENT MANAGEMENT" />
        </Tabs>
      </Box>
      
      <TabPanel value={tabValue} index={0}>
        <Typography variant="h6" gutterBottom>
          Co-Parent Management
        </Typography>
        <Typography variant="body2" paragraph>
          Manage your co-parent relationships and invitations.
        </Typography>
        <Box sx={{ mt: 2 }}>
          <CoParentList onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)} />
        </Box>
        <Box sx={{ mt: 4 }}>
          <CoParentInvitations onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)} />
        </Box>
      </TabPanel>
    </Paper>
  );
};

export default CoParentToolsPanel; 