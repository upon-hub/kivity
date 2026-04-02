import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Chip,
  Snackbar,
  Alert,
  useTheme,
  useMediaQuery,
  CircularProgress,
  Stack,
  Tooltip,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Person as PersonIcon,
  Edit as EditIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import {
  getCoParents,
  removeCoParent,
  getSharedChildren,
  updateSharedChildren
} from '../../services/coParentService';
import { getChildProfiles } from '../../services/childProfileService';
import { UserProfile } from '../../types/user';
import { ChildProfile } from '../../types/child';
import { CoParent, CoParentEntry } from '../../types/coParent';
import { getUserProfile } from '../../services/userService';
import { useLanguage } from '../../contexts/LanguageContext';

interface CoParentListProps {
  onCoParentUpdate?: () => void;
  refreshTrigger?: number;
}

/**
 * Returns a human-readable relative time string.
 */
function getRelativeTime(dateStr: string | undefined, t: (key: string) => string): string {
  if (!dateStr) return 'Unknown';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 'Unknown';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMinutes < 60) return t('coparent.justNow');
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
}

/**
 * Returns true if lastLoginAt is within the last 24 hours.
 */
function isRecentlyActive(lastLoginAt: string | undefined): boolean {
  if (!lastLoginAt) return false;
  const date = new Date(lastLoginAt);
  if (isNaN(date.getTime())) return false;
  return (new Date().getTime() - date.getTime()) < 86400000;
}

interface CoParentWithActivity extends CoParent {
  lastLoginAt?: string;
}

