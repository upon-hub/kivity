export const theme = {
  colors: {
    primary: '#4285F4',
    secondary: '#34A853',
    warning: '#FBBC05',
    danger: '#EA4335',
    light: '#FFFFFF',
    lightGray: '#F5F5F5',
    gray: '#DDDDDD',
    darkGray: '#666666',
    dark: '#333333'
  },
  shadows: {
    small: '0 2px 4px rgba(0,0,0,0.1)',
    medium: '0 2px 8px rgba(0,0,0,0.1)',
    large: '0 4px 12px rgba(0,0,0,0.15)',
    hover: '0 4px 12px rgba(0,0,0,0.15)'
  },
  borderRadius: {
    small: '4px',
    medium: '8px',
    large: '12px',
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