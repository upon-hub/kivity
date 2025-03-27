import { SxProps, Theme } from '@mui/system';

interface ButtonStylesOptions {
  primary: SxProps<Theme>;
  secondary: SxProps<Theme>;
  danger: SxProps<Theme>;
  success: SxProps<Theme>;
  warning: SxProps<Theme>;
  info: SxProps<Theme>;
  light: SxProps<Theme>;
  dark: SxProps<Theme>;
  link: SxProps<Theme>;
  outlined: SxProps<Theme>;
  text: SxProps<Theme>;
  icon: SxProps<Theme>;
  fab: SxProps<Theme>;
  small: SxProps<Theme>;
  medium: SxProps<Theme>;
  large: SxProps<Theme>;
}

const buttonStyles: ButtonStylesOptions = {
  primary: {
    backgroundColor: (theme: Theme) => theme.palette.primary.main,
    color: 'white',
    '&:hover': {
      backgroundColor: (theme: Theme) => theme.palette.primary.dark,
    },
  },
  secondary: {
    backgroundColor: (theme: Theme) => theme.palette.secondary.main,
    color: 'white',
    '&:hover': {
      backgroundColor: (theme: Theme) => theme.palette.secondary.dark,
    },
  },
  danger: {
    backgroundColor: '#f44336',
    color: 'white',
    '&:hover': {
      backgroundColor: '#d32f2f',
    },
  },
  success: {
    backgroundColor: '#4caf50',
    color: 'white',
    '&:hover': {
      backgroundColor: '#388e3c',
    },
  },
  warning: {
    backgroundColor: '#ff9800',
    color: 'white',
    '&:hover': {
      backgroundColor: '#f57c00',
    },
  },
  info: {
    backgroundColor: '#2196f3',
    color: 'white',
    '&:hover': {
      backgroundColor: '#1976d2',
    },
  },
  light: {
    backgroundColor: '#f5f5f5',
    color: '#333',
    '&:hover': {
      backgroundColor: '#e0e0e0',
    },
  },
  dark: {
    backgroundColor: '#333',
    color: 'white',
    '&:hover': {
      backgroundColor: '#222',
    },
  },
  link: {
    backgroundColor: 'transparent',
    color: (theme: Theme) => theme.palette.primary.main,
    '&:hover': {
      textDecoration: 'underline',
    },
  },
  outlined: {
    backgroundColor: 'transparent',
    border: '1px solid',
    borderColor: 'currentColor',
    '&:hover': {
      backgroundColor: 'rgba(0,0,0,0.04)',
    },
  },
  text: {
    backgroundColor: 'transparent',
    '&:hover': {
      backgroundColor: 'rgba(0,0,0,0.04)',
    },
  },
  icon: {
    minWidth: 'auto',
    width: 40,
    height: 40,
    borderRadius: '50%',
    padding: 1,
  },
  fab: {
    position: 'fixed',
    bottom: 16,
    right: 16,
    borderRadius: '50%',
    width: 56,
    height: 56,
    boxShadow: 3,
  },
  small: {
    fontSize: 12,
    padding: '4px 8px',
  },
  medium: {
    fontSize: 14,
    padding: '6px 16px',
  },
  large: {
    fontSize: 16,
    padding: '8px 22px',
  },
};

export default buttonStyles; 