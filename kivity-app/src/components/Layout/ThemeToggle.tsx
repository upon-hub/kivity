import React from 'react';
import { IconButton, Tooltip, useTheme } from '@mui/material';
import {
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  SettingsBrightness as AutoIcon,
} from '@mui/icons-material';
import { useThemeContext } from '../../contexts/ThemeContext';

const ThemeToggle: React.FC = () => {
  const { themeMode, toggleTheme } = useThemeContext();
  const theme = useTheme();

  const label =
    themeMode === 'light' ? 'Light mode (click for dark)'
    : themeMode === 'dark' ? 'Dark mode (click for auto)'
    : 'System mode (click for light)';

  const Icon =
    themeMode === 'light' ? LightModeIcon
    : themeMode === 'dark' ? DarkModeIcon
    : AutoIcon;

  return (
    <Tooltip title={label}>
      <IconButton
        onClick={toggleTheme}
        color="inherit"
        size="small"
        aria-label="toggle theme"
        sx={{
          transition: 'all 0.3s',
          '&:hover': {
            backgroundColor: theme.palette.action.hover,
          },
        }}
      >
        <Icon
          sx={{
            fontSize: 22,
            color: theme.palette.primary.main,
          }}
        />
      </IconButton>
    </Tooltip>
  );
};

export default ThemeToggle;
