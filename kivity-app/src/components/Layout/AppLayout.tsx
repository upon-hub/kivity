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
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Person as PersonIcon,
  ChildCare as ChildCareIcon,
  Event as EventIcon,
  CalendarMonth as CalendarIcon,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import UserAvatar from './UserAvatar';
import Footer from './Footer';

const drawerWidth = 240;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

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
    navigate(newPath);
  };

  // Get current tab value from location
  const getCurrentTab = () => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) return '/dashboard';
    if (path.startsWith('/children')) return '/children';
    if (path.startsWith('/activities')) return '/activities';
    if (path.startsWith('/calendar')) return '/calendar';
    if (path.startsWith('/profile')) return '/profile';
    if (path.startsWith('/settings')) return '/settings';
    if (path.startsWith('/about')) return '/about';
    return false;
  };

  const drawer = (
    <div>
      <Toolbar sx={{ backgroundColor: theme.palette.primary.main, color: 'white' }}>
        <Typography variant="h6" noWrap component="div">
          Kivity
        </Typography>
      </Toolbar>
      <Divider />
      <Box sx={{ backgroundColor: theme.palette.background.default, height: '100%' }}>
        <List>
          <ListItem disablePadding>
            <ListItemButton 
              component={RouterLink} 
              to="/dashboard"
              selected={location.pathname === '/dashboard'}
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
                <DashboardIcon color={location.pathname === '/dashboard' ? 'primary' : 'inherit'} />
              </ListItemIcon>
              <ListItemText 
                primary="Dashboard" 
                primaryTypographyProps={{
                  color: location.pathname === '/dashboard' ? 'primary' : 'inherit',
                  fontWeight: location.pathname === '/dashboard' ? 'bold' : 'normal',
                }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton 
              component={RouterLink} 
              to="/children"
              selected={location.pathname === '/children'}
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
                <ChildCareIcon color={location.pathname === '/children' ? 'primary' : 'inherit'} />
              </ListItemIcon>
              <ListItemText 
                primary="Children" 
                primaryTypographyProps={{
                  color: location.pathname === '/children' ? 'primary' : 'inherit',
                  fontWeight: location.pathname === '/children' ? 'bold' : 'normal',
                }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton 
              component={RouterLink} 
              to="/activities"
              selected={location.pathname === '/activities'}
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
                <EventIcon color={location.pathname === '/activities' ? 'primary' : 'inherit'} />
              </ListItemIcon>
              <ListItemText 
                primary="Activities" 
                primaryTypographyProps={{
                  color: location.pathname === '/activities' ? 'primary' : 'inherit',
                  fontWeight: location.pathname === '/activities' ? 'bold' : 'normal',
                }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton 
              component={RouterLink} 
              to="/calendar"
              selected={location.pathname === '/calendar'}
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
                <CalendarIcon color={location.pathname === '/calendar' ? 'primary' : 'inherit'} />
              </ListItemIcon>
              <ListItemText 
                primary="Calendar" 
                primaryTypographyProps={{
                  color: location.pathname === '/calendar' ? 'primary' : 'inherit',
                  fontWeight: location.pathname === '/calendar' ? 'bold' : 'normal',
                }}
              />
            </ListItemButton>
          </ListItem>
        </List>
      </Box>
    </div>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{
          width: isMobile ? { sm: `calc(100% - ${drawerWidth}px)` } : '100%',
          ml: isMobile ? { sm: `${drawerWidth}px` } : 0,
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: '#1565c0', // Darker blue for better contrast
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            variant="h6" 
            component={RouterLink} 
            to="/dashboard"
            sx={{ 
              color: 'white', 
              textDecoration: 'none',
              flexShrink: 0,
              mr: 1,
              fontWeight: 'bold',
              letterSpacing: '0.05em',
              textShadow: '0 1px 2px rgba(0,0,0,0.3)',
              fontSize: '1.4rem',
              '&:hover': {
                textShadow: '0 1px 4px rgba(0,0,0,0.5)',
              }
            }}
          >
            Kivity
          </Typography>
          
          {/* Push content to right */}
          <Box sx={{ flexGrow: 1 }} />
          
          {/* Desktop navigation tabs */}
          {!isMobile && (
            <Tabs
              value={getCurrentTab()}
              onChange={handleTabChange}
              sx={{ 
                '& .MuiTab-root': { 
                  color: 'rgba(255, 255, 255, 0.9)',
                  textTransform: 'none',
                  minWidth: 90,
                  fontWeight: 'medium',
                  fontSize: '1rem',
                  letterSpacing: '0.02em',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    color: 'white',
                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  },
                },
                '& .Mui-selected': { 
                  color: 'white',
                  fontWeight: 'bold',
                  textShadow: '0 0 2px rgba(255, 255, 255, 0.9)',
                },
                '& .MuiTabs-indicator': { 
                  backgroundColor: 'white',
                  height: 3,
                  boxShadow: '0 0 4px rgba(255, 255, 255, 0.8)',
                }
              }}
            >
              <Tab 
                icon={<DashboardIcon sx={{ 
                  fontSize: 22,
                  filter: location.pathname === '/dashboard' ? 'drop-shadow(0 0 3px rgba(255,255,255,0.7))' : 'none',
                }} />} 
                iconPosition="start" 
                label="Dashboard" 
                value="/dashboard"
                sx={{
                  borderRadius: '4px 4px 0 0',
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(0, 30, 60, 0.5)',
                    fontWeight: 'bold',
                    color: 'white',
                  }
                }}
              />
              <Tab 
                icon={<ChildCareIcon sx={{ 
                  fontSize: 22,
                  filter: location.pathname === '/children' ? 'drop-shadow(0 0 3px rgba(255,255,255,0.7))' : 'none',
                }} />} 
                iconPosition="start" 
                label="Children" 
                value="/children" 
                sx={{
                  borderRadius: '4px 4px 0 0',
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(0, 30, 60, 0.5)',
                    fontWeight: 'bold',
                    color: 'white',
                  }
                }}
              />
              <Tab 
                icon={<EventIcon sx={{ 
                  fontSize: 22,
                  filter: location.pathname === '/activities' ? 'drop-shadow(0 0 3px rgba(255,255,255,0.7))' : 'none',
                }} />} 
                iconPosition="start" 
                label="Activities" 
                value="/activities" 
                sx={{
                  borderRadius: '4px 4px 0 0',
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(0, 30, 60, 0.5)',
                    fontWeight: 'bold',
                    color: 'white',
                  }
                }}
              />
              <Tab 
                icon={<CalendarIcon sx={{ 
                  fontSize: 22,
                  filter: location.pathname === '/calendar' ? 'drop-shadow(0 0 3px rgba(255,255,255,0.7))' : 'none',
                }} />} 
                iconPosition="start" 
                label="Calendar" 
                value="/calendar" 
                sx={{
                  borderRadius: '4px 4px 0 0',
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(0, 30, 60, 0.5)',
                    fontWeight: 'bold',
                    color: 'white',
                  }
                }}
              />
            </Tabs>
          )}
          
          {/* Mobile title */}
          {isMobile && (
            <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
              {getCurrentTab() === '/dashboard' && 'Dashboard'}
              {getCurrentTab() === '/children' && 'Children'}
              {getCurrentTab() === '/activities' && 'Activities'}
              {getCurrentTab() === '/calendar' && 'Calendar'}
              {getCurrentTab() === '/profile' && 'Profile'}
              {getCurrentTab() === '/settings' && 'Settings'}
              {getCurrentTab() === '/about' && 'About'}
            </Typography>
          )}
          
          {/* Reduced space between tabs and avatar */}
          {!isMobile && <Box sx={{ ml: 1.5 }} />}
          
          <UserAvatar />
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