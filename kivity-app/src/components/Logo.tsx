import React from 'react';
import { Box, Typography } from '@mui/material';
import { SvgIcon } from '@mui/material';
import { ChildCare as ChildCareIcon } from '@mui/icons-material';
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
        return { icon: 64, fontSize: '2.5rem' };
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
      <SvgIcon 
        component={ChildCareIcon} 
        sx={{ 
          fontSize: size.icon,
          mr: showText ? 1 : 0 
        }}
        color={color === 'primary' ? 'primary' : 'inherit'}
      />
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