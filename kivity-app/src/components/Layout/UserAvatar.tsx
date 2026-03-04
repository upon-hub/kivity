import React, { useState, MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Avatar, 
  Box, 
  IconButton, 
  Menu, 
  MenuItem, 
  ListItemIcon, 
  Divider,
  Typography,
  useTheme,
} from '@mui/material';
import { 
  Settings as SettingsIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  Info as InfoIcon,
  Star as StarIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';

const UserAvatar: React.FC = () => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const { user, logout, userProfile } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const open = Boolean(anchorEl);

  // Get the initial for the avatar
  const getInitial = () => {
    if (userProfile?.firstName) {
      return userProfile.firstName.charAt(0).toUpperCase();
    }
    if (user?.displayName) {
      return user.displayName.charAt(0).toUpperCase();
    }
    return user?.email?.charAt(0).toUpperCase() || 'U';
  };

  // Get the display name for the menu
  const getDisplayName = () => {
    if (userProfile?.firstName && userProfile?.lastName) {
      return `${userProfile.firstName} ${userProfile.lastName}`;
    }
    return user?.displayName || 'User';
  };

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleClose();
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  const navigateTo = (path: string) => {
    handleClose();
    setTimeout(() => {
      navigate(path);
    }, 50);
  };

  return (
    <Box>
      <IconButton
        onClick={handleClick}
        size="small"
        sx={{ 
          ml: 2,
          border: open ? `2px solid ${theme.palette.primary.main}` : 'none',
        }}
        aria-controls={open ? 'account-menu' : undefined}
        aria-haspopup="true"
        aria-expanded={open ? 'true' : undefined}
      >
        <Avatar sx={{ 
          width: 32, 
          height: 32, 
          bgcolor: theme.palette.secondary.main,
          fontSize: '0.875rem',
          fontWeight: 'bold' 
        }}>
          {getInitial()}
        </Avatar>
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        id="account-menu"
        open={open}
        onClose={handleClose}
        keepMounted
        disablePortal
        slotProps={{
          paper: {
            elevation: 3,
            sx: {
              overflow: 'visible',
              mt: 1.5,
              minWidth: 220,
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
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle1" fontWeight="medium">
            {getDisplayName()}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {user?.email || ''}
          </Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => navigateTo('/profile')} disableRipple>
          <ListItemIcon>
            <PersonIcon fontSize="small" color="primary" />
          </ListItemIcon>
          Profile
        </MenuItem>
        <MenuItem onClick={() => navigateTo('/premium-upgrade')} disableRipple>
          <ListItemIcon>
            <StarIcon fontSize="small" color="secondary" />
          </ListItemIcon>
          Premium
        </MenuItem>
        <MenuItem onClick={() => navigateTo('/settings')} disableRipple>
          <ListItemIcon>
            <SettingsIcon fontSize="small" color="primary" />
          </ListItemIcon>
          Settings
        </MenuItem>
        <MenuItem onClick={() => navigateTo('/about')} disableRipple>
          <ListItemIcon>
            <InfoIcon fontSize="small" color="primary" />
          </ListItemIcon>
          About
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout} disableRipple>
          <ListItemIcon>
            <LogoutIcon fontSize="small" color="error" />
          </ListItemIcon>
          <Typography color="error">Logout</Typography>
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default UserAvatar; 