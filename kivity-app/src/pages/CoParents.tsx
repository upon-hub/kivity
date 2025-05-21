import React, { useState } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  Alert,
  Tabs,
  Tab,
  Link,
  Collapse
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';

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
      id={`coparent-tabpanel-${index}`}
      aria-labelledby={`coparent-tab-${index}`}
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

function a11yProps(index: number) {
  return {
    id: `coparent-tab-${index}`,
    'aria-controls': `coparent-tabpanel-${index}`,
  };
}

export default function CoParents() {
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [aboutOpen, setAboutOpen] = useState(true);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <Box sx={{ p: { xs: 1, sm: 2 } }}>
      <Container maxWidth="lg">
        <Typography variant="h4" sx={{ mb: 2 }}>
          Co-Parent Management
        </Typography>

        <Paper sx={{ p: { xs: 1.5, sm: 2, md: 3 }, mb: 3 }}>
          <Box 
            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer'}}
            onClick={() => setAboutOpen(!aboutOpen)}
          >
            <Typography variant="h6">
              About Co-Parenting
            </Typography>
            <ExpandMoreIcon sx={{ transform: aboutOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s' }}/>
          </Box>
          <Collapse in={aboutOpen}>
            <Typography variant="body1" sx={{ mt: 1.5}}>
              Co-parenting allows you to share your children's activities and schedules with other caregivers. 
              Invite another parent, grandparent, or guardian to establish a co-parenting relationship. 
              Once connected, you'll both see shared children's activities and can coordinate schedules.
              This is a premium feature available for a one-time payment of $4.99.
              Need help? <Link href="/docs/co-parenting-guide" target="_blank" rel="noopener">Read our guide</Link>.
            </Typography>
          </Collapse>
        </Paper>

        <Paper sx={{ width: '100%' }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={handleTabChange} aria-label="Co-parent management tabs" variant="fullWidth">
              <Tab label="Current Co-Parents" {...a11yProps(0)} />
              <Tab label="Invitations" {...a11yProps(1)} />
            </Tabs>
          </Box>
          <TabPanel value={tabValue} index={0}>
            <CoParentList />
          </TabPanel>
          <TabPanel value={tabValue} index={1}>
            <CoParentInvitations />
          </TabPanel>
        </Paper>
        
        <Paper sx={{ p: { xs: 1.5, sm: 2, md: 3 }, mt: 4, bgcolor: '#f8f9fa' }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Tips for Successful Co-Parenting
          </Typography>
          <ul>
            <li><Typography variant="body2">Always ensure the email address is correct before sending an invitation.</Typography></li>
            <li><Typography variant="body2">If the other parent doesn't see your invitation, ask them to check their spam/junk folder and confirm the email account they used to sign up for Kivity.</Typography></li>
            <li><Typography variant="body2">You can remove a co-parent relationship at any time from the "Current Co-Parents" tab.</Typography></li>
            <li><Typography variant="body2">Each child can be shared with multiple co-parents.</Typography></li>
          </ul>
        </Paper>

      </Container>
    </Box>
  );
} 