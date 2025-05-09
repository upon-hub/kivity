import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Tabs,
  Tab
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
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const CoParentTabbedInterface: React.FC = () => {
  const [value, setValue] = useState(0);
  const { isAdmin } = useAuth();

  const handleChange = (_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  return (
    <Paper>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs 
          value={value} 
          onChange={handleChange} 
          aria-label="co-parent tabs" 
          variant="fullWidth"
        >
          <Tab label="CO-PARENT MANAGEMENT" />
        </Tabs>
      </Box>
      
      <TabPanel value={value} index={0}>
        <Typography variant="h6" gutterBottom>
          Co-Parent Management
        </Typography>
        <Typography variant="body2" paragraph>
          Manage your co-parent relationships and invitations here. Send invitations to other caregivers to share your child's activities and schedules.
        </Typography>
        
        <Box sx={{ mb: 4 }}>
          <CoParentInvitations />
        </Box>
        
        <Box sx={{ mt: 4 }}>
          <CoParentList />
        </Box>
      </TabPanel>
    </Paper>
  );
};

export default CoParentTabbedInterface; 