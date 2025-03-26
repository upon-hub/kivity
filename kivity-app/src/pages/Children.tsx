import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../index.tsx';

const Children: React.FC = () => {
  const { user } = useAuth();

  return (
    <div style={{ padding: '20px' }}>
      <h1>Children Management</h1>
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px',
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Your Children</h2>
        <p>Add and manage your children's profiles here.</p>
        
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
          Add Child
        </button>
      </div>
    </div>
  );
};

export default Children;