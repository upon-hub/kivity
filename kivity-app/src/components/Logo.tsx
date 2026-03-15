import React from 'react';
import { Box, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

interface LogoProps {
  variant?: 'default' | 'small' | 'large';
  showText?: boolean;
  color?: string;
}

const Logo: React.FC<LogoProps> = ({ 
  variant = 'default', 
  showText = true, 
  color = 'primary' 
}) => {
  const getSizeStyles = () => {
    switch (variant) {
      case 'small':
        return { imgSize: 28, fontSize: '1.25rem', boxMr: 0.75 };
      case 'large':
        return { imgSize: 44, fontSize: '2.1rem', boxMr: 1.5 };
      default:
        return { imgSize: 36, fontSize: '1.7rem', boxMr: 1 };
    }
  };
  
  const styles = getSizeStyles();

  return (
    <Box 
      component={Link}
      to="/"
      sx={{
        display: 'flex',
        alignItems: 'center',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      <Box 
        component="img"
        src="/logo.png"
        alt="Kivity Logo"
        sx={{
          width: styles.imgSize,
          height: styles.imgSize,
          mr: showText ? styles.boxMr : 0,
          borderRadius: '50%',
          objectFit: 'cover',
        }}
      />
      {showText && (
        <Typography 
          variant="h4"
          component="span"
          sx={{ 
            fontWeight: 700,
            fontSize: styles.fontSize,
            letterSpacing: '0.01em',
            fontFamily: '"Quicksand", "Inter", "Poppins", sans-serif',
            background: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textFillColor: 'transparent',
            lineHeight: 1.2,
          }}
        >
          Kivity
        </Typography>
      )}
    </Box>
  );
};

export default Logo; 