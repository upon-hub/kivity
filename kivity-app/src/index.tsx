import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
// Import App component at the top with other imports
import App from './App.tsx'; // Using App.tsx with explicit file extension
// Export useAuth for pages that import it from index.tsx
import { useAuth } from './contexts/AuthContext.tsx';

export { useAuth };

// Define theme constants
const theme = {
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
  }
};

// Simple Avatar Menu component
const UserAvatarMenu = ({ setActiveTab }: { setActiveTab: (tab: string) => void }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setMenuOpen(false);
  };
  
  return (
    <div style={{ position: 'relative' }}>
      <button 
        onClick={() => setMenuOpen(!menuOpen)}
        style={{ 
          width: 38, 
          height: 38, 
          borderRadius: theme.borderRadius.circle, 
          backgroundColor: theme.colors.secondary,
          color: theme.colors.light,
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
        DU
      </button>
      
      {menuOpen && (
        <div style={{
          position: 'absolute',
          top: '45px',
          right: 0,
          backgroundColor: theme.colors.light,
          boxShadow: theme.shadows.large,
          borderRadius: theme.borderRadius.medium,
          width: '200px',
          zIndex: 10,
          overflow: 'hidden'
        }}>
          <div style={{ padding: '10px 15px', borderBottom: '1px solid #eee' }}>
            <p style={{ margin: '5px 0', fontWeight: 'bold', color: theme.colors.dark }}>Developer User</p>
            <p style={{ margin: '5px 0', fontSize: theme.typography.fontSizes.sm, color: theme.colors.darkGray }}>dev@example.com</p>
          </div>
          <button 
            onClick={() => handleTabChange('profile')}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #eee',
              color: theme.colors.dark,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
            }}
          >
            Profile
          </button>
          <button 
            onClick={() => handleTabChange('settings')}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #eee',
              color: theme.colors.dark,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
            }}
          >
            Settings
          </button>
          <button 
            onClick={() => handleTabChange('about')}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #eee',
              color: theme.colors.dark,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
            }}
          >
            About
          </button>
          <button 
            onClick={() => {
              // In a real app, this would call a logout function
              alert('Logout functionality would be implemented here');
            }}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              color: theme.colors.danger,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
            }}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

// Add a hook for determining if the device is mobile
const useMobileDetect = () => {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    
    return () => {
      window.removeEventListener('resize', checkIfMobile);
    };
  }, []);
  
  return isMobile;
};

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
); 