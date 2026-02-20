export const theme = {
  colors: {
    primary: '#1E3A8A', // Deep Blue from design
    secondary: '#3B82F6', // Lighter blue for accents
    warning: '#F59E0B',
    danger: '#EF4444',
    light: '#F3F4F6', // Soft gray/white background
    lightGray: '#E5E7EB',
    gray: '#9CA3AF',
    darkGray: '#4B5563',
    dark: '#111827',
    // New palette additions
    accent: '#FCD34D', // Gold/Yellow for savings
    success: '#10B981',
    surface: '#FFFFFF'
  },
  shadows: {
    small: '0 2px 4px rgba(0,0,0,0.05)',
    medium: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    large: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    hover: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
  },
  borderRadius: {
    small: '8px',
    medium: '16px', // Increased for soft UI
    large: '24px',  // Large cards
    circle: '50%'
  },
  spacing: {
    xs: '5px',
    sm: '10px',
    md: '15px',
    lg: '20px',
    xl: '30px'
  },
  typography: {
    fontFamily: 'Arial, sans-serif',
    fontSizes: {
      xs: '12px',
      sm: '14px',
      md: '16px',
      lg: '18px',
      xl: '24px',
      xxl: '30px'
    }
  },
  buttons: {
    primary: {
      backgroundColor: '#4285F4',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    secondary: {
      backgroundColor: '#34A853',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    warning: {
      backgroundColor: '#FBBC05',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    danger: {
      backgroundColor: '#EA4335',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    ghost: {
      backgroundColor: 'transparent',
      color: '#4285F4',
      border: 'none',
      padding: '8px 16px',
      cursor: 'pointer'
    },
    outline: {
      backgroundColor: 'transparent',
      border: '1px solid #ddd',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    }
  },
  breakpoints: {
    mobile: 768,
    tablet: 992,
    desktop: 1200
  },
  cards: {
    standard: {
      backgroundColor: '#FFFFFF',
      padding: '20px',
      borderRadius: '8px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      marginBottom: '20px'
    }
  },
  transitions: {
    fast: '0.2s',
    default: '0.3s',
    slow: '0.5s'
  }
};

export default theme; 