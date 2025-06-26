import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  Alert,
  useTheme,
  useMediaQuery,
  Tabs,
  Tab,
  Grid
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';
import AdminCoParentFix from '../components/CoParent/AdminCoParentFix';
import { LockOutlined, StarOutlined, Info as InfoIcon, PeopleAlt, Share as ShareOutlined, EventRepeat as EventRepeatOutlined, NotificationsActive as NotificationsActiveOutlined, Home as HouseOutlined } from '@mui/icons-material';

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
        <Box sx={{ pt: 2 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

export default function CoParentManagement() {
  const theme = useTheme();
  const { userProfile, isAdmin } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [coParentUpdated, setCoParentUpdated] = useState(0);
  const isPremium = userProfile?.isPremium === true;

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // If user is not premium, show upgrade message
  if (!isPremium) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper 
          elevation={3}
          sx={{ 
            p: { xs: 3, sm: 4, md: 5 },
            mt: 3, 
            textAlign: 'center',
            borderRadius: '16px',
            background: theme.palette.mode === 'dark' 
              ? 'linear-gradient(145deg, #2c3e50, #1a202c)' 
              : 'linear-gradient(145deg, #e3f2fd, #bbdefb)',
            color: theme.palette.mode === 'dark' ? '#fff' : '#000'
          }}
        >
          <PeopleAlt sx={{ fontSize: 70, color: 'primary.main', mb: 2 }} />
          <Typography 
            variant="h4" 
            component="h1"
            fontWeight="bold" 
            gutterBottom
            sx={{
              background: 'linear-gradient(45deg, #2196f3, #8e24aa)',
              backgroundClip: 'text',
              textFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              mb: 1
            }}
          >
            Unlock Co-Parent Management
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
            Seamlessly coordinate with ex-partners, grandparents, or other guardians by sharing access to your children's schedules and activities.
          </Typography>
          
          <Grid container spacing={3} sx={{ textAlign: 'left', mb: 4 }}>
            {[
              {
                icon: <ShareOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: "Share Schedules Easily",
                description: "Invite other caregivers to view and contribute to your children's calendars."
              },
              {
                icon: <EventRepeatOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: "Coordinate Between Households",
                description: "Manage activities, appointments, and important events across different homes."
              },
              {
                icon: <NotificationsActiveOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: "Stay Updated",
                description: "Keep everyone informed about schedule changes and new activities in real-time."
              },
              {
                icon: <HouseOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: "Ensure Consistency",
                description: "Promote stability for your child by maintaining a consistent routine across homes."
              }
            ].map((item, index) => (
              <Grid item xs={12} sm={6} key={index}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                  {item.icon}
                  <Typography variant="h6" fontWeight="medium">{item.title}</Typography>
                </Box>
                <Typography variant="body1" color="text.secondary">{item.description}</Typography>
              </Grid>
            ))}
          </Grid>
          
          <Button 
            variant="contained" 
            color="primary"
            component={RouterLink}
            to="/premium-upgrade"
            size="large"
            sx={{ 
              mt: 2, 
              py: 1.5,
              px: 5,
              borderRadius: '12px',
              fontWeight: 'bold',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}
            startIcon={<StarOutlined />}
          >
            Upgrade to Premium
          </Button>
           <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
            A one-time payment unlocks lifetime access to Co-Parent Management and all other premium features!
          </Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Co-Parent Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Coordinate your children's schedules with other caregivers
        </Typography>
      </Box>
      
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
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          <PeopleAlt sx={{ mt: 1 }} />
          <Box>
            <Typography variant="h6" gutterBottom>
              About Co-Parenting
            </Typography>
            <Typography variant="body2">
              Co-parenting allows you to share your children's activities and schedules with other caregivers.
              Invite another parent, grandparent, or guardian to establish a co-parenting relationship.
              Once connected, you'll both see shared children's activities and can coordinate schedules.
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Paper sx={{ p: 0, mb: 3, overflow: 'hidden', borderRadius: 2 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: theme.palette.background.default }}>
          <Tabs 
            value={tabValue} 
            onChange={handleTabChange} 
            aria-label="co-parent management tabs"
            variant="fullWidth"
          >
            <Tab label="Invitations" />
            <Tab label="Current Co-Parents" />
            {isAdmin && <Tab label="Admin Tools" />}
          </Tabs>
        </Box>
        
        {/* Invitations Tab */}
        <TabPanel value={tabValue} index={0}>
          <Box sx={{ p: 3 }}>
            <CoParentInvitations onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)} />
          </Box>
        </TabPanel>
        
        {/* Current Co-Parents Tab */}
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ p: 3 }}>
            <CoParentList key={`coparent-list-${coParentUpdated}`} onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)} />
          </Box>
        </TabPanel>
        
        {/* Admin Tools Tab - Only visible for admins */}
        {isAdmin && (
          <TabPanel value={tabValue} index={2}>
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" color="error" gutterBottom>
                Administrator Tools
              </Typography>
              <Alert severity="warning" sx={{ mb: 3 }}>
                These tools bypass normal security rules and can potentially break data relationships if used incorrectly.
              </Alert>
              <AdminCoParentFix />
            </Box>
          </TabPanel>
        )}
      </Paper>
      
      <Box sx={{ mt: 4, mb: 2 }}>
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
            <InfoIcon color="info" />
            <Box>
              <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                Tips for Successful Co-Parenting
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="body2" paragraph>
                    • Always ensure the email address is correct before sending an invitation
                  </Typography>
                  <Typography variant="body2" paragraph>
                    • If the other parent doesn't see your invitation, ask them to check their account with the email you used
                  </Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="body2" paragraph>
                    • You can remove a co-parent relationship at any time
                  </Typography>
                  <Typography variant="body2">
                    • Each child can be shared with multiple co-parents
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
} 