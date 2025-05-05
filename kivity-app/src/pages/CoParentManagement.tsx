import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  Divider,
  Alert,
  useTheme,
  useMediaQuery,
  Card,
  CardContent,
  Grid,
  Tabs,
  Tab
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';
import CoParentRepairTool from '../components/CoParent/CoParentRepairTool';
import CoParentDiagnostics from '../components/CoParent/CoParentDiagnostics';
import DirectCoParentService from '../components/CoParent/DirectCoParentService';
import UserCoParentRepair from '../components/CoParent/UserCoParentRepair';
import { LockOutlined, StarOutlined, BugReport } from '@mui/icons-material';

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
        <Box sx={{ pt: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const CoParentManagement: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [showAdminTools, setShowAdminTools] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const isPremium = userProfile?.isPremium === true;

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // If user is not premium, show upgrade message
  if (!isPremium) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Co-Parent Management
        </Typography>
        
        <Paper sx={{ p: 4, mt: 3, textAlign: 'center' }}>
          <LockOutlined sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            Premium Feature
          </Typography>
          <Typography variant="body1" paragraph>
            Co-parent management is a premium feature that allows you to share child activities and schedules with other caregivers.
          </Typography>
          <Button 
            variant="contained" 
            color="primary"
            component={RouterLink}
            to="/premium"
            size="large"
            sx={{ mt: 2 }}
            startIcon={<StarOutlined />}
          >
            Upgrade to Premium
          </Button>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Co-Parent Management
      </Typography>
      
      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 4,
          bgcolor: 'primary.light',
          color: 'primary.contrastText',
          borderRadius: 2
        }}
      >
        <Typography variant="h6" gutterBottom>
          About Co-Parenting
        </Typography>
        <Typography variant="body1">
          Co-parenting allows you to share child activities and schedules with other caregivers.
          Send invitations to other parents or guardians to establish a co-parenting relationship.
        </Typography>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange} aria-label="co-parent management tabs">
          <Tab label="Co-Parent Management" />
          <Tab label="Troubleshooting" />
          {isAdmin && <Tab label="Admin Tools" />}
        </Tabs>
        
        {/* Management Tab */}
        <TabPanel value={activeTab} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h5" gutterBottom>
                  Send Invitations
                </Typography>
                <Typography variant="body2" paragraph>
                  Invite another parent to access and manage your children's activities.
                </Typography>
                <CoParentInvitations />
              </Paper>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h5" gutterBottom>
                  Tools
                </Typography>
                <Typography variant="body2" paragraph>
                  Use these tools to manage and fix co-parent relationships.
                </Typography>
                <CoParentRepairTool />
                <UserCoParentRepair />
              </Paper>
            </Grid>
          </Grid>

          <Paper sx={{ p: 3, mt: 2 }}>
            <Typography variant="h5" gutterBottom>
              Current Co-Parents
            </Typography>
            <CoParentList />
          </Paper>
        </TabPanel>
        
        {/* Troubleshooting Tab */}
        <TabPanel value={activeTab} index={1}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <BugReport sx={{ mr: 1 }} />
              Co-Parent Diagnostics & Repair
            </Typography>
            <Typography variant="body2" paragraph>
              If you're having issues with a co-parent relationship, use this tool to diagnose and fix problems.
            </Typography>
            <CoParentDiagnostics />
          </Paper>
        </TabPanel>
        
        {/* Admin Tools Tab - Only visible for admins */}
        {isAdmin && (
          <TabPanel value={activeTab} index={2}>
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" color="error">
                Administrator Tools
              </Typography>
              <Alert severity="warning" sx={{ my: 2 }}>
                These tools bypass normal security rules and can potentially break data relationships if used incorrectly.
              </Alert>
              <DirectCoParentService />
            </Box>
          </TabPanel>
        )}
      </Paper>
    </Container>
  );
};

export default CoParentManagement; 