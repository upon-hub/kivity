import React from 'react';
import { Box } from '@mui/material';

interface DeviceMockupProps {
  device: 'phone' | 'laptop';
  children: React.ReactNode;
  isDarkMode?: boolean;
}

const DeviceMockup: React.FC<DeviceMockupProps> = ({ device, children, isDarkMode = false }) => {
  const frameColor = isDarkMode ? '#2A2A2E' : '#1C1C1E';
  const frameBorder = isDarkMode ? '#3A3A3E' : '#333';

  if (device === 'phone') {
    return (
      <Box
        sx={{
          width: { xs: 200, sm: 220, md: 240 },
          borderRadius: '28px',
          border: `3px solid ${frameBorder}`,
          background: frameColor,
          p: '3px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          overflow: 'hidden',
        }}
      >
        {/* Notch */}
        <Box
          sx={{
            width: 80,
            height: 6,
            borderRadius: 3,
            background: frameBorder,
            mx: 'auto',
            mt: '6px',
            mb: '4px',
          }}
        />
        {/* Screen */}
        <Box
          sx={{
            borderRadius: '20px',
            overflow: 'hidden',
            background: isDarkMode ? '#0f172a' : '#fff',
          }}
        >
          {children}
        </Box>
        {/* Home bar */}
        <Box
          sx={{
            width: 48,
            height: 4,
            borderRadius: 2,
            background: frameBorder,
            mx: 'auto',
            my: '6px',
          }}
        />
      </Box>
    );
  }

  // Laptop
  return (
    <Box
      sx={{
        width: { xs: 320, sm: 400, md: 460 },
        borderRadius: '12px 12px 0 0',
        border: `3px solid ${frameBorder}`,
        borderBottom: 'none',
        background: frameColor,
        p: '3px',
        pb: 0,
        boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
      }}
    >
      {/* Camera dot */}
      <Box
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: '#555',
          mx: 'auto',
          mt: '4px',
          mb: '4px',
        }}
      />
      {/* Screen */}
      <Box
        sx={{
          borderRadius: '6px 6px 0 0',
          overflow: 'hidden',
          background: isDarkMode ? '#0f172a' : '#fff',
        }}
      >
        {children}
      </Box>
      {/* Chin / base */}
      <Box
        sx={{
          height: 16,
          background: frameColor,
          borderTop: `1px solid ${frameBorder}`,
          borderRadius: '0 0 4px 4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          sx={{
            width: 32,
            height: 3,
            borderRadius: 2,
            background: '#555',
          }}
        />
      </Box>
    </Box>
  );
};

export default DeviceMockup;
