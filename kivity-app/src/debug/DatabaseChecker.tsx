import React, { useEffect, useState } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Button, 
  CircularProgress, 
  List, 
  ListItem, 
  ListItemText,
  Divider,
  Container,
  Card,
  CardContent,
  Alert
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { db, collection, getDocs, query, where } from '../config/firebase';

const DatabaseChecker: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [children, setChildren] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [dbInfo, setDbInfo] = useState<any>({});
  const [error, setError] = useState<string | null>(null);

  const checkDatabase = async () => {
    if (!user) {
      console.log('No user authenticated');
      setError('No user authenticated. Please log in first.');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      console.log('Checking database for user:', user.uid);
      
      // Database info
      setDbInfo({
        userId: user.uid,
        email: user.email,
        authenticated: true,
        timestamp: new Date().toISOString()
      });
      
      // Check children collection
      const childrenRef = collection(db, 'childProfiles');
      const childrenQuery = query(childrenRef, where("parentId", "==", user.uid));
      const childrenSnapshot = await getDocs(childrenQuery);
      
      const childrenData = childrenSnapshot.docs.map(doc => {
        return {
          id: doc.id,
          ...doc.data()
        };
      });
      
      console.log('Children found:', childrenData.length);
      setChildren(childrenData);
      
      // Check activities collection
      const activitiesRef = collection(db, 'activities');
      const activitiesQuery = query(activitiesRef, where("parentId", "==", user.uid));
      const activitiesSnapshot = await getDocs(activitiesQuery);
      
      const activitiesData = activitiesSnapshot.docs.map(doc => {
        return {
          id: doc.id,
          ...doc.data()
        };
      });
      
      console.log('Activities found:', activitiesData.length);
      setActivities(activitiesData);
      
    } catch (error) {
      console.error('Error checking database:', error);
      setError('Error fetching data: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkDatabase();
  }, [user]);

  return (
    <Container maxWidth="md">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Database Checker Tool
        </Typography>
        
        <Typography color="text.secondary" paragraph>
          This tool allows you to check the current database state and verify your data is being saved correctly.
        </Typography>
        
        <Button 
          variant="contained" 
          onClick={checkDatabase} 
          disabled={loading}
          sx={{ mb: 3 }}
        >
          {loading ? 'Loading...' : 'Refresh Database Info'}
        </Button>
        
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
            <CircularProgress />
          </Box>
        )}
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}
        
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>User Info</Typography>
            <Typography>User ID: {dbInfo.userId || 'Not authenticated'}</Typography>
            <Typography>Email: {dbInfo.email || 'Not available'}</Typography>
            <Typography>Timestamp: {dbInfo.timestamp || 'Not available'}</Typography>
          </CardContent>
        </Card>
        
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Children in Database ({children.length})
          </Typography>
          
          {children.length === 0 ? (
            <Typography color="text.secondary">No children found in database</Typography>
          ) : (
            <List>
              {children.map((child, index) => (
                <React.Fragment key={child.id}>
                  {index > 0 && <Divider />}
                  <ListItem alignItems="flex-start">
                    <ListItemText
                      primary={`${child.name || 'Unnamed'} (ID: ${child.id})`}
                      secondary={
                        <>
                          <Typography component="span" variant="body2" color="text.primary">
                            Parent ID: {child.parentId}<br />
                            Created: {child.createdAt}<br />
                            Updated: {child.updatedAt}
                          </Typography>
                          <Box component="pre" sx={{ mt: 1, fontSize: '0.75rem', overflowX: 'auto' }}>
                            {JSON.stringify(child, null, 2)}
                          </Box>
                        </>
                      }
                    />
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          )}
        </Paper>
        
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Activities in Database ({activities.length})
          </Typography>
          
          {activities.length === 0 ? (
            <Typography color="text.secondary">No activities found in database</Typography>
          ) : (
            <List>
              {activities.map((activity, index) => (
                <React.Fragment key={activity.id}>
                  {index > 0 && <Divider />}
                  <ListItem alignItems="flex-start">
                    <ListItemText
                      primary={`${activity.title || 'Untitled'} (ID: ${activity.id})`}
                      secondary={
                        <>
                          <Typography component="span" variant="body2" color="text.primary">
                            Child ID: {activity.childId}<br />
                            Date: {activity.date}<br />
                            Time: {activity.startTime} - {activity.endTime}
                          </Typography>
                          <Box component="pre" sx={{ mt: 1, fontSize: '0.75rem', overflowX: 'auto' }}>
                            {JSON.stringify(activity, null, 2)}
                          </Box>
                        </>
                      }
                    />
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          )}
        </Paper>
      </Box>
    </Container>
  );
};

export default DatabaseChecker; 