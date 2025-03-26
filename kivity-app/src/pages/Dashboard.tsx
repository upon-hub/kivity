import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../index';

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <div style={{ padding: '20px' }}>
      <h1>Welcome, {user?.name || 'User'}!</h1>
      
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
        gap: '20px',
        marginTop: '20px'
      }}>
        <Link to="/children" style={{ textDecoration: 'none' }}>
          <div style={{ 
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            color: '#333'
          }}>
            <h2>Children</h2>
            <p>Manage your children's profiles</p>
          </div>
        </Link>

        <Link to="/activities" style={{ textDecoration: 'none' }}>
          <div style={{ 
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            color: '#333'
          }}>
            <h2>Activities</h2>
            <p>Schedule and manage activities</p>
          </div>
        </Link>

        <Link to="/calendar" style={{ textDecoration: 'none' }}>
          <div style={{ 
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            color: '#333'
          }}>
            <h2>Calendar</h2>
            <p>View your schedule</p>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard; 