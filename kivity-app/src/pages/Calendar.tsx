import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

const Calendar: React.FC = () => {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Activity Calendar
      </Typography>
      
      <Paper sx={{ p: 3, height: '600px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Typography variant="body1" color="text.secondary">
          Calendar view will be implemented with FullCalendar integration.
        </Typography>
      </Paper>
    </Box>
  );
};

export default Calendar; 