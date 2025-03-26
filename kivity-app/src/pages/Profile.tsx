import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../index.tsx';

const Profile: React.FC = () => {
  const { user } = useAuth();

  return (
    <div style={{ padding: '20px' }}>
      <h1>User Profile</h1>
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px',
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Profile Information</h2>
        <div style={{ marginTop: '20px' }}>
          <p><strong>Name:</strong> {user?.name || 'Not set'}</p>
          <p><strong>Email:</strong> {user?.email || 'Not set'}</p>
        </div>
        
        <button 
          style={{ 
            padding: '10px 20px',
            backgroundColor: '#4a6da7',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '16px',
            marginTop: '20px'
          }}
        >
          Edit Profile
        </button>
      </div>
    </div>
  );
};

export default Profile; 