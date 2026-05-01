import { SxProps, Theme } from '@mui/system';

// Optimized glassmorphism utility styles - mobile-first, performance optimized
export const glassmorphismStyles = {
  // Primary glass effect - mobile optimized
  primary: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.95)'  // Higher opacity for mobile clarity
      : 'rgba(28, 28, 30, 0.95)',
    // Conditionally apply backdrop filter - disabled on mobile for performance
    ...(window.innerWidth > 768 && {
      backdropFilter: 'blur(8px)',  // Reduced blur for better performance
      WebkitBackdropFilter: 'blur(8px)',
    }),
    border: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(255, 255, 255, 0.3)' 
      : 'rgba(255, 255, 255, 0.15)'}`,
    borderRadius: '16px',  // Reduced from 20px
    boxShadow: theme.palette.mode === 'light'
      ? '0 4px 16px 0 rgba(0, 0, 0, 0.08)'
      : '0 4px 16px 0 rgba(0, 0, 0, 0.22)',
    transition: 'all 0.2s ease-out',  // Faster, simpler transition
  }),

  // Secondary glass effect - mobile optimized
  secondary: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.9)'
      : 'rgba(255, 255, 255, 0.1)',
    // Disable backdrop filter on mobile
    ...(window.innerWidth > 768 && {
      backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)',
    }),
    border: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(255, 255, 255, 0.4)' 
      : 'rgba(255, 255, 255, 0.12)'}`,
    borderRadius: '12px',
    boxShadow: theme.palette.mode === 'light'
      ? '0 2px 8px 0 rgba(0, 0, 0, 0.05)'
      : '0 2px 8px 0 rgba(0, 0, 0, 0.2)',
    transition: 'all 0.2s ease-out',
  }),

  // Subtle glass effect - minimal impact
  subtle: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.6)'
      : 'rgba(255, 255, 255, 0.05)',
    backdropFilter: 'blur(6px)',
    WebkitBackdropFilter: 'blur(6px)',
    border: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(255, 255, 255, 0.5)' 
      : 'rgba(255, 255, 255, 0.08)'}`,
    borderRadius: '8px',
    boxShadow: 'none',  // No shadow for minimal impact
    transition: 'all 0.15s ease-out',
  }),

  // Interactive glass effect - optimized for buttons
  interactive: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.75)'
      : 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(255, 255, 255, 0.4)' 
      : 'rgba(255, 255, 255, 0.15)'}`,
    borderRadius: '12px',
    boxShadow: theme.palette.mode === 'light'
      ? '0 2px 12px 0 rgba(0, 0, 0, 0.08)'
      : '0 2px 12px 0 rgba(0, 0, 0, 0.25)',
    transition: 'all 0.2s ease-out',
    cursor: 'pointer',
    '&:hover': {
      transform: 'translateY(-1px)',  // Reduced movement
      background: theme.palette.mode === 'light'
        ? 'rgba(255, 255, 255, 0.85)'
        : 'rgba(255, 255, 255, 0.15)',
      boxShadow: theme.palette.mode === 'light'
        ? '0 4px 20px 0 rgba(0, 0, 0, 0.12)'
        : '0 4px 20px 0 rgba(0, 0, 0, 0.35)',
    },
    '&:active': {
      transform: 'translateY(0px)',
    },
  }),

  // Hero glass effect - for main sections (toned down)
  hero: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.9)'  // Much more opaque
      : 'rgba(28, 28, 30, 0.95)',
    backdropFilter: 'blur(15px)',
    WebkitBackdropFilter: 'blur(15px)',
    border: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(255, 255, 255, 0.4)' 
      : 'rgba(255, 255, 255, 0.2)'}`,
    borderRadius: '20px',
    boxShadow: theme.palette.mode === 'light'
      ? '0 4px 16px 0 rgba(0, 0, 0, 0.07)'
      : '0 4px 16px 0 rgba(0, 0, 0, 0.22)',
    transition: 'all 0.3s ease-out',
  }),

  // Navigation glass effect - mobile optimized
  navigation: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.98)'  // Higher opacity for mobile
      : 'rgba(28, 28, 30, 0.98)',
    // Reduce blur significantly on mobile
    ...(window.innerWidth > 768 && {
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
    }),
    borderBottom: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(0, 0, 0, 0.05)' 
      : 'rgba(255, 255, 255, 0.1)'}`,
    boxShadow: theme.palette.mode === 'light'
      ? '0 1px 8px 0 rgba(0, 0, 0, 0.05)'
      : '0 1px 8px 0 rgba(0, 0, 0, 0.2)',
  }),

  // Input glass effect - high readability
  input: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.9)'  // High opacity for form readability
      : 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(0, 0, 0, 0.1)' 
      : 'rgba(255, 255, 255, 0.2)'}`,
    borderRadius: '10px',
    transition: 'all 0.2s ease-out',
    '&:hover': {
      border: `1px solid ${theme.palette.mode === 'light' 
        ? 'rgba(0, 122, 255, 0.3)' 
        : 'rgba(10, 132, 255, 0.4)'}`,
    },
    '&:focus-within': {
      border: `2px solid ${theme.palette.mode === 'light' 
        ? '#007AFF' 
        : '#0A84FF'}`,
      background: theme.palette.mode === 'light'
        ? 'rgba(255, 255, 255, 0.95)'
        : 'rgba(255, 255, 255, 0.12)',
    },
  }),

  // Card glass effect - for general cards/containers
  card: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'rgba(255, 255, 255, 0.8)'
      : 'rgba(255, 255, 255, 0.08)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: `1px solid ${theme.palette.mode === 'light' 
      ? 'rgba(255, 255, 255, 0.3)' 
      : 'rgba(255, 255, 255, 0.15)'}`,
    borderRadius: '12px',
    boxShadow: theme.palette.mode === 'light'
      ? '0 4px 16px 0 rgba(0, 0, 0, 0.08)'
      : '0 4px 16px 0 rgba(0, 0, 0, 0.25)',
    transition: 'all 0.2s ease-out',
  }),
};

// Simplified background patterns - better performance
export const backgroundPatterns = {
  // Subtle gradient background - no animation for better performance
  meshGradient: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)'  // Simple, subtle gradient
      : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
  }),

  // Optional animated gradient - use sparingly
  animatedGradient: (theme: Theme): SxProps<Theme> => ({
    background: theme.palette.mode === 'light'
      ? 'linear-gradient(-45deg, #e0f2fe, #f3e5f5, #e8f5e8, #fff3e0)'
      : 'linear-gradient(-45deg, #1a1625, #1e2a3a, #1a3d2e, #2d1b1b)',
    backgroundSize: '400% 400%',
    animation: 'gradientShift 20s ease infinite',  // Slower for better performance
    '@keyframes gradientShift': {
      '0%': { backgroundPosition: '0% 50%' },
      '50%': { backgroundPosition: '100% 50%' },
      '100%': { backgroundPosition: '0% 50%' },
    },
  }),

  // Simple dot pattern - very subtle
  dotPattern: (theme: Theme): SxProps<Theme> => ({
    backgroundImage: theme.palette.mode === 'light'
      ? 'radial-gradient(circle, rgba(0, 0, 0, 0.03) 1px, transparent 1px)'
      : 'radial-gradient(circle, rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
    backgroundSize: '24px 24px',
  }),
};

// Glass card style — shared by dashboard bento grid cells
export const glassCardStyle = (theme: Theme): SxProps<Theme> => {
  const isDark = theme.palette.mode === 'dark';
  return {
    p: { xs: 2, sm: 3 },
    borderRadius: '16px',
    height: '100%',
    background: isDark
      ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)'
      : 'rgba(255,255,255,0.7)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
    backdropFilter: 'blur(20px)',
    boxShadow: isDark
      ? '0 8px 32px 0 rgba(0,0,0,0.3)'
      : '0 8px 32px 0 rgba(31,38,135,0.07)',
  };
};

// Simplified animations - better performance
export const animations = {
  // Subtle floating animation
  float: {
    animation: 'float 8s ease-in-out infinite',  // Slower, more subtle
    '@keyframes float': {
      '0%': { transform: 'translateY(0px)' },
      '50%': { transform: 'translateY(-5px)' },  // Reduced movement
      '100%': { transform: 'translateY(0px)' },
    },
  },

  // Simplified scale in animation
  scaleIn: {
    animation: 'scaleIn 0.3s ease-out',  // Faster, smoother
    '@keyframes scaleIn': {
      '0%': { 
        transform: 'scale(0.95)',
        opacity: 0,
      },
      '100%': { 
        transform: 'scale(1)',
        opacity: 1,
      },
    },
  },

  // Simple slide up animation
  slideUp: {
    animation: 'slideUp 0.4s ease-out',
    '@keyframes slideUp': {
      '0%': { 
        transform: 'translateY(20px)',
        opacity: 0,
      },
      '100%': { 
        transform: 'translateY(0)',
        opacity: 1,
      },
    },
  },

  // Pulse glow animation for buttons
  pulseGlow: (theme: Theme): SxProps<Theme> => ({
    animation: 'pulseGlow 2s ease-in-out infinite',
    '@keyframes pulseGlow': {
      '0%': { 
        boxShadow: `0 0 5px ${theme.palette.primary.main}40`,
      },
      '50%': { 
        boxShadow: `0 0 20px ${theme.palette.primary.main}60, 0 0 30px ${theme.palette.primary.main}40`,
      },
      '100%': { 
        boxShadow: `0 0 5px ${theme.palette.primary.main}40`,
      },
    },
  }),
}; 