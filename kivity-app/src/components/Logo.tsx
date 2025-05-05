import React from 'react';
import { Box, Typography } from '@mui/material';
import { SvgIcon } from '@mui/material';
import { ChildCare as ChildCareIcon, Face as FaceIcon } from '@mui/icons-material';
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
  const getSize = () => {
    switch (variant) {
      case 'small':
        return { icon: 32, fontSize: '1.5rem' };
      case 'large':
        return { icon: 48, fontSize: '2.5rem' };
      default:
        return { icon: 40, fontSize: '2rem' };
    }
  };
  
  const size = getSize();

  return (
    <Box 
      component={Link}
      to="/"
      sx={{
        display: 'flex',
        alignItems: 'center',
        textDecoration: 'none',
        color: color === 'primary' ? 'primary.main' : color,
      }}
    >
      <Box sx={{ position: 'relative', mr: showText ? 1.5 : 0 }}>
        <FaceIcon
          sx={{
            fontSize: size.icon * 1.1,
            color: color === 'primary' ? 'primary.main' : color,
          }}
        />
        <ChildCareIcon
          sx={{
            position: 'absolute',
            top: -5,
            right: -5,
            fontSize: size.icon * 0.7,
            color: color === 'primary' ? 'primary.light' : color,
          }}
        />
      </Box>
      {showText && (
        <Typography 
          variant="h4" 
          component="span"
          sx={{ 
            fontWeight: 'bold',
            fontSize: size.fontSize,
            letterSpacing: 1,
          }}
        >
          Kivity
        </Typography>
      )}
    </Box>
  );
};

export default Logo; 