import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Alert,
  useTheme,
  useMediaQuery,
  Tabs,
  Tab,
  Grid,
  Card,
  Chip,
  alpha,
  Stack,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getCoParents } from '../services/coParentService';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';
import { hasFamilyAccess } from '../utils/tierUtils';
import {
  Info as InfoIcon,
  Sync as SyncIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom';
import PageHeader from '../components/common/PageHeader';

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

export default function CoParentManagement() {
  const theme = useTheme();
  const { userProfile, user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isPremium = hasFamilyAccess(userProfile?.tier, userProfile?.isPremium);
  // For non-premium users, default to invitations tab (index 0)
  // For premium users, default to active co-parents tab (index 0), invitations is index 1
  const [tabValue, setTabValue] = useState(0);
  const [coParentUpdated, setCoParentUpdated] = useState(0);
  const [pendingInvitationCount, setPendingInvitationCount] = useState(0);
  const [hasActiveCoParents, setHasActiveCoParents] = useState(false);
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // Fetch active co-parent relationships so non-premium users who accepted an invitation
  // can still see the Active Co-Parents tab.
  useEffect(() => {
    if (!user?.uid) return;
    let cancelled = false;
    getCoParents(user.uid).then(coParents => {
      if (!cancelled) setHasActiveCoParents(coParents.length > 0);
    }).catch(() => { });
    return () => { cancelled = true; };
  }, [user?.uid, coParentUpdated]);

  // Callback to update pending invitations status
  const handleInvitationUpdate = () => {
    setCoParentUpdated(prev => prev + 1);
  };

  // Non-premium users can still see received invitations, but can't send new ones
  // We'll show a limited view that allows them to accept invitations

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', px: { xs: 2, sm: 3 }, py: 2 }}>
      <PageHeader
        title={t('coparent.title')}
        icon={<PeopleAltIcon />}
        subtitle={t('coparent.subtitle')}
      />

      {/* Upgrade gate card — shown only to non-premium users */}
      {!isPremium && (
        <Paper sx={{
          borderRadius: '16px',
          p: { xs: 2, sm: 3 },
          mb: 2,
          border: '1px solid',
          borderColor: 'primary.main',
          background: alpha(theme.palette.primary.main, isDarkMode ? 0.08 : 0.04)
        }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
            <FamilyRestroomIcon sx={{ color: 'primary.main', fontSize: 36, mt: 0.5 }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" fontWeight={600} mb={0.5}>
                {t('coparent.upgradeToPremium')}
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                {t('coparent.upgradeDescription') || 'Get the Family or Family+ plan to invite a co-parent and sync activities, tasks, and schedules in real time.'}
              </Typography>
              <Button
                variant="contained"
                size="small"
                onClick={() => navigate('/premium-upgrade')}
              >
                {t('nav.premium') || 'Family+'}
              </Button>
            </Box>
          </Box>
        </Paper>
      )}

      {/* Important Notice for Non-Premium Users */}
      {!isPremium && (
        <Alert
          severity="info"
          sx={{
            mb: 2,
            bgcolor: 'info.light',
            border: '2px solid',
            borderColor: 'info.main',
          }}
        >
          <Typography variant="body2" fontWeight="bold" gutterBottom>
            {t('coparent.acceptWithoutPremiumTitle')}
          </Typography>
          <Typography variant="body2">
            {t('coparent.acceptWithoutPremiumDesc')}
          </Typography>
        </Alert>
      )}

      {/* Info Card */}
      {!isMobile && !isPremium && !hasActiveCoParents && (
        <Card
          sx={{
            mb: 4,
            p: 3,
            borderRadius: '20px',
            background: isDarkMode
              ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(30, 41, 59, 0.8) 100%)'
              : 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 250, 252, 0.9) 100%)',
            border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 48,
                height: 48,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                flexShrink: 0,
              }}
            >
              <InfoIcon sx={{ color: 'white', fontSize: 24 }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  mb: 1,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  color: isDarkMode ? '#ffffff' : '#1f2937',
                }}
              >
                {t('coparent.aboutTitle')}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  lineHeight: 1.6,
                }}
              >
                {t('coparent.aboutDesc')}
              </Typography>
            </Box>
          </Stack>
        </Card>
      )}

      {/* Modern Tabs Section */}
      <Card
        sx={{
          borderRadius: '20px',
          overflow: 'hidden',
          background: isDarkMode
            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(30, 41, 59, 0.8) 100%)'
            : 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 250, 252, 0.9) 100%)',
          border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
        }}
      >
        <Box
          sx={{
            borderBottom: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
            background: isDarkMode
              ? 'rgba(15, 23, 42, 0.5)'
              : 'rgba(248, 250, 252, 0.5)',
          }}
        >
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            centered
            aria-label="co-parent management tabs"
            sx={{
              '& .MuiTab-root': {
                fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                fontWeight: 600,
                fontSize: { xs: '0.875rem', sm: '1rem' },
                textTransform: 'none',
                letterSpacing: '-0.01em',
                minHeight: 64,
                '&.Mui-selected': {
                  color: '#06B6D4',
                }
              },
              '& .MuiTabs-indicator': {
                background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                height: 3,
                borderRadius: '3px 3px 0 0',
              }
            }}
          >
            {(isPremium || hasActiveCoParents) && (
              <Tab
                label={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <CheckCircleIcon sx={{ fontSize: 20 }} />
                    <span>{t('coparent.activeTab')}</span>
                  </Stack>
                }
              />
            )}
            <Tab
              label={
                <Stack direction="row" spacing={1} alignItems="center">
                  <SyncIcon sx={{ fontSize: 20 }} />
                  <span>
                    {pendingInvitationCount > 0
                      ? `${t('coparent.awaitingReply')} (${pendingInvitationCount})`
                      : t('coparent.awaitingReply')
                    }
                  </span>
                  {pendingInvitationCount > 0 && (
                    <Chip
                      label="!"
                      size="small"
                      color="warning"
                      sx={{
                        minWidth: 20,
                        height: 20,
                        fontSize: '0.75rem',
                        fontWeight: 'bold'
                      }}
                    />
                  )}
                </Stack>
              }
            />
          </Tabs>
        </Box>

        {/* Active Co-Parents Tab - Premium users + non-premium users who accepted an invitation */}
        {(isPremium || hasActiveCoParents) && (
          <TabPanel value={tabValue} index={0}>
            <Box sx={{ p: { xs: 2, sm: 4 } }}>
              <CoParentList
                key={`coparent-list-${coParentUpdated}`}
                onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)}
              />
            </Box>
          </TabPanel>
        )}

        {/* Pending Invitations Tab - Available to all users */}
        <TabPanel value={tabValue} index={(isPremium || hasActiveCoParents) ? 1 : 0}>
          <Box sx={{ p: { xs: 2, sm: 4 } }}>
            <CoParentInvitations
              onCoParentUpdate={handleInvitationUpdate}
              onPendingInvitationsChange={setPendingInvitationCount}
            />
          </Box>
        </TabPanel>
      </Card>

      {/* Tips Section */}
      {!isMobile && !isPremium && !hasActiveCoParents && (
        <Card
          sx={{
            mt: 4,
            p: 3,
            borderRadius: '20px',
            background: isDarkMode
              ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(30, 41, 59, 0.8) 100%)'
              : 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 250, 252, 0.9) 100%)',
            border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 48,
                height: 48,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #10B981 0%, #06B6D4 100%)',
                flexShrink: 0,
              }}
            >
              <InfoIcon sx={{ color: 'white', fontSize: 24 }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  mb: 2,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  color: isDarkMode ? '#ffffff' : '#1f2937',
                }}
              >
                {t('coparent.tipsTitle')}
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography
                    variant="body2"
                    paragraph
                    sx={{
                      color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
                      fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                      lineHeight: 1.8,
                      '&::before': {
                        content: '"• "',
                        color: '#06B6D4',
                        fontWeight: 700,
                        fontSize: '1.2em',
                      }
                    }}
                  >
                    {t('coparent.tip1')}
                  </Typography>
                  <Typography
                    variant="body2"
                    paragraph
                    sx={{
                      color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
                      fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                      lineHeight: 1.8,
                      '&::before': {
                        content: '"• "',
                        color: '#06B6D4',
                        fontWeight: 700,
                        fontSize: '1.2em',
                      }
                    }}
                  >
                    {t('coparent.tip2')}
                  </Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography
                    variant="body2"
                    paragraph
                    sx={{
                      color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
                      fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                      lineHeight: 1.8,
                      '&::before': {
                        content: '"• "',
                        color: '#06B6D4',
                        fontWeight: 700,
                        fontSize: '1.2em',
                      }
                    }}
                  >
                    {t('coparent.tip3')}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
                      fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                      lineHeight: 1.8,
                      '&::before': {
                        content: '"• "',
                        color: '#06B6D4',
                        fontWeight: 700,
                        fontSize: '1.2em',
                      }
                    }}
                  >
                    {t('coparent.tip4')}
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          </Stack>
        </Card>
      )}
    </Box>
  );
}