const CoParentList = React.memo<CoParentListProps>(({ onCoParentUpdate, refreshTrigger }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, refreshUserData } = useAuth();
  const { t } = useLanguage();
  const [coParents, setCoParents] = useState<CoParentWithActivity[]>([]);
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [selectedCoParent, setSelectedCoParent] = useState<{
    userId: string;
    name: string;
  } | null>(null);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [selectedChildren, setSelectedChildren] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  useEffect(() => {
    if (user) {
      fetchCoParents();
      fetchChildren();
    }
  }, [user]);

  useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0) {
      fetchCoParents();
      fetchChildren();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger]);

  const fetchCoParents = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const coParentsList = await getCoParents(user.uid);

      const validatedCoParents = coParentsList.map((coParent: CoParent) => ({
        ...coParent,
        sharedChildren: Array.isArray(coParent.sharedChildren) ? coParent.sharedChildren : []
      }));

      // Enrich each co-parent with lastLoginAt from their user profile
      const enriched: CoParentWithActivity[] = await Promise.all(
        validatedCoParents.map(async (cp) => {
          try {
            const profile = await getUserProfile(cp.userId);
            return { ...cp, lastLoginAt: profile?.lastLoginAt };
          } catch {
            return { ...cp, lastLoginAt: undefined };
          }
        })
      );

      setCoParents(enriched);
      setLoading(false);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : t('coparent.list.errorLoading');
      setSnackbar({ open: true, message: msg, severity: 'error' });
      setLoading(false);
    }
  };

  const fetchChildren = async () => {
    if (!user) return;
    try {
      const childrenData = await getChildProfiles(user.uid);
      setChildren(childrenData);
    } catch (error: unknown) {
      // Non-fatal
    }
  };

  const handleRefresh = async () => {
    await fetchCoParents();
    await fetchChildren();
  };

  const handleRemoveCoParent = async () => {
    if (!user || !selectedCoParent) return;

    setLoading(true);
    try {
      await removeCoParent(user.uid, selectedCoParent.userId);

      setSnackbar({
        open: true,
        message: `${t('coparent.list.successRemoved')} ${selectedCoParent.name}`,
        severity: 'success'
      });

      await fetchCoParents();

      if (onCoParentUpdate) {
        onCoParentUpdate();
      }

      setOpenDeleteDialog(false);
      setSelectedCoParent(null);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : t('coparent.list.errorRemoving');
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleEditSharedChildren = async () => {
    if (!user || !selectedCoParent) return;

    setLoading(true);
    try {
      await updateSharedChildren(user.uid, selectedCoParent.userId, selectedChildren);

      setSnackbar({ open: true, message: t('coparent.list.successUpdated'), severity: 'success' });

      await fetchCoParents();

      setOpenEditDialog(false);
      setSelectedCoParent(null);
      setSelectedChildren([]);

      if (onCoParentUpdate) {
        onCoParentUpdate();
      }
    } catch (error: unknown) {
      setSnackbar({ open: true, message: t('coparent.list.errorUpdating'), severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'row', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
          gap: 1
        }}>
          <Typography variant={isMobile ? "subtitle1" : "h6"} sx={{ fontWeight: 'bold' }}>
            {t('coparent.list.title')}
          </Typography>

          <Box>
            <IconButton
              color="primary"
              onClick={handleRefresh}
              disabled={loading}
              title={t('coparent.list.refreshButton')}
              size={isMobile ? 'small' : 'medium'}
            >
              <RefreshIcon />
            </IconButton>
          </Box>
        </Box>

        {coParents && coParents.length > 0 ? (
          <List>
            {coParents.map((coParent) => {
              const active = isRecentlyActive(coParent.lastLoginAt);
              const relativeTime = getRelativeTime(coParent.lastLoginAt, t);

              // Resolve shared children with name and colorCode
              const resolvedSharedChildren = (coParent.sharedChildren || [])
                .map(childId => {
                  const child = children.find(c => c.id === childId);
                  return child && child.name && child.name !== 'Child'
                    ? { id: childId, name: child.name, colorCode: child.colorCode || '#1976d2' }
                    : null;
                })
                .filter((c): c is { id: string; name: string; colorCode: string } => c !== null);

              return (
                <ListItem
                  key={coParent.userId}
                  secondaryAction={
                    <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 1 }, flexWrap: 'nowrap' }}>
                      <IconButton
                        edge="end"
                        aria-label="edit"
                        onClick={() => openEdit(coParent)}
                        size={isMobile ? 'small' : 'medium'}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        edge="end"
                        aria-label="delete"
                        onClick={() => openDelete(coParent)}
                        size={isMobile ? 'small' : 'medium'}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Box>
                  }
                  sx={{
                    mb: 1,
                    bgcolor: 'background.paper',
                    borderRadius: 1,
                    boxShadow: 1,
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    py: { xs: 1.5, sm: 1 },
                    px: { xs: 1.5, sm: 2 }
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', width: '100%', pr: { xs: 8, sm: 10 } }}>
                    {/* Active status dot */}
                    <Tooltip title={active ? t('coparent.activeRecently') : t('coparent.notRecentlyActive')} arrow>
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          bgcolor: active ? 'success.main' : 'grey.400',
                          mt: 1,
                          mr: 1.5,
                          flexShrink: 0,
                        }}
                      />
                    </Tooltip>

                    <PersonIcon sx={{ mr: 1.5, color: 'primary.main', mt: 0.5, flexShrink: 0 }} />

                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="subtitle1" fontWeight="bold" noWrap>
                        {coParent.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" noWrap>
                        {coParent.email}
                      </Typography>

                      {/* Shared children — colored circular avatar chips */}
                      {resolvedSharedChildren.length > 0 ? (
                        <Box sx={{ mt: 0.75 }}>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5, mb: 0.25 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
                              {t('coparent.sharing')}
                            </Typography>
                            {resolvedSharedChildren.map(child => (
                              <Tooltip key={child.id} title={child.name} arrow>
                                <Box
                                  sx={{
                                    width: 24,
                                    height: 24,
                                    borderRadius: '50%',
                                    bgcolor: child.colorCode,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.65rem',
                                    fontWeight: 700,
                                    color: 'white',
                                    flexShrink: 0,
                                    mr: '4px',
                                  }}
                                >
                                  {child.name.charAt(0).toUpperCase()}
                                </Box>
                              </Tooltip>
                            ))}
                          </Box>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontStyle: 'italic' }}>
                            {t('coparent.sharingDesc')}
                          </Typography>
                        </Box>
                      ) : (
                        <Box sx={{ mt: 0.75 }}>
                          {coParent.sharedChildren && coParent.sharedChildren.length > 0 ? (
                            <Box>
                              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5, mb: 0.25 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
                                  {t('coparent.sharing')}
                                </Typography>
                                {coParent.sharedChildren.map((childId, idx) => (
                                  <Tooltip key={childId} title={childId} arrow>
                                    <Box
                                      sx={{
                                        width: 24,
                                        height: 24,
                                        borderRadius: '50%',
                                        bgcolor: '#1976d2',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '0.65rem',
                                        fontWeight: 700,
                                        color: 'white',
                                        flexShrink: 0,
                                        mr: '4px',
                                      }}
                                    >
                                      {String(idx + 1)}
                                    </Box>
                                  </Tooltip>
                                ))}
                              </Box>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontStyle: 'italic' }}>
                                {t('coparent.sharingDesc')}
                              </Typography>
                            </Box>
                          ) : (
                            <Typography variant="body2" color="text.secondary">
                              {t('coparent.list.noSharedChildren')}
                            </Typography>
                          )}
                        </Box>
                      )}

                      {/* Last active indicator */}
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        Last active: {relativeTime}
                      </Typography>
                    </Box>
                  </Box>
                </ListItem>
              );
            })}
          </List>
        ) : (
          <Typography color="textSecondary">
            No co-parents yet. Invite the other parent to start sharing your child's schedule together.
          </Typography>
        )}
      </Paper>

      {/* Edit Dialog */}
      <Dialog open={openEditDialog} onClose={handleCloseEdit} disableScrollLock>
        <DialogTitle>{t('coparent.list.editTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {`${t('coparent.list.editDesc')} ${selectedCoParent?.name}:`}
          </DialogContentText>
          <Box sx={{ mt: 2 }}>
            {children.length > 0 ? (
              children.map((child) => (
                <Box
                  key={child.id}
                  sx={{ display: 'flex', alignItems: 'center', mb: 1 }}
                >
                  <Chip
                    label={child.name}
                    onClick={() => handleToggleChild(child.id || '')}
                    sx={{
                      bgcolor: selectedChildren.includes(child.id || '')
                        ? child.colorCode || '#2196f3'
                        : 'grey.300',
                      color: selectedChildren.includes(child.id || '') ? 'white' : 'text.primary',
                      cursor: 'pointer',
                      '&:hover': { opacity: 0.8 },
                    }}
                  />
                </Box>
              ))
            ) : (
              <Typography>{t('coparent.list.noChildren')}</Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: { xs: 1, sm: 0 },
          px: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 2 }
        }}>
          <Button onClick={handleCloseEdit} fullWidth={isMobile}>
            {t('coparent.list.cancelButton')}
          </Button>
          <Button
            onClick={handleEditSharedChildren}
            color="primary"
            variant="contained"
            disabled={loading}
            fullWidth={isMobile}
          >
            {t('coparent.list.saveButton')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onClose={handleCloseDelete} disableScrollLock>
        <DialogTitle>{t('coparent.list.removeTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {`${t('coparent.list.removeConfirm')} ${selectedCoParent?.name}?`}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: { xs: 1, sm: 0 },
          px: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 2 }
        }}>
          <Button onClick={handleCloseDelete} fullWidth={isMobile}>
            {t('coparent.list.cancelButton')}
          </Button>
          <Button
            onClick={handleRemoveCoParent}
            color="error"
            variant="contained"
            disabled={loading}
            fullWidth={isMobile}
          >
            {t('coparent.list.removeButton')}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );

  // Helper functions
  function openEdit(coParent: CoParentWithActivity) {
    setSelectedCoParent({ userId: coParent.userId, name: coParent.name });
    setSelectedChildren(coParent.sharedChildren || []);
    setOpenEditDialog(true);
  }

  function openDelete(coParent: CoParentWithActivity) {
    setSelectedCoParent({ userId: coParent.userId, name: coParent.name });
    setOpenDeleteDialog(true);
  }

  function handleCloseEdit() {
    setOpenEditDialog(false);
    setSelectedCoParent(null);
    setSelectedChildren([]);
  }

  function handleCloseDelete() {
    setOpenDeleteDialog(false);
    setSelectedCoParent(null);
  }

  function handleCloseSnackbar(event?: React.SyntheticEvent | Event, reason?: string) {
    if (reason === 'clickaway') return;
    setSnackbar({ ...snackbar, open: false });
  }

  function handleToggleChild(childId: string) {
    if (selectedChildren.includes(childId)) {
      setSelectedChildren(selectedChildren.filter(id => id !== childId));
    } else {
      setSelectedChildren([...selectedChildren, childId]);
    }
  }
});

CoParentList.displayName = 'CoParentList';

export default CoParentList;
