import React from 'react';
import { Box, Container, Typography, Link } from '@mui/material';
import Logo from '../Logo';

const Footer: React.FC = () => {
  return (
    <Box
      component="footer"
      sx={{
        py: 3,
        px: 2,
        mt: 'auto',
        backgroundColor: (theme) => theme.palette.background.paper,
      }}
    >
      <Container maxWidth="sm">
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
          <Logo variant="small" showText={false} />
        </Box>
        <Typography variant="body2" color="text.secondary" align="center">
          {'© '}
          {new Date().getFullYear()}{' '}
          <Link color="inherit" href="#">
            Kivity
          </Link>
          {' - Child Activity Manager'}
        </Typography>
        <Typography variant="caption" color="text.secondary" align="center" display="block" sx={{ mt: 1 }}>
          Version 0.1.0
        </Typography>
      </Container>
    </Box>
  );
};

export default Footer; 