import React from 'react';
import { Box, Typography, Stack, Chip } from '@mui/material';

const Footer: React.FC = () => {
  return (
    <Box
      component="footer"
      sx={{ py: 2, borderTop: 1, borderColor: 'divider', textAlign: 'center' }}
    >
      <Stack direction="row" justifyContent="center" alignItems="center" spacing={2}>
        <Typography variant="caption" color="text.secondary">
          © {new Date().getFullYear()} Kivity. All rights reserved.
        </Typography>
        <Chip
          label="v1.10.9"
          size="small"
          variant="outlined"
          sx={{ fontSize: '0.7rem', height: 22 }}
        />
      </Stack>
    </Box>
  );
};

export default Footer;
