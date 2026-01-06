import React, { useState, useEffect } from 'react';
import { Box, Button, Typography, Paper, Card, CardContent, Chip } from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { getAllAccessibleActivities } from '../services/activityService';

const ChildrenPageDiagnostic: React.FC = () => {
  const { user } = useAuth();
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runDiagnostics = async () => {
    if (!user) {
      setDiagnostics({ error: 'No user logged in' });
      return;
    }

    setLoading(true);
    try {
      console.log('=== CHILDREN PAGE DIAGNOSTICS ===');
      console.log('User ID:', user.uid);
      console.log('User Email:', user.email);

      // Fetch children
      const children = await getAllAccessibleChildProfiles(user.uid);
      console.log('Children fetched:', children.length);
      console.log('Children data:', children);

      // Fetch activities
      const activities = await getAllAccessibleActivities(user.uid);
      console.log('Activities fetched:', activities.length);
      console.log('Activities data:', activities);

      // Analyze activity-child relationships
      const analysis = activities.map(activity => ({
        id: activity.id,
        title: activity.title,
        date: activity.date,
        childId: activity.childId || 'NONE',
        children: activity.children || [],
        hasChildLink: !!(activity.childId || (activity.children && activity.children.length > 0))
      }));

      // Check for this week's activities
      const today = new Date();
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      const thisWeekActivities = activities.filter(activity => {
        const activityDate = new Date(activity.date);
        return activityDate >= startOfWeek && activityDate <= endOfWeek;
      });

      console.log('This week range:', { start: startOfWeek, end: endOfWeek });
      console.log('This week activities:', thisWeekActivities.length);

      setDiagnostics({
        user: {
          uid: user.uid,
          email: user.email
        },
        children: {
          count: children.length,
          data: children.map(c => ({
            id: c.id,
            name: c.name,
            parentId: c.parentId
          }))
        },
        activities: {
          total: activities.length,
          thisWeek: thisWeekActivities.length,
          withChildLink: analysis.filter(a => a.hasChildLink).length,
          withoutChildLink: analysis.filter(a => !a.hasChildLink).length,
          sample: analysis.slice(0, 5)
        },
        dateRange: {
          weekStart: startOfWeek.toISOString(),
          weekEnd: endOfWeek.toISOString(),
          today: today.toISOString()
        }
      });
    } catch (error) {
      console.error('Diagnostic error:', error);
      setDiagnostics({ error: error instanceof Error ? error.message : 'Unknown error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          🔍 Children Page Diagnostics
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Click the button below to run diagnostics and check what data is being loaded.
        </Typography>
        <Button
          variant="contained"
          onClick={runDiagnostics}
          disabled={loading || !user}
        >
          {loading ? 'Running...' : 'Run Diagnostics'}
        </Button>
      </Paper>

      {diagnostics && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Diagnostic Results
            </Typography>

            {diagnostics.error ? (
              <Typography color="error">{diagnostics.error}</Typography>
            ) : (
              <Box>
                {/* User Info */}
                <Paper sx={{ p: 2, mb: 2, bgcolor: 'info.light' }}>
                  <Typography variant="subtitle1" fontWeight="bold">User Information</Typography>
                  <Typography variant="body2">UID: {diagnostics.user?.uid}</Typography>
                  <Typography variant="body2">Email: {diagnostics.user?.email}</Typography>
                </Paper>

                {/* Children */}
                <Paper sx={{ p: 2, mb: 2, bgcolor: 'success.light' }}>
                  <Typography variant="subtitle1" fontWeight="bold">
                    Children: {diagnostics.children?.count}
                  </Typography>
                  {diagnostics.children?.data.map((child: any) => (
                    <Box key={child.id} sx={{ mt: 1 }}>
                      <Chip label={`${child.name} (ID: ${child.id?.substring(0, 8)}...)`} size="small" />
                    </Box>
                  ))}
                  {diagnostics.children?.count === 0 && (
                    <Typography color="warning.main" sx={{ mt: 1 }}>
                      ⚠️ No children found! Create a child profile first.
                    </Typography>
                  )}
                </Paper>

                {/* Activities */}
                <Paper sx={{ p: 2, mb: 2, bgcolor: 'warning.light' }}>
                  <Typography variant="subtitle1" fontWeight="bold">Activities</Typography>
                  <Typography variant="body2">Total Activities: {diagnostics.activities?.total}</Typography>
                  <Typography variant="body2">This Week: {diagnostics.activities?.thisWeek}</Typography>
                  <Typography variant="body2">With Child Link: {diagnostics.activities?.withChildLink}</Typography>
                  <Typography variant="body2" color="error">
                    Without Child Link: {diagnostics.activities?.withoutChildLink}
                  </Typography>

                  {diagnostics.activities?.total === 0 && (
                    <Typography color="warning.main" sx={{ mt: 1 }}>
                      ⚠️ No activities found! Create activities to see metrics.
                    </Typography>
                  )}

                  {diagnostics.activities?.thisWeek === 0 && diagnostics.activities?.total > 0 && (
                    <Typography color="warning.main" sx={{ mt: 1 }}>
                      ⚠️ No activities THIS WEEK! Activities exist but are outside the current week range.
                    </Typography>
                  )}

                  {diagnostics.activities?.withoutChildLink > 0 && (
                    <Typography color="error" sx={{ mt: 1 }}>
                      ⚠️ {diagnostics.activities?.withoutChildLink} activities have NO child link!
                      These won't appear in children metrics.
                    </Typography>
                  )}

                  {diagnostics.activities?.sample && diagnostics.activities?.sample.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="caption" display="block" gutterBottom>
                        Sample Activities:
                      </Typography>
                      {diagnostics.activities.sample.map((activity: any) => (
                        <Box key={activity.id} sx={{ mt: 1, p: 1, bgcolor: 'background.paper', borderRadius: 1 }}>
                          <Typography variant="caption" display="block">
                            📌 {activity.title} ({activity.date})
                          </Typography>
                          <Typography variant="caption" display="block" color={activity.hasChildLink ? 'success.main' : 'error.main'}>
                            Child Link: {activity.hasChildLink ? '✅ Yes' : '❌ None'}
                            {activity.childId !== 'NONE' && ` (ID: ${activity.childId})`}
                            {activity.children.length > 0 && ` (Children: ${activity.children.length})`}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  )}
                </Paper>

                {/* Date Range */}
                <Paper sx={{ p: 2, bgcolor: 'grey.100' }}>
                  <Typography variant="subtitle1" fontWeight="bold">Current Week Range</Typography>
                  <Typography variant="caption" display="block">
                    Start: {new Date(diagnostics.dateRange?.weekStart).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" display="block">
                    End: {new Date(diagnostics.dateRange?.weekEnd).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                    Today: {new Date(diagnostics.dateRange?.today).toLocaleString()}
                  </Typography>
                </Paper>

                {/* Summary */}
                <Paper sx={{ p: 2, mt: 2, bgcolor: 'primary.light' }}>
                  <Typography variant="subtitle1" fontWeight="bold">💡 Summary</Typography>
                  {diagnostics.children?.count === 0 && (
                    <Typography variant="body2" color="error">
                      ❌ ISSUE: No children profiles exist. Create children first!
                    </Typography>
                  )}
                  {diagnostics.activities?.total === 0 && (
                    <Typography variant="body2" color="error">
                      ❌ ISSUE: No activities exist. Create activities to see metrics!
                    </Typography>
                  )}
                  {diagnostics.activities?.thisWeek === 0 && diagnostics.activities?.total > 0 && (
                    <Typography variant="body2" color="warning.main">
                      ⚠️ ISSUE: Activities exist but none are scheduled for THIS WEEK.
                      The children page shows THIS WEEK's metrics only.
                    </Typography>
                  )}
                  {diagnostics.activities?.withoutChildLink > 0 && (
                    <Typography variant="body2" color="error">
                      ❌ ISSUE: Some activities have no child link.
                      Edit these activities and assign them to children.
                    </Typography>
                  )}
                  {diagnostics.children?.count > 0 && diagnostics.activities?.thisWeek > 0 && diagnostics.activities?.withoutChildLink === 0 && (
                    <Typography variant="body2" color="success.main">
                      ✅ Everything looks good! Data should be displaying on the Children page.
                    </Typography>
                  )}
                </Paper>
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default ChildrenPageDiagnostic;
