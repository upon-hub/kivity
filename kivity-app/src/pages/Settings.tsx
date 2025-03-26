import React from 'react';
import { useAuth } from '../index';

const Settings: React.FC = () => {
  const { user } = useAuth();

  return (
    <div style={{ padding: '20px' }}>
      <h1>Settings</h1>
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px',
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Application Settings</h2>
        
        <div style={{ marginTop: '20px' }}>
          <h3>Notifications</h3>
          <div style={{ marginTop: '10px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center',
              marginBottom: '10px',
              cursor: 'pointer'
            }}>
              <input 
                type="checkbox" 
                defaultChecked={true}
                style={{ marginRight: '10px' }}
              />
              Email Notifications
            </label>
            
            <label style={{ 
              display: 'flex', 
              alignItems: 'center',
              cursor: 'pointer'
            }}>
              <input 
                type="checkbox" 
                defaultChecked={true}
                style={{ marginRight: '10px' }}
              />
              Push Notifications
            </label>
          </div>
        </div>

        <div style={{ marginTop: '30px' }}>
          <h3>Theme</h3>
          <select 
            style={{ 
              marginTop: '10px',
              padding: '8px',
              borderRadius: '4px',
              border: '1px solid #ccc',
              width: '200px'
            }}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System Default</option>
          </select>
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
            marginTop: '30px'
          }}
        >
          Save Settings
        </button>
      </div>
    </div>
  );
};

export default Settings; 