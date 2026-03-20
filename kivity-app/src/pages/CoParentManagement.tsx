import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Tabs,
  Tab,
  Chip,
  alpha,
  Stack,
  useTheme,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getCoParents } from '../services/coParentService';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';
import { hasFamilyAccess } from '../utils/tierUtils';
import {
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

function TabPanel({ children, value, index, ...other }: TabPanelProps) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`co-parent-tabpanel-${index}`}
      aria-labelledby={`co-parent-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function CoParentManagement() {
  const theme = useTheme();
  const { userProfile, user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isDarkMode = theme.palette.mode === 'dark';

  const isPremium = hasFamilyAccess(userProfile?.tier, userProfile?.isPremium);
  const [tabValue, setTabValue] = useState(0);
  const [coParentUpdated, setCoParentUpdated] = useState(0);
  const [pendingInvitationCount, setPendingInvitationCount] = useState(0);
  const [hasActiveCoParents, setHasActiveCoParents] = useState(false);

  // showActiveTab: whether to show the "Active Co-Parents" tab.
  // True for premium users and for non-premium users who accepted an invitation.
  const showActiveTab = isPremium || hasActiveCoParents;

  useEffect(() => {
    if (!user?.uid) return;
    let cancelled = false;
    getCoParents(user.uid)
      .then(coParents => { if (!cancelled) setHasActiveCoParents(coParents.length > 0); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user?.uid, coParentUpdated]);

  const handleInvitationUpdate = () => {
    setCoParentUpdated(prev => prev + 1);
  };

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', px: { xs: 2, sm: 3 }, py: 2 }}>
      <PageHeader
        title={t('coparent.title')}
        icon={<PeopleAltIcon />}
        subtitle={t('coparent.subtitle')}
      />

      {/* Upgrade gate — non-premium users only */}
      {!isPremium && (
        <Paper sx={{
          borderRadius: '16px',
          p: { xs: 2, sm: 3 },
          mb: 2,
          border: '1px solid',
          borderColor: 'primary.main',
          background: alpha(theme.palette.primary.main, isDarkMode ? 0.08 : 0.04),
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

      {/* Tabs view: premium users + non-premium users who have accepted an invitation */}
      {showActiveTab ? (
        <Paper sx={{ borderRadius: 2 }}>
          <Tabs
            value={tabValue}
            onChange={(_e, v) => setTabValue(v)}
            indicatorColor="primary"
            textColor="primary"
            centered
            aria-label="co-parent management tabs"
            sx={{ '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0' } }}
          >
            <Tab
              label={
                <Stack direction="row" spacing={1} alignItems="center">
                  <CheckCircleIcon sx={{ fontSize: 20 }} />
                  <span>{t('coparent.activeTab')}</span>
                </Stack>
              }
            />
            <Tab
              label={
                <Stack direction="row" spacing={1} alignItems="center">
                  <SyncIcon sx={{ fontSize: 20 }} />
                  <span>
                    {pendingInvitationCount > 0
                      ? `${t('coparent.awaitingReply')} (${pendingInvitationCount})`
                      : t('coparent.awaitingReply')}
                  </span>
                  {pendingInvitationCount > 0 && (
                    <Chip
                      label="!"
                      size="small"
                      color="warning"
                      sx={{ minWidth: 20, height: 20, fontSize: '0.75rem', fontWeight: 'bold' }}
                    />
                  )}
                </Stack>
              }
            />
          </Tabs>

          <TabPanel value={tabValue} index={0}>
            <Box sx={{ p: { xs: 2, sm: 3 } }}>
              <CoParentList
                key={`coparent-list-${coParentUpdated}`}
                onCoParentUpdate={() => setCoParentUpdated(prev => prev + 1)}
              />
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <CoParentInvitations
              onCoParentUpdate={handleInvitationUpdate}
              onPendingInvitationsChange={setPendingInvitationCount}
            />
          </TabPanel>
        </Paper>
      ) : (
        /* Direct view: non-premium users with no active co-parents — show invitations only */
        <CoParentInvitations
          onCoParentUpdate={handleInvitationUpdate}
          onPendingInvitationsChange={setPendingInvitationCount}
        />
      )}
    </Box>
  );
}
