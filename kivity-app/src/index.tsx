import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// Simple Avatar Menu component
const UserAvatarMenu = ({ setActiveTab }: { setActiveTab: (tab: string) => void }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setMenuOpen(false);
  };
  
  return (
    <div style={{ position: 'relative' }}>
      <button 
        onClick={() => setMenuOpen(!menuOpen)}
        style={{ 
          width: 38, 
          height: 38, 
          borderRadius: '50%', 
          backgroundColor: '#34A853',
          color: 'white',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
        DU
      </button>
      
      {menuOpen && (
        <div style={{
          position: 'absolute',
          top: '45px',
          right: 0,
          backgroundColor: 'white',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          borderRadius: '8px',
          width: '200px',
          zIndex: 10,
          overflow: 'hidden'
        }}>
          <div style={{ padding: '10px 15px', borderBottom: '1px solid #eee' }}>
            <p style={{ margin: '5px 0', fontWeight: 'bold', color: '#333' }}>Developer User</p>
            <p style={{ margin: '5px 0', fontSize: '14px', color: '#666' }}>dev@example.com</p>
          </div>
          <button 
            onClick={() => handleTabChange('profile')}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #eee',
              color: '#333',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Profile
          </button>
          <button 
            onClick={() => handleTabChange('settings')}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #eee',
              color: '#333',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Settings
          </button>
          <button 
            onClick={() => handleTabChange('about')}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #eee',
              color: '#333',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            About
          </button>
          <button 
            onClick={() => {
              // In a real app, this would call a logout function
              alert('Logout functionality would be implemented here');
            }}
            style={{ 
              display: 'block', 
              width: '100%',
              textAlign: 'left',
              padding: '12px 15px', 
              backgroundColor: 'transparent',
              border: 'none',
              color: '#EA4335',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

const SimpleApp = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  // Settings state
  const [darkMode, setDarkMode] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [calendarSync, setCalendarSync] = useState(false);
  
  return (
    <div style={{ 
      fontFamily: 'Arial, sans-serif',
      margin: 0,
      padding: 0,
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <header style={{ 
        backgroundColor: '#4285F4', 
        color: 'white',
        padding: '1rem',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '24px' }}>Kivity</h1>
            <p style={{ margin: '5px 0 0 0', fontSize: '14px' }}>After-School Activity Scheduler</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <nav style={{ marginRight: '20px' }}>
              <button 
                onClick={() => setActiveTab('dashboard')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: 'white', 
                  marginRight: '15px', 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'dashboard' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: '16px'
                }}
              >
                Dashboard
              </button>
              <button 
                onClick={() => setActiveTab('children')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: 'white', 
                  marginRight: '15px', 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'children' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: '16px'
                }}
              >
                Children
              </button>
              <button 
                onClick={() => setActiveTab('activities')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: 'white', 
                  marginRight: '15px', 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'activities' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: '16px'
                }}
              >
                Activities
              </button>
              <button 
                onClick={() => setActiveTab('profile')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: 'white', 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'profile' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: '16px'
                }}
              >
                Profile
              </button>
            </nav>
            <UserAvatarMenu setActiveTab={setActiveTab} />
          </div>
        </div>
      </header>
      
      <main style={{ flex: 1, maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
        {activeTab === 'dashboard' && (
          <>
            <h2>Dashboard</h2>
            <p>Welcome to your Kivity dashboard! Manage your children's activities all in one place.</p>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
              gap: '20px',
              marginTop: '20px'
            }}>
              <div 
                onClick={() => setActiveTab('children')}
                style={{ 
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                }}
              >
                <h3>Children</h3>
                <p>Manage your children's profiles</p>
              </div>
              
              <div 
                onClick={() => setActiveTab('activities')}
                style={{ 
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                }}
              >
                <h3>Activities</h3>
                <p>Schedule and manage activities</p>
              </div>
              
              <div 
                onClick={() => setActiveTab('calendar')}
                style={{ 
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                }}
              >
                <h3>Calendar</h3>
                <p>View your schedule</p>
              </div>
            </div>
          </>
        )}
        
        {activeTab === 'children' && (
          <>
            <h2>Children</h2>
            <p>Manage your children's profiles here.</p>
            <button style={{ 
              backgroundColor: '#4285F4', 
              color: 'white', 
              border: 'none', 
              padding: '10px 15px', 
              borderRadius: '4px',
              cursor: 'pointer',
              marginTop: '20px'
            }}>
              Add Child
            </button>
          </>
        )}
        
        {activeTab === 'activities' && (
          <>
            <h2>Activities</h2>
            <p>Schedule and manage activities for your children.</p>
            <button style={{ 
              backgroundColor: '#4285F4', 
              color: 'white', 
              border: 'none', 
              padding: '10px 15px', 
              borderRadius: '4px',
              cursor: 'pointer',
              marginTop: '20px'
            }}>
              Add Activity
            </button>
          </>
        )}
        
        {activeTab === 'profile' && (
          <>
            <h2>Profile</h2>
            <p>Manage your personal profile and account settings.</p>
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px'
            }}>
              <h3>Personal Information</h3>
              <div style={{ marginTop: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Name
                </label>
                <input
                  type="text"
                  defaultValue="Developer User"
                  style={{
                    width: '100%',
                    maxWidth: '300px',
                    padding: '8px',
                    border: '1px solid #ddd',
                    borderRadius: '4px'
                  }}
                />
              </div>
              <div style={{ marginTop: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Email
                </label>
                <input
                  type="email"
                  defaultValue="dev@example.com"
                  style={{
                    width: '100%',
                    maxWidth: '300px',
                    padding: '8px',
                    border: '1px solid #ddd',
                    borderRadius: '4px'
                  }}
                />
              </div>
              <button style={{ 
                backgroundColor: '#4285F4', 
                color: 'white', 
                border: 'none', 
                padding: '10px 15px', 
                borderRadius: '4px',
                cursor: 'pointer',
                marginTop: '20px'
              }}>
                Save Changes
              </button>
            </div>
          </>
        )}
        
        {activeTab === 'settings' && (
          <>
            <h2>Settings</h2>
            <p>Customize your app preferences.</p>
            
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px'
            }}>
              <h3>Appearance</h3>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                marginTop: '10px' 
              }}>
                <input 
                  type="checkbox" 
                  id="darkMode" 
                  checked={darkMode} 
                  onChange={() => setDarkMode(!darkMode)}
                  style={{ marginRight: '10px' }}
                />
                <label htmlFor="darkMode">Dark Mode</label>
              </div>
            </div>
            
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px'
            }}>
              <h3>Notifications</h3>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                marginTop: '10px' 
              }}>
                <input 
                  type="checkbox" 
                  id="emailNotifications" 
                  checked={emailNotifications} 
                  onChange={() => setEmailNotifications(!emailNotifications)}
                  style={{ marginRight: '10px' }}
                />
                <label htmlFor="emailNotifications">Email Notifications</label>
              </div>
            </div>
            
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px'
            }}>
              <h3>Calendar Integration</h3>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                marginTop: '10px' 
              }}>
                <input 
                  type="checkbox" 
                  id="calendarSync" 
                  checked={calendarSync} 
                  onChange={() => setCalendarSync(!calendarSync)}
                  style={{ marginRight: '10px' }}
                />
                <label htmlFor="calendarSync">Sync with external calendars</label>
              </div>
            </div>
            
            <button style={{ 
              backgroundColor: '#4285F4', 
              color: 'white', 
              border: 'none', 
              padding: '10px 15px', 
              borderRadius: '4px',
              cursor: 'pointer',
              marginTop: '20px'
            }}>
              Save Settings
            </button>
          </>
        )}
        
        {activeTab === 'about' && (
          <>
            <h2>About Kivity</h2>
            <p>Your solution for managing after-school activities.</p>
            
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px'
            }}>
              <h3>Our Mission</h3>
              <p>
                Kivity is designed to help parents manage and coordinate their children's after-school activities.
                We understand the challenges of juggling multiple schedules, coordinating with co-parents, and ensuring
                your children get to enjoy their activities without the stress of scheduling conflicts.
              </p>
              <p>
                Our goal is to simplify the organization of your family's busy schedule, reduce the mental load
                of activity management, and help you focus on what matters most - enjoying quality time with your children.
              </p>
            </div>
            
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px'
            }}>
              <h3>Key Features</h3>
              <ul style={{ paddingLeft: '20px' }}>
                <li style={{ margin: '10px 0' }}>Multiple children profiles with color coding</li>
                <li style={{ margin: '10px 0' }}>Activity scheduling and management</li>
                <li style={{ margin: '10px 0' }}>Calendar integration and conflict detection</li>
                <li style={{ margin: '10px 0' }}>Co-parent coordination</li>
                <li style={{ margin: '10px 0' }}>PDF exports for schedules</li>
              </ul>
            </div>
            
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px'
            }}>
              <h3>Contact Us</h3>
              <p>
                We're constantly working to improve Kivity. If you have any questions, suggestions, or feedback,
                please reach out to us at <strong>support@kivity.com</strong>.
              </p>
            </div>
          </>
        )}
        
        {activeTab === 'calendar' && (
          <>
            <h2>Calendar</h2>
            <p>View and manage your schedule in calendar format.</p>
            
            <div style={{ 
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginTop: '20px',
              minHeight: '400px'
            }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
              }}>
                <h3 style={{ margin: 0 }}>March 2025</h3>
                <div>
                  <button style={{ 
                    backgroundColor: 'transparent',
                    border: '1px solid #ddd',
                    padding: '5px 15px',
                    marginRight: '10px',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}>
                    Today
                  </button>
                  <button style={{ 
                    backgroundColor: 'transparent',
                    border: '1px solid #ddd',
                    padding: '5px 10px',
                    marginRight: '5px',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}>
                    &lt;
                  </button>
                  <button style={{ 
                    backgroundColor: 'transparent',
                    border: '1px solid #ddd',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}>
                    &gt;
                  </button>
                </div>
              </div>
              
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #eee' }}>Sun</th>
                    <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #eee' }}>Mon</th>
                    <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #eee' }}>Tue</th>
                    <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #eee' }}>Wed</th>
                    <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #eee' }}>Thu</th>
                    <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #eee' }}>Fri</th>
                    <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #eee' }}>Sat</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Sample calendar data - Week 1 */}
                  <tr>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>1</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>2</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>3</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>4</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>5</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>6</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>7</div>
                    </td>
                  </tr>
                  {/* Week 2 with sample activities */}
                  <tr>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>8</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>9</div>
                      <div style={{ 
                        backgroundColor: '#4285F4', 
                        color: 'white', 
                        padding: '2px 5px', 
                        borderRadius: '3px', 
                        fontSize: '12px',
                        marginBottom: '2px'
                      }}>
                        Soccer 4-5pm
                      </div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>10</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>11</div>
                      <div style={{ 
                        backgroundColor: '#34A853', 
                        color: 'white', 
                        padding: '2px 5px', 
                        borderRadius: '3px', 
                        fontSize: '12px',
                        marginBottom: '2px'
                      }}>
                        Piano 3-4pm
                      </div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>12</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>13</div>
                    </td>
                    <td style={{ padding: '10px', height: '80px', verticalAlign: 'top', border: '1px solid #eee' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>14</div>
                    </td>
                  </tr>
                </tbody>
              </table>
              
              <button style={{ 
                backgroundColor: '#4285F4', 
                color: 'white', 
                border: 'none', 
                padding: '10px 15px', 
                borderRadius: '4px',
                cursor: 'pointer',
                marginTop: '20px'
              }}>
                Add Event
              </button>
            </div>
          </>
        )}
      </main>
      
      <footer style={{ 
        backgroundColor: '#4285F4', 
        color: 'white',
        padding: '1rem',
        marginTop: 'auto'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <p>© 2025 Kivity - After-School Activity Scheduler</p>
          <div style={{ marginTop: '10px' }}>
            <button 
              onClick={() => setActiveTab('about')}
              style={{ 
                backgroundColor: 'transparent',
                border: 'none',
                color: 'white',
                margin: '0 10px', 
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              About
            </button>
            <span style={{ color: 'rgba(255,255,255,0.7)' }}>|</span>
            <button 
              onClick={() => setActiveTab('dashboard')}
              style={{ 
                backgroundColor: 'transparent',
                border: 'none',
                color: 'white',
                margin: '0 10px', 
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Home
            </button>
            <span style={{ color: 'rgba(255,255,255,0.7)' }}>|</span>
            <button 
              onClick={() => setActiveTab('settings')}
              style={{ 
                backgroundColor: 'transparent',
                border: 'none',
                color: 'white',
                margin: '0 10px', 
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <SimpleApp />
  </React.StrictMode>
); 