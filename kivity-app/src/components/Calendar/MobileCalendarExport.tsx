import React, { useState } from 'react';
import {
  Box,
  Button,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Typography,
  useTheme,
  alpha,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Download as DownloadIcon,
  Share as ShareIcon,
  Apple as AppleIcon,
  Android as AndroidIcon,
  Google as GoogleIcon,
  Microsoft as MicrosoftIcon,
  PhoneAndroid as MobileIcon
} from '@mui/icons-material';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { calendarIntegrationService } from '../../services/calendarIntegrationService';

interface MobileCalendarExportProps {
  activity: Activity;
  child: Child;
  variant?: 'button' | 'icon' | 'menu-item';
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
}

const MobileCalendarExport: React.FC<MobileCalendarExportProps> = ({
  activity,
  child,
  variant = 'button',
  size = 'medium',
  showText = true
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const integration = calendarIntegrationService.getMobileCalendarIntegration(activity, child);

  const handlePrimaryAction = () => {
    const { platform, urls } = integration;
    
    if (platform === 'ios') {
      // For iOS, try to open with Apple Calendar
      window.open(urls.ics, '_blank');
    } else if (platform === 'android') {
      // For Android, open Google Calendar
      window.open(urls.google, '_blank');
    } else {
      // For desktop, download ICS file
      calendarIntegrationService.downloadICSFile([activity], [child], 
        `${activity.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${activity.date}.ics`);
    }
    handleClose();
  };

  const handleSecondaryAction = (action: string) => {
    const { urls } = integration;
    
    switch (action) {
      case 'Add to Google Calendar':
        window.open(urls.google, '_blank');
        break;
      case 'Add to Outlook':
        window.open(urls.outlook, '_blank');
        break;
      case 'Download .ics File':
        calendarIntegrationService.downloadICSFile([activity], [child],
          `${activity.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${activity.date}.ics`);
        break;
      case 'Add to Apple Calendar':
        window.open(urls.ics, '_blank');
        break;
    }
    handleClose();
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'Add to Google Calendar':
        return <GoogleIcon sx={{ color: '#4285F4' }} />;
      case 'Add to Outlook':
        return <MicrosoftIcon sx={{ color: '#0078D4' }} />;
      case 'Add to Apple Calendar':
        return <AppleIcon sx={{ color: '#333333' }} />;
      case 'Download .ics File':
        return <DownloadIcon sx={{ color: '#10B981' }} />;
      default:
        return <CalendarIcon />;
    }
  };

  const getPlatformIcon = () => {
    switch (integration.platform) {
      case 'ios':
        return <AppleIcon sx={{ color: '#333333' }} />;
      case 'android':
        return <AndroidIcon sx={{ color: '#3DDC84' }} />;
      default:
        return <MobileIcon sx={{ color: '#06B6D4' }} />;
    }
  };

  if (variant === 'icon') {
    return (
      <>
        <Tooltip title={`Add to Calendar (${integration.platform})`}>
          <IconButton
            onClick={handleClick}
            size={size}
            sx={{
              color: isDarkMode ? '#06B6D4' : '#06B6D4',
              '&:hover': {
                backgroundColor: alpha('#06B6D4', 0.1)
              }
            }}
          >
            {getPlatformIcon()}
          </IconButton>
        </Tooltip>
        
        <Menu
          anchorEl={anchorEl}
          open={open}
          onClose={handleClose}
          PaperProps={{
            sx: {
              backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
              borderRadius: '12px',
              border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
              minWidth: '200px'
            }
          }}
        >
          <MenuItem onClick={handlePrimaryAction}>
            <ListItemIcon>
              {getActionIcon(integration.primaryAction)}
            </ListItemIcon>
            <ListItemText>
              <Typography variant="body2" fontWeight={500}>
                {integration.primaryAction}
              </Typography>
            </ListItemText>
          </MenuItem>
          
          {integration.secondaryActions.map((action) => (
            <MenuItem key={action} onClick={() => handleSecondaryAction(action)}>
              <ListItemIcon>
                {getActionIcon(action)}
              </ListItemIcon>
              <ListItemText>
                <Typography variant="body2">
                  {action}
                </Typography>
              </ListItemText>
            </MenuItem>
          ))}
        </Menu>
      </>
    );
  }

  if (variant === 'menu-item') {
    return (
      <MenuItem onClick={handlePrimaryAction}>
        <ListItemIcon>
          {getPlatformIcon()}
        </ListItemIcon>
        <ListItemText>
          <Typography variant="body2">
            {integration.primaryAction}
          </Typography>
        </ListItemText>
      </MenuItem>
    );
  }

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<ShareIcon />}
        endIcon={getPlatformIcon()}
        onClick={handleClick}
        size={size}
        sx={{
          borderColor: '#06B6D4',
          color: '#06B6D4',
          textTransform: 'none',
          borderRadius: '8px',
          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          fontWeight: 500,
          '&:hover': {
            borderColor: '#0891B2',
            backgroundColor: alpha('#06B6D4', 0.05)
          }
        }}
      >
        {showText ? 'Add to Calendar' : ''}
      </Button>
      
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        PaperProps={{
          sx: {
            backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
            borderRadius: '12px',
            border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
            minWidth: '220px'
          }
        }}
      >
        <Box sx={{ p: 2, borderBottom: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}` }}>
          <Typography variant="subtitle2" fontWeight={600} color="primary">
            📅 {activity.title}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {child.name} • {activity.date} at {activity.startTime}
          </Typography>
        </Box>
        
        <MenuItem onClick={handlePrimaryAction}>
          <ListItemIcon>
            {getActionIcon(integration.primaryAction)}
          </ListItemIcon>
          <ListItemText>
            <Typography variant="body2" fontWeight={500}>
              {integration.primaryAction}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Recommended for your device
            </Typography>
          </ListItemText>
        </MenuItem>
        
        {integration.secondaryActions.map((action) => (
          <MenuItem key={action} onClick={() => handleSecondaryAction(action)}>
            <ListItemIcon>
              {getActionIcon(action)}
            </ListItemIcon>
            <ListItemText>
              <Typography variant="body2">
                {action}
              </Typography>
            </ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default MobileCalendarExport;