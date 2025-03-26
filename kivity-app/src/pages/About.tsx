import React from 'react';
import { Box, Typography, Paper, Grid, Card, CardContent, Avatar } from '@mui/material';
import { School as SchoolIcon, ChildCare as ChildCareIcon, Schedule as ScheduleIcon } from '@mui/icons-material';

const About: React.FC = () => {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        About Kivity
      </Typography>
      
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom color="primary">
          Our Mission
        </Typography>
        <Typography variant="body1" paragraph>
          Kivity is designed to help parents manage and coordinate their children's after-school activities.
          We understand the challenges of juggling multiple schedules, coordinating with co-parents, and ensuring
          your children get to enjoy their activities without the stress of scheduling conflicts.
        </Typography>
        <Typography variant="body1">
          Our goal is to simplify the organization of your family's busy schedule, reduce the mental load
          of activity management, and help you focus on what matters most - enjoying quality time with your children.
        </Typography>
      </Paper>
      
      <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
        Key Features
      </Typography>
      
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <ChildCareIcon />
                </Avatar>
                <Typography variant="h6">
                  Multiple Children Profiles
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Create individual profiles for each of your children with color-coding for easy visual identification.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'secondary.main', mr: 2 }}>
                  <ScheduleIcon />
                </Avatar>
                <Typography variant="h6">
                  Calendar Synchronization
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Sync activities with your preferred calendar app to keep all your schedules in one place.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'info.main', mr: 2 }}>
                  <SchoolIcon />
                </Avatar>
                <Typography variant="h6">
                  Co-Parent Coordination
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Share schedules with co-parents and caregivers to ensure everyone is on the same page.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom color="primary">
          Contact Us
        </Typography>
        <Typography variant="body1">
          We're constantly working to improve Kivity. If you have any questions, suggestions, or feedback,
          please don't hesitate to reach out to us at <strong>support@kivity.app</strong>.
        </Typography>
      </Paper>
    </Box>
  );
};

export default About; 