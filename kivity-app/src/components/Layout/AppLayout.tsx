import React, { useState } from 'react';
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
  AdminPanelSettings as AdminPanelSettingsIcon,
  Notifications as NotificationsIcon,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import UserAvatar from './UserAvatar';
import ThemeToggle from './ThemeToggle';
import Footer from './Footer';
import Logo from '../Logo';

const drawerWidth = 240;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout, isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  const handleTabChange = (_event: React.SyntheticEvent, newPath: string) => {
    console.log('Navigating to path:', newPath);
    navigate(newPath);
  };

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
    return false;
  };

  const handleNavClick = (path: string) => {
    console.log('Clicked navigation item:', path);
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseUserMenu = () => {
    setAnchorEl(null);
  };

  const navigationItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
    { text: 'Calendar', icon: <EventIcon />, path: '/calendar' },
    { text: 'Children', icon: <ChildCareIcon />, path: '/children' },
    { text: 'Activities', icon: <SportsIcon />, path: '/activities' },
    { text: 'Co-Parents', icon: <PersonIcon />, path: '/co-parent-management' },
    { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
    { text: 'About', icon: <InfoIcon />, path: '/about' },
    { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
    ...(isAdmin ? [
      { text: 'Admin Tools', icon: <AdminPanelSettingsIcon />, path: '/admin-tools' },
      { text: 'Admin Panel', icon: <AdminPanelSettingsIcon />, path: '/admin-panel' }
    ] : []),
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
        sx={{ borderBottom: `1px solid ${theme.palette.divider}`, width: isMobile ? { sm: `calc(100% - ${drawerWidth}px)` } : '100%', ml: isMobile ? { sm: `${drawerWidth}px` } : 0, zIndex: (theme) => theme.zIndex.drawer + 1 }}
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
              <Tab icon={<DashboardIcon />} label="Dashboard" value="/dashboard" />
              <Tab icon={<ChildCareIcon />} label="Children" value="/children" />
              <Tab icon={<SportsIcon />} label="Activities" value="/activities" />
              <Tab icon={<CalendarIcon />} label="Calendar" value="/calendar" />
              <Tab icon={<PersonIcon />} label="Co-Parents" value="/co-parent-management" />
            </Tabs>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
            <Tooltip title="Toggle Dark/Light Mode">
              <ThemeToggle />
            </Tooltip>
            <IconButton>
              <NotificationsIcon />
            </IconButton>
            <Tooltip title="Account settings">
              <IconButton onClick={handleOpenUserMenu} sx={{ p: 0, ml: 1 }}>
                <Avatar alt={user?.displayName || 'User'} src={user?.photoURL || ''}>
                  {!user?.photoURL && (user?.displayName?.[0] || 'U')}
                </Avatar>
              </IconButton>
            </Tooltip>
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
            >
              <MenuItem component={RouterLink} to="/profile" onClick={handleCloseUserMenu}>
                <ListItemIcon>
                  <PersonIcon fontSize="small" />
                </ListItemIcon>
                <Typography textAlign="center">Profile</Typography>
              </MenuItem>
              <MenuItem component={RouterLink} to="/settings" onClick={handleCloseUserMenu}>
                <ListItemIcon>
                  <SettingsIcon fontSize="small" />
                </ListItemIcon>
                <Typography textAlign="center">Settings</Typography>
              </MenuItem>
              <MenuItem component={RouterLink} to="/about" onClick={handleCloseUserMenu}>
                <ListItemIcon>
                  <InfoIcon fontSize="small" />
                </ListItemIcon>
                <Typography textAlign="center">About</Typography>
              </MenuItem>
              <Divider />
              <MenuItem onClick={() => {
                handleCloseUserMenu();
                logout();
              }}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                <Typography textAlign="center">Logout</Typography>
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
      
      {/* Mobile drawer */}
      <Box
        component="nav"
        sx={{ 
          width: { md: 0, sm: drawerWidth }, 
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
            },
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
          p: 3,
          width: isMobile ? { sm: `calc(100% - ${drawerWidth}px)` } : '100%',
          ml: isMobile ? { sm: `${drawerWidth}px` } : 0,
          mt: '64px', // Height of app bar
        }}
      >
        <Toolbar sx={{ display: { md: 'none' } }} />
        {children}
      </Box>
      <Footer />
    </Box>
  );
};

export default AppLayout; 