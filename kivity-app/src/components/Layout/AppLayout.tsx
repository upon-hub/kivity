import React, { useState, useCallback, useEffect } from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Button,
  useTheme,
  useMediaQuery,
  Tab,
  Tabs,
  Avatar,
  Menu,
  MenuItem,
  Tooltip,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  Fab,
  InputBase,
  alpha,
  Fade,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Person as PersonIcon,
  ChildCare as ChildCareIcon,
  CalendarMonth as CalendarMonthIcon,
  Sports as SportsIcon,
  Settings as SettingsIcon,
  Info as InfoIcon,
  Logout as LogoutIcon,
  Add as AddIcon,
  Search as SearchIcon,
  Close as CloseIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  ShoppingCart as ShoppingCartIcon,
  MoreHoriz as MoreHorizIcon,
  Chat as ChatIcon,
  WorkspacePremium as WorkspacePremiumIcon,
  CardGiftcard as CardGiftcardIcon,
} from '@mui/icons-material';
import { App as CapacitorApp } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '../../contexts/AuthContext';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';
import Footer from './Footer';
import Logo from '../Logo';
import OfflineIndicator from '../OfflineIndicator';
import { useLanguage } from '../../contexts/LanguageContext';
import { hasFamilyPlusAccess, hasFamilyAccess } from '../../utils/tierUtils';

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { logout, isAdmin, user, userProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [moreMenuAnchor, setMoreMenuAnchor] = useState<null | HTMLElement>(null);
  const [desktopMoreAnchor, setDesktopMoreAnchor] = useState<null | HTMLElement>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [bottomNavValue, setBottomNavValue] = useState('/dashboard');
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  // Handle Keyboard events
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const setupKeyboard = async () => {
      try {
        await Keyboard.addListener('keyboardWillShow', () => setIsKeyboardOpen(true));
        await Keyboard.addListener('keyboardWillHide', () => setIsKeyboardOpen(false));
      } catch (error) {
        console.warn('Keyboard plugin not available:', error);
      }
    };

    setupKeyboard();

    return () => {
      try {
        Keyboard.removeAllListeners();
      } catch (e) { console.warn('Error removing keyboard listeners', e); }
    };
  }, []);

  // Handle Android Hardware Back Button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const isAndroid = /Android/i.test(navigator.userAgent);

    if (isAndroid) {
      const setupListener = async () => {
        try {
          const listener = await CapacitorApp.addListener('backButton', ({ canGoBack }) => {
            if (location.pathname !== '/dashboard' && location.pathname !== '/') {
              navigate(-1);
            } else {
              CapacitorApp.exitApp();
            }
          });
          return listener;
        } catch (error) {
          console.warn('App plugin not available:', error);
          return { remove: () => { } };
        }
      };

      const listenerPromise = setupListener();

      return () => {
        listenerPromise.then(l => l.remove());
      };
    }
  }, [location.pathname, navigate]);

  // Close user menu when location changes
  useEffect(() => {
    setAnchorEl(null);
  }, [location.pathname]);

  // Sync bottom navigation with current route
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) setBottomNavValue('/dashboard');
    else if (path.startsWith('/children')) setBottomNavValue('/children');
    else if (path.startsWith('/activities')) setBottomNavValue('/activities');
    else if (path.startsWith('/calendar')) setBottomNavValue('/calendar');
    else if (path.startsWith('/chores')) setBottomNavValue('/chores');
    else if (path.startsWith('/tasks')) setBottomNavValue('/tasks');
    else if (path.startsWith('/grocery')) setBottomNavValue('/grocery');
    else if (path.startsWith('/co-parent-management')) setBottomNavValue('/co-parent-management');
  }, [location.pathname]);

  // Search handlers
  const handleSearchOpen = useCallback(() => {
    setSearchOpen(true);
  }, []);

  const handleSearchClose = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery('');
  }, []);

  const handleSearchSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/activities?search=${encodeURIComponent(searchQuery.trim())}`);
      handleSearchClose();
    }
  }, [searchQuery, navigate, handleSearchClose]);

  // Quick add handler
  const handleQuickAdd = useCallback(() => {
    navigate('/activities?action=add');
  }, [navigate]);

  // Bottom navigation handler
  const handleBottomNavChange = useCallback((_event: React.SyntheticEvent, newValue: string) => {
    setBottomNavValue(newValue);
    navigate(newValue);
  }, [navigate]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        setSearchQuery('');
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'n' && !searchOpen) {
        const activeElement = document.activeElement;
        if (activeElement?.tagName !== 'INPUT' && activeElement?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          handleQuickAdd();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen, handleQuickAdd]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  }, [logout, navigate]);

  // Desktop tab nav: only return a value for the 6 main tabs to avoid MUI unmatched-value warning
  const getTabValue = (): string | false => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) return '/dashboard';
    if (path.startsWith('/children')) return '/children';
    if (path.startsWith('/activities')) return '/activities';
    if (path.startsWith('/calendar')) return '/calendar';
    if (path.startsWith('/tasks')) return '/tasks';
    if (path.startsWith('/co-parent-management')) return '/co-parent-management';
    return false;
  };

  const handleTabChange = useCallback((_event: React.SyntheticEvent, newPath: string) => {
    setAnchorEl(null);
    navigate(newPath);
  }, [navigate]);

  const handleOpenUserMenu = useCallback((event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
  }, []);

  const handleCloseUserMenu = useCallback(() => {
    setAnchorEl(null);
  }, []);

  const handleProfileClick = useCallback(() => {
    setAnchorEl(null);
    setTimeout(() => { navigate('/profile'); }, 100);
  }, [navigate]);

  const handleSettingsClick = useCallback(() => {
    setAnchorEl(null);
    setTimeout(() => { navigate('/settings'); }, 100);
  }, [navigate]);

  const handleReferralClick = useCallback(() => {
    setAnchorEl(null);
    setTimeout(() => { navigate('/referral'); }, 100);
  }, [navigate]);

  const handleAboutClick = useCallback(() => {
    setAnchorEl(null);
    setTimeout(() => { navigate('/about'); }, 100);
  }, [navigate]);

  const handleLogoutClick = useCallback(() => {
    setAnchorEl(null);
    setTimeout(() => { handleLogout(); }, 100);
  }, [handleLogout]);

  const displayName = userProfile?.displayName || user?.displayName || '';
  const email = user?.email || '';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <CssBaseline />
      <OfflineIndicator />
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: '100%',
          ml: 0,
          display: 'flex',
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: theme.palette.background.paper,
          backgroundImage: 'none',
          borderBottom: `1px solid ${theme.palette.divider}`,
          boxShadow: isDarkMode
            ? '0 1px 12px rgba(0,0,0,0.4)'
            : '0 1px 8px rgba(0,0,0,0.06)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        <Toolbar>
          {/* Logo */}
          <Box sx={{ display: 'flex', alignItems: 'center', mr: 2, flexShrink: 0 }}>
            <RouterLink to="/" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center' }}>
              <Logo variant="large" showText={true} />
            </RouterLink>
          </Box>

          {/* Desktop nav tabs — visible on md+ */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, flexGrow: 1, alignItems: 'center' }}>
            <Tabs
              value={getTabValue()}
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ flex: 1 }}
            >
              <Tab
                label={t('nav.dashboard')}
                value="/dashboard"
                icon={<DashboardIcon />}
                iconPosition="start"
                sx={{ minHeight: 48 }}
              />
              <Tab
                label={t('nav.children')}
                value="/children"
                icon={<ChildCareIcon />}
                iconPosition="start"
                sx={{ minHeight: 48 }}
              />
              <Tab
                label={t('nav.activities')}
                value="/activities"
                icon={<SportsIcon />}
                iconPosition="start"
                sx={{ minHeight: 48 }}
              />
              <Tab
                label={t('nav.calendar')}
                value="/calendar"
                icon={<CalendarMonthIcon />}
                iconPosition="start"
                sx={{ minHeight: 48 }}
              />
              <Tab
                label={t('nav.tasks') || 'Tasks'}
                value="/tasks"
                icon={<CheckCircleIcon />}
                iconPosition="start"
                sx={{ minHeight: 48 }}
              />
              <Tab
                label={t('nav.coparents') || 'Co-Parents'}
                value="/co-parent-management"
                icon={<PersonIcon />}
                iconPosition="start"
                sx={{ minHeight: 48 }}
              />
            </Tabs>
            <Button
              endIcon={<MoreHorizIcon />}
              onClick={(e) => setDesktopMoreAnchor(e.currentTarget)}
              sx={{ ml: 1, flexShrink: 0 }}
            >
              {t('nav.more')}
            </Button>
          </Box>

          {/* Mobile spacer — pushes right controls to the edge on small screens */}
          <Box sx={{ flexGrow: 1, display: { xs: 'flex', md: 'none' } }} />

          {/* Right controls */}
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
            <Tooltip title={t('layout.searchTooltip')}>
              <IconButton
                onClick={handleSearchOpen}
                sx={{
                  color: theme.palette.text.secondary,
                  '&:hover': {
                    color: theme.palette.primary.main,
                    backgroundColor: alpha(theme.palette.primary.main, 0.1),
                  }
                }}
              >
                <SearchIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title={t('layout.darkModeToggle')}>
              <ThemeToggle />
            </Tooltip>

            <LanguageToggle />

            <Tooltip title={t('layout.accountSettings')}>
              <IconButton onClick={handleOpenUserMenu} sx={{ p: 0, ml: 1 }}>
                <Avatar alt={user?.displayName || 'User'} src={userProfile?.photoURL || user?.photoURL || ''}>
                  {!(userProfile?.photoURL || user?.photoURL) && (user?.displayName?.[0] || user?.email?.[0].toUpperCase() || 'U')}
                </Avatar>
              </IconButton>
            </Tooltip>
          </Box>

          {/* User account menu */}
          <Menu
            sx={{ mt: '45px' }}
            id="menu-appbar"
            anchorEl={anchorEl}
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            open={Boolean(anchorEl)}
            onClose={handleCloseUserMenu}
            disableScrollLock
            transitionDuration={200}
            slotProps={{
              paper: {
                elevation: 3,
                sx: {
                  overflow: 'visible',
                  filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.12))',
                  mt: 1.5,
                  '& .MuiAvatar-root': {
                    width: 32,
                    height: 32,
                    ml: -0.5,
                    mr: 1,
                  },
                  '&:before': {
                    content: '""',
                    display: 'block',
                    position: 'absolute',
                    top: 0,
                    right: 14,
                    width: 10,
                    height: 10,
                    bgcolor: 'background.paper',
                    transform: 'translateY(-50%) rotate(45deg)',
                    zIndex: 0,
                  },
                },
              },
            }}
            BackdropProps={{
              sx: {
                backgroundColor: 'transparent',
              },
              onClick: handleCloseUserMenu,
            }}
          >
            {/* User identity header — non-clickable */}
            <Box sx={{ px: 2, py: 1, pointerEvents: 'none' }}>
              {displayName && (
                <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                  {displayName}
                </Typography>
              )}
              {email && (
                <Typography
                  variant="caption"
                  sx={{ color: theme.palette.text.secondary, display: 'block', lineHeight: 1.4 }}
                >
                  {email}
                </Typography>
              )}
            </Box>
            <Divider />
            <MenuItem onClick={handleProfileClick}>
              <ListItemIcon>
                <PersonIcon fontSize="small" />
              </ListItemIcon>
              <Typography textAlign="center">{t('nav.profile')}</Typography>
            </MenuItem>
            <MenuItem onClick={handleSettingsClick}>
              <ListItemIcon>
                <SettingsIcon fontSize="small" />
              </ListItemIcon>
              <Typography textAlign="center">{t('nav.settings')}</Typography>
            </MenuItem>
            <MenuItem onClick={handleAboutClick}>
              <ListItemIcon>
                <InfoIcon fontSize="small" />
              </ListItemIcon>
              <Typography textAlign="center">{t('nav.about')}</Typography>
            </MenuItem>
            <MenuItem onClick={handleReferralClick}>
              <ListItemIcon>
                <CardGiftcardIcon fontSize="small" />
              </ListItemIcon>
              <Typography textAlign="center">Refer a Friend</Typography>
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogoutClick}>
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              <Typography textAlign="center">{t('nav.logout')}</Typography>
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Desktop "More" dropdown menu */}
      <Menu
        anchorEl={desktopMoreAnchor}
        open={Boolean(desktopMoreAnchor)}
        onClose={() => setDesktopMoreAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        disableScrollLock
        slotProps={{
          paper: {
            elevation: 3,
            sx: {
              borderRadius: '12px',
              minWidth: 180,
              py: 1,
            },
          },
        }}
      >
        {hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium) && (
          <MenuItem onClick={() => { setDesktopMoreAnchor(null); navigate('/chores'); }}>
            <ListItemIcon><AssignmentIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t('nav.chores') || 'Chores'}</ListItemText>
          </MenuItem>
        )}
        {hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium) && (
          <MenuItem onClick={() => { setDesktopMoreAnchor(null); navigate('/messages'); }}>
            <ListItemIcon><ChatIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t('nav.messages') || 'Messages'}</ListItemText>
          </MenuItem>
        )}
        {hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium) && (
          <MenuItem onClick={() => { setDesktopMoreAnchor(null); navigate('/grocery'); }}>
            <ListItemIcon><ShoppingCartIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t('nav.grocery') || 'Grocery'}</ListItemText>
          </MenuItem>
        )}
        {!hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium) && (
          <MenuItem onClick={() => { setDesktopMoreAnchor(null); navigate('/premium-upgrade'); }}>
            <ListItemIcon><WorkspacePremiumIcon fontSize="small" color="secondary" /></ListItemIcon>
            <ListItemText>
              {hasFamilyAccess(userProfile?.tier, userProfile?.isPremium) ? 'Upgrade to Family+' : t('nav.premium')}
            </ListItemText>
          </MenuItem>
        )}
        {isAdmin && (
          <MenuItem onClick={() => { setDesktopMoreAnchor(null); navigate('/admin'); }}>
            <ListItemIcon><SettingsIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t('nav.adminPanel')}</ListItemText>
          </MenuItem>
        )}
      </Menu>

      {/* Main content — full width, no sidebar offset */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 0.5, sm: 1, md: 1.5 },
          width: '100%',
          ml: 0,
          mt: { xs: '56px', sm: '64px' },
          backgroundColor: isDarkMode ? '#0f172a' : theme.palette.background.default,
          backgroundImage: isDarkMode
            ? 'radial-gradient(circle at top right, rgba(6,182,212,0.1), transparent 400px), radial-gradient(circle at bottom left, rgba(236,72,153,0.1), transparent 400px)'
            : 'none',
          minHeight: '100vh',
          ...(isSmallScreen && {
            p: 1,
            pb: 'calc(56px + env(safe-area-inset-bottom) + 8px)',
          }),
        }}
      >
        {children}
      </Box>

      {/* Footer — hidden on small screens where bottom nav is shown */}
      {!isSmallScreen && <Footer />}

      {/* Global Search Overlay */}
      <Fade in={searchOpen}>
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: alpha(theme.palette.background.default, 0.95),
            zIndex: theme.zIndex.modal + 1,
            display: searchOpen ? 'flex' : 'none',
            flexDirection: 'column',
            alignItems: 'center',
            pt: { xs: 8, sm: 10 },
          }}
          onClick={handleSearchClose}
        >
          <Paper
            component="form"
            onSubmit={handleSearchSubmit}
            onClick={(e) => e.stopPropagation()}
            sx={{
              p: '4px 8px',
              display: 'flex',
              alignItems: 'center',
              width: { xs: '90%', sm: '600px', md: '700px' },
              borderRadius: '16px',
              boxShadow: theme.shadows[8],
              backgroundColor: theme.palette.background.paper,
            }}
          >
            <SearchIcon sx={{ color: theme.palette.text.secondary, ml: 1 }} />
            <InputBase
              sx={{
                ml: 2,
                flex: 1,
                fontSize: { xs: '1rem', sm: '1.2rem' },
                '& input': {
                  padding: '12px 0',
                }
              }}
              placeholder={t('layout.searchPlaceholder')}
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Typography
              variant="caption"
              sx={{
                px: 1,
                py: 0.5,
                borderRadius: 1,
                backgroundColor: alpha(theme.palette.text.secondary, 0.1),
                color: theme.palette.text.secondary,
                display: { xs: 'none', sm: 'block' },
                mr: 1,
              }}
            >
              {t('layout.searchHint')}
            </Typography>
            <IconButton onClick={handleSearchClose} size="small">
              <CloseIcon />
            </IconButton>
          </Paper>
          <Typography
            variant="body2"
            sx={{
              mt: 2,
              color: theme.palette.text.secondary,
              textAlign: 'center',
              width: '100%',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            {t('layout.searchHelp')}
          </Typography>
        </Box>
      </Fade>

      {/* Mobile Bottom Navigation Bar - Hide when keyboard is open */}
      {isSmallScreen && !isKeyboardOpen && (
        <Paper
          sx={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: theme.zIndex.appBar,
            borderTop: `1px solid ${theme.palette.divider}`,
            backgroundColor: theme.palette.background.paper,
            pb: 'env(safe-area-inset-bottom)',
          }}
          elevation={8}
        >
          <BottomNavigation
            value={['/dashboard', '/children', '/activities', '/calendar'].includes(bottomNavValue) ? bottomNavValue : 'more'}
            onChange={(event, newValue) => {
              if (newValue === 'more') return;
              handleBottomNavChange(event, newValue);
            }}
            showLabels
            sx={{
              height: 56,
              '& .MuiBottomNavigationAction-root': {
                minWidth: 'auto',
                padding: '6px 0',
                color: theme.palette.text.secondary,
                '&.Mui-selected': {
                  color: theme.palette.primary.main,
                  backgroundColor: alpha(theme.palette.primary.main, 0.08),
                  borderRadius: '8px',
                },
              },
              '& .MuiBottomNavigationAction-label': {
                fontSize: '0.75rem',
                '&.Mui-selected': {
                  fontSize: '0.8rem',
                },
              },
            }}
          >
            <BottomNavigationAction
              label={t('nav.dashboard')}
              value="/dashboard"
              icon={<DashboardIcon />}
            />
            <BottomNavigationAction
              label={t('nav.children')}
              value="/children"
              icon={<ChildCareIcon />}
            />
            <BottomNavigationAction
              label={t('nav.activities')}
              value="/activities"
              icon={<SportsIcon />}
            />
            <BottomNavigationAction
              label={t('nav.calendar')}
              value="/calendar"
              icon={<CalendarMonthIcon />}
            />
            <BottomNavigationAction
              label={t('nav.more')}
              value="more"
              icon={<MoreHorizIcon />}
              onClick={(e) => setMoreMenuAnchor(e.currentTarget)}
            />
          </BottomNavigation>
        </Paper>
      )}

      {/* "More" popup menu for mobile bottom nav */}
      <Menu
        anchorEl={moreMenuAnchor}
        open={Boolean(moreMenuAnchor)}
        onClose={() => setMoreMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        disableScrollLock
        slotProps={{
          paper: {
            elevation: 8,
            sx: {
              borderRadius: '16px',
              minWidth: 200,
              py: 1,
              mb: 1,
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
            },
          },
        }}
      >
        {[
          ...(hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium)
            ? [
                { text: t('nav.chores'), icon: <AssignmentIcon />, path: '/chores' },
                { text: t('nav.messages') || 'Messages', icon: <ChatIcon />, path: '/messages' },
                { text: t('nav.grocery'), icon: <ShoppingCartIcon />, path: '/grocery' },
              ]
            : []),
          { text: t('nav.tasks'), icon: <CheckCircleIcon />, path: '/tasks' },
          { text: t('nav.coparents'), icon: <PersonIcon />, path: '/co-parent-management' },
          { text: t('nav.settings'), icon: <SettingsIcon />, path: '/settings' },
          ...(!hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium)
            ? [{
                text: hasFamilyAccess(userProfile?.tier, userProfile?.isPremium)
                  ? 'Upgrade to Family+'
                  : t('nav.premium'),
                icon: <WorkspacePremiumIcon />,
                path: '/premium-upgrade',
              }]
            : []),
        ].map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <MenuItem
              key={item.path}
              onClick={() => {
                setMoreMenuAnchor(null);
                navigate(item.path);
              }}
              sx={{
                borderRadius: '8px',
                mx: 1,
                mb: 0.5,
                backgroundColor: isActive ? alpha(theme.palette.primary.main, 0.1) : 'transparent',
                '&:hover': {
                  backgroundColor: alpha(theme.palette.primary.main, 0.08),
                },
              }}
            >
              <ListItemIcon sx={{ color: isActive ? theme.palette.primary.main : theme.palette.text.secondary }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.text}
                primaryTypographyProps={{
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
                  fontSize: '0.9rem',
                }}
              />
            </MenuItem>
          );
        })}
      </Menu>

      {/* Floating Action Button for Quick Add */}
      {isSmallScreen && !location.pathname.startsWith('/calendar') && (
        <Fab
          color="primary"
          aria-label="quick add activity"
          onClick={handleQuickAdd}
          sx={{
            position: 'fixed',
            bottom: { xs: 'calc(64px + env(safe-area-inset-bottom))', sm: 80 },
            right: 16,
            zIndex: theme.zIndex.speedDial,
            boxShadow: theme.shadows[6],
          }}
        >
          <AddIcon />
        </Fab>
      )}
    </Box>
  );
};

export default AppLayout;
