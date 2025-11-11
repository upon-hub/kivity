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
import { useLanguage } from '../contexts/LanguageContext';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';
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
  const { userProfile } = useAuth();
  const { t } = useLanguage();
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
            {t('coparent.unlockTitle')}
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
            {t('coparent.unlockSubtitle')}
          </Typography>
          
          <Grid container spacing={3} sx={{ textAlign: 'left', mb: 4 }}>
            {[
              {
                icon: <ShareOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: t('coparent.shareSchedules'),
                description: t('coparent.shareSchedulesDesc')
              },
              {
                icon: <EventRepeatOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: t('coparent.coordinateHouseholds'),
                description: t('coparent.coordinateHouseholdsDesc')
              },
              {
                icon: <NotificationsActiveOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: t('coparent.stayUpdated'),
                description: t('coparent.stayUpdatedDesc')
              },
              {
                icon: <HouseOutlined sx={{ fontSize: 30, color: 'primary.main' }} />,
                title: t('coparent.ensureConsistency'),
                description: t('coparent.ensureConsistencyDesc')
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
            {t('coparent.upgradeToPremium')}
          </Button>
           <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
            {t('coparent.lifetimeAccess')}
          </Typography>
        </Paper>
      </Container>
    );
  }

  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Container maxWidth="lg" sx={{ mt: { xs: 2, sm: 4 }, mb: { xs: 2, sm: 4 }, px: { xs: 1, sm: 3 } }}>
      <Box sx={{ mb: { xs: 2, sm: 4 }, px: { xs: 1, sm: 0 } }}>
        <Typography variant={isMobile ? "h5" : "h4"} gutterBottom>
          {t('coparent.title')}
        </Typography>
        <Typography variant={isMobile ? "body2" : "body1"} color="text.secondary">
          {t('coparent.subtitle')}
        </Typography>
      </Box>

      {!isMobile && (
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 4,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            borderRadius: 2
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
            <PeopleAlt sx={{ mt: 1 }} />
            <Box>
              <Typography variant="h6" gutterBottom>
                {t('coparent.aboutTitle')}
              </Typography>
              <Typography variant="body2">
                {t('coparent.aboutDesc')}
              </Typography>
            </Box>
          </Box>
        </Paper>
      )}

      <Paper sx={{ p: 0, mb: { xs: 2, sm: 3 }, overflow: 'hidden', borderRadius: 2 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: theme.palette.background.default }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            aria-label="co-parent management tabs"
            variant="fullWidth"
          >
            {/* Reversed order: Active first, Pending second */}
            <Tab label={t('coparent.activeTab')} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }} />
            <Tab label={t('coparent.pendingTab')} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }} />
          </Tabs>
        </Box>

        {/* Active Co-Parents Tab (Primary) */}
        <TabPanel value={tabValue} index={0}>
          <Box sx={{ p: { xs: 1, sm: 3 } }}>
            <CoParentList key={`coparent-list-${coParentUpdated}`} onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)} />
          </Box>
        </TabPanel>

        {/* Pending Invitations Tab (Secondary) */}
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ p: { xs: 1, sm: 3 } }}>
            <CoParentInvitations onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)} />
          </Box>
        </TabPanel>
      </Paper>

      {!isMobile && (
        <Box sx={{ mt: 4, mb: 2 }}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
              <InfoIcon color="info" />
              <Box>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  {t('coparent.tipsTitle')}
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" paragraph>
                      • {t('coparent.tip1')}
                    </Typography>
                    <Typography variant="body2" paragraph>
                      • {t('coparent.tip2')}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" paragraph>
                      • {t('coparent.tip3')}
                    </Typography>
                    <Typography variant="body2">
                      • {t('coparent.tip4')}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </Box>
          </Paper>
        </Box>
      )}
    </Container>
  );
} 