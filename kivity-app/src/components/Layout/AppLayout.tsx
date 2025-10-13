import React, { useState, useCallback, memo, useEffect } from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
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
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Person as PersonIcon,
  ChildCare as ChildCareIcon,
  Event as EventIcon,
  CalendarMonth as CalendarIcon,
  Sports as SportsIcon,
  Settings as SettingsIcon,
  Info as InfoIcon,
  Notifications as NotificationsIcon,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import UserAvatar from './UserAvatar';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';
import Footer from './Footer';
import Logo from '../Logo';
import { useLanguage } from '../../contexts/LanguageContext';

const drawerWidth = 240;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout, isAdmin, user, userProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  // Close menu when location changes
  useEffect(() => {
    setAnchorEl(null);
  }, [location.pathname]);

  const handleDrawerToggle = useCallback(() => {
    setMobileOpen(!mobileOpen);
  }, [mobileOpen]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  }, [logout, navigate]);

  const handleTabChange = useCallback((_event: React.SyntheticEvent, newPath: string) => {
    console.log('Navigating to path:', newPath);
    navigate(newPath);
  }, [navigate]);

  // Get current tab value from location
  const getCurrentTab = () => {
    const path = location.pathname;
    console.log('Current path:', path);
    if (path.startsWith('/dashboard')) return '/dashboard';
    if (path.startsWith('/children')) return '/children';
    if (path.startsWith('/activities')) return '/activities';
    if (path.startsWith('/calendar')) return '/calendar';
    if (path.startsWith('/co-parent-management')) return '/co-parent-management';
    if (path.startsWith('/profile')) return '/profile';
    if (path.startsWith('/settings')) return '/settings';
    if (path.startsWith('/about')) return '/about';
    if (path.startsWith('/admin-tools')) return '/admin-tools';
    if (path.startsWith('/admin-panel')) return '/admin-panel';
    if (path.startsWith('/admin-portal')) return '/admin-portal';
    return false;
  };

  const handleNavClick = useCallback((path: string) => {
    console.log('Clicked navigation item:', path);
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  }, [navigate, isMobile]);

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
    navigate('/profile');
  }, [navigate]);

  const handleSettingsClick = useCallback(() => {
    setAnchorEl(null);
    navigate('/settings');
  }, [navigate]);

  const handleAboutClick = useCallback(() => {
    setAnchorEl(null);
    navigate('/about');
  }, [navigate]);

  const handleLogoutClick = useCallback(() => {
    setAnchorEl(null);
    handleLogout();
  }, [handleLogout]);

  const navigationItems = [
    { text: t('nav.dashboard'), icon: <DashboardIcon />, path: '/dashboard' },
    { text: t('nav.children'), icon: <ChildCareIcon />, path: '/children' },
    { text: t('nav.activities'), icon: <SportsIcon />, path: '/activities' },
    { text: t('nav.calendar'), icon: <CalendarIcon />, path: '/calendar' },
    { text: t('nav.coparents'), icon: <PersonIcon />, path: '/co-parent-management' },
    { text: t('nav.settings'), icon: <SettingsIcon />, path: '/settings' },
  ];

  const drawer = (
    <div>
      <Toolbar sx={{ backgroundColor: theme.palette.primary.main, color: 'white' }}>
        <Logo variant="small" color="white" />
      </Toolbar>
      <Divider />
      <Box sx={{ backgroundColor: theme.palette.background.default, height: '100%' }}>
        <List>
          {navigationItems.map((item) => (
            <ListItem disablePadding key={item.path}>
              <ListItemButton 
                onClick={() => handleNavClick(item.path)}
                selected={location.pathname === item.path}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: theme.palette.action.selected,
                  },
                  '&:hover': {
                    backgroundColor: theme.palette.action.hover,
                  },
                }}
              >
                <ListItemIcon>
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={item.text} 
                  primaryTypographyProps={{
                    color: location.pathname === item.path ? 'primary' : 'inherit',
                    fontWeight: location.pathname === item.path ? 'bold' : 'normal',
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>
    </div>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{ 
          borderBottom: `1px solid ${theme.palette.divider}`, 
          width: '100%',
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: theme.palette.background.paper,
          backgroundImage: 'none',
          boxShadow: 'none',
          // Remove any potential backdrop filters on mobile
          backdropFilter: 'none',
          WebkitBackdropFilter: 'none'
        }}
      >
        <Toolbar>
          {isMobile && (
            <IconButton onClick={handleDrawerToggle} edge="start" sx={{ mr: 2 }}>
              <MenuIcon />
            </IconButton>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
            <RouterLink to="/" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center' }}>
              <Logo variant="large" showText={true} />
            </RouterLink>
          </Box>
          
          {/* Spacer to push navigation tabs to right */}
          <Box sx={{ flexGrow: 1 }} />
          
          {/* Main navigation tabs - align to right */}
          <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
            <Tabs value={getCurrentTab()} onChange={handleTabChange} textColor="primary" indicatorColor="primary">
              <Tab icon={<DashboardIcon />} label={t('nav.dashboard')} value="/dashboard" />
              <Tab icon={<ChildCareIcon />} label={t('nav.children')} value="/children" />
              <Tab icon={<SportsIcon />} label={t('nav.activities')} value="/activities" />
              <Tab icon={<CalendarIcon />} label={t('nav.calendar')} value="/calendar" />
              <Tab icon={<PersonIcon />} label={t('nav.coparents')} value="/co-parent-management" />
            </Tabs>
          </Box>
          
          {/* User profile and settings section */}
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
            <Tooltip title="Toggle Dark/Light Mode">
              <ThemeToggle />
            </Tooltip>
            
            <LanguageToggle />
            
            <Tooltip title="Account settings">
              <IconButton onClick={handleOpenUserMenu} sx={{ p: 0, ml: 1 }}>
                <Avatar alt={user?.displayName || 'User'} src={userProfile?.photoURL || user?.photoURL || ''}>
                  {!(userProfile?.photoURL || user?.photoURL) && (user?.displayName?.[0] || user?.email?.[0].toUpperCase() || 'U')}
                </Avatar>
              </IconButton>
            </Tooltip>
          </Box>
          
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
          >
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
      
      {/* Mobile drawer */}
      <Box
        component="nav"
        sx={{ 
          width: { sm: drawerWidth }, 
          flexShrink: { sm: 0 },
          display: { md: 'none' } 
        }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              // Ensure no backdrop blur on mobile drawer
              backdropFilter: 'none',
              WebkitBackdropFilter: 'none',
            },
            // Remove backdrop blur from modal
            '& .MuiModal-backdrop': {
              backdropFilter: 'none',
              WebkitBackdropFilter: 'none',
            }
          }}
        >
          {drawer}
        </Drawer>
        
        {/* Only show permanent drawer on tablet, not on desktop */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      
      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 1, sm: 2, md: 3 },
          width: { sm: `calc(100% - ${drawerWidth}px)`, md: '100%' },
          ml: { sm: `${drawerWidth}px`, md: 0 },
          mt: { xs: '56px', sm: '64px' },
          backgroundColor: theme.palette.background.default,
          minHeight: { xs: 'calc(100vh - 56px)', sm: 'calc(100vh - 64px)' },
          // Mobile-specific optimizations
          ...(isSmallScreen && {
            p: 1,
            mt: '56px',
            width: '100%',
            ml: 0
          })
        }}
      >
        {/* Removed redundant toolbar spacer */}
        {children}
      </Box>
      <Footer />
    </Box>
  );
};

export default AppLayout; 