import { createTheme, Theme } from '@mui/material/styles';
import { PaletteMode } from '@mui/material';

// Common theme settings
const getThemeSettings = (mode: PaletteMode) => {
  return {
    palette: {
      mode,
      primary: {
        main: '#4285F4',
        light: '#80b1ff',
        dark: '#0059c1',
        contrastText: '#ffffff',
      },
      secondary: {
        main: '#34A853',
        light: '#5add7b',
        dark: '#00752c',
        contrastText: '#ffffff',
      },
      error: {
        main: '#EA4335',
      },
      warning: {
        main: '#FBBC05',
      },
      info: {
        main: '#6B9DD8',
      },
      success: {
        main: '#34A853',
      },
      ...(mode === 'light'
        ? {
            // Light mode colors
            background: {
              default: '#f8f9fa',
              paper: '#ffffff',
            },
            text: {
              primary: '#202124',
              secondary: '#5f6368',
            },
          }
        : {
            // Dark mode colors
            background: {
              default: '#202124',
              paper: '#303134',
            },
            text: {
              primary: '#e8eaed',
              secondary: '#bdc1c6',
            },
          }),
    },
    typography: {
      fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      h1: {
        fontWeight: 500,
        fontSize: '2.5rem',
      },
      h2: {
        fontWeight: 500,
        fontSize: '2rem',
      },
      h3: {
        fontWeight: 500,
        fontSize: '1.75rem',
      },
      h4: {
        fontWeight: 500,
        fontSize: '1.5rem',
      },
      h5: {
        fontWeight: 500,
        fontSize: '1.25rem',
      },
      h6: {
        fontWeight: 500,
        fontSize: '1rem',
      },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: 8,
          } as const,
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            ...(mode === 'dark' && {
              backgroundImage: 'none',
            }),
          } as const,
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: mode === 'light' 
              ? '0 4px 12px rgba(0, 0, 0, 0.05)' 
              : '0 4px 12px rgba(0, 0, 0, 0.2)',
          } as const,
        },
      },
      // Improved switch appearance in dark mode
      MuiSwitch: {
        styleOverrides: {
          switchBase: {
            color: mode === 'dark' ? '#8ab4f8' : '#4285F4',
          } as const,
          track: {
            backgroundColor: mode === 'dark' ? '#555' : '#e0e0e0',
          } as const,
        },
      },
    },
  };
};

// Create light theme
export const lightTheme = createTheme(getThemeSettings('light'));

// Create dark theme
export const darkTheme = createTheme(getThemeSettings('dark'));

// Export a function to get the appropriate theme based on the mode
export const getTheme = (mode: PaletteMode): Theme => {
  return mode === 'dark' ? darkTheme : lightTheme;
};

// For backward compatibility, export light theme as default
const theme = lightTheme;
export default theme; 