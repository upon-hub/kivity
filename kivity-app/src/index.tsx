import React, { useState, createContext, useContext } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Children from './pages/Children.tsx';
import Profile from './pages/Profile.tsx';
import Activities from './pages/Activities.tsx';

// Create a simple auth context for development
interface AuthContextType {
  isAuthenticated: boolean;
  user: { name: string; email: string } | null;
  login: (email: string, password: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  login: () => {},
  logout: () => {}
});

// Make useAuth available to be imported by other components
export const useAuth = () => useContext(AuthContext);

// AuthProvider component
const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const navigate = useNavigate();

  const login = (email: string, password: string) => {
    // In development, we just set the user without validation
    setIsAuthenticated(true);
    setUser({ name: email.split('@')[0], email });
    navigate('/dashboard');
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Protected Route component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

// Simple Login component
const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();

  const handleLogin = () => {
    if (email && password) {
      login(email, password);
    } else {
      alert('Please enter both email and password');
    }
  };

  const handleDevLogin = () => {
    login('dev@example.com', 'password');
  };

  return (
    <div style={{ 
      maxWidth: '400px', 
      margin: '50px auto', 
      padding: '30px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
      borderRadius: '8px',
      backgroundColor: 'white' 
    }}>
      <h2 style={{ textAlign: 'center', marginBottom: '24px' }}>Sign in to Kivity</h2>
      
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
          Email Address
        </label>
        <input 
          type="email" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '10px', 
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </div>
      
      <div style={{ marginBottom: '24px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
          Password
        </label>
        <input 
          type="password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '10px', 
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </div>
      
      <button 
        style={{ 
          width: '100%',
          padding: '12px', 
          backgroundColor: '#4a6da7', 
          color: 'white', 
          border: 'none', 
          borderRadius: '4px', 
          cursor: 'pointer',
          fontSize: '16px',
          marginBottom: '16px'
        }}
        onClick={handleLogin}
      >
        Sign In
      </button>
      
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <Link to="/register" style={{ color: '#4a6da7', textDecoration: 'none' }}>
          Don't have an account? Sign Up
        </Link>
      </div>
      
      <div style={{ marginTop: '30px' }}>
        <div style={{ textAlign: 'center', color: '#666', margin: '20px 0', position: 'relative' }}>
          <span style={{ 
            backgroundColor: 'white', 
            padding: '0 10px', 
            position: 'relative', 
            zIndex: 1 
          }}>
            Development Mode
          </span>
          <div style={{ 
            borderTop: '1px solid #eee', 
            position: 'absolute', 
            top: '50%', 
            width: '100%', 
            zIndex: 0 
          }}></div>
        </div>
        
        <button 
          style={{ 
            width: '100%',
            padding: '12px', 
            backgroundColor: '#f50057', 
            color: 'white', 
            border: 'none', 
            borderRadius: '4px', 
            cursor: 'pointer',
            fontSize: '16px'
          }}
          onClick={handleDevLogin}
        >
          Dev Mode Login (No Firebase)
        </button>
        <p style={{ fontSize: '12px', color: '#666', textAlign: 'center', marginTop: '8px' }}>
          For development only - bypasses authentication
        </p>
      </div>
    </div>
  );
};

// Navigation component
const Navigation = () => {
  const { isAuthenticated, logout, user } = useAuth();
  const location = useLocation();
  
  if (!isAuthenticated) return null;
  
  const isActive = (path: string) => location.pathname === path;
  
  const linkStyle = {
    margin: '0 15px',
    textDecoration: 'none',
    color: 'white',
    fontWeight: '500' as const,
    padding: '5px 0',
    position: 'relative' as const,
  };
  
  const activeLinkStyle = {
    ...linkStyle,
    borderBottom: '2px solid white',
  };
  
  return (
    <nav style={{ display: 'flex', alignItems: 'center' }}>
      <div style={{ flex: 1 }}>
        <Link to="/dashboard" style={isActive('/dashboard') ? activeLinkStyle : linkStyle}>
          Dashboard
        </Link>
        <Link to="/children" style={isActive('/children') ? activeLinkStyle : linkStyle}>
          Children
        </Link>
        <Link to="/activities" style={isActive('/activities') ? activeLinkStyle : linkStyle}>
          Activities
        </Link>
        <Link to="/profile" style={isActive('/profile') ? activeLinkStyle : linkStyle}>
          Profile
        </Link>
        <Link to="/about" style={isActive('/about') ? activeLinkStyle : linkStyle}>
          About
        </Link>
        <Link to="/settings" style={isActive('/settings') ? activeLinkStyle : linkStyle}>
          Settings
        </Link>
      </div>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span style={{ color: 'white', marginRight: '15px' }}>
          Hello, {user?.name || 'User'}
        </span>
        <button 
          onClick={logout}
          style={{
            backgroundColor: 'transparent',
            border: '1px solid white',
            color: 'white',
            padding: '5px 15px',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

// Register component
const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const { login } = useAuth();
  
  const handleRegister = () => {
    if (email && password && name) {
      // In development, we just log the user in after registration
      login(email, password);
    } else {
      alert('Please fill out all fields');
    }
  };
  
  return (
    <div style={{ 
      maxWidth: '400px', 
      margin: '50px auto', 
      padding: '30px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
      borderRadius: '8px',
      backgroundColor: 'white' 
    }}>
      <h2 style={{ textAlign: 'center', marginBottom: '24px' }}>Create a Kivity Account</h2>
      
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
          Full Name
        </label>
        <input 
          type="text" 
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '10px', 
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
          placeholder="e.g. John Smith"
        />
      </div>
      
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
          Email Address
        </label>
        <input 
          type="email" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '10px', 
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
          placeholder="e.g. john@example.com"
        />
      </div>
      
      <div style={{ marginBottom: '24px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
          Password
        </label>
        <input 
          type="password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '10px', 
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
          placeholder="Choose a secure password"
        />
      </div>
      
      <button 
        style={{ 
          width: '100%',
          padding: '12px', 
          backgroundColor: '#4a6da7', 
          color: 'white', 
          border: 'none', 
          borderRadius: '4px', 
          cursor: 'pointer',
          fontSize: '16px',
          marginBottom: '16px'
        }}
        onClick={handleRegister}
      >
        Create Account
      </button>
      
      <div style={{ textAlign: 'center' }}>
        <Link to="/login" style={{ color: '#4a6da7', textDecoration: 'none' }}>
          Already have an account? Sign In
        </Link>
      </div>
    </div>
  );
};

// Dashboard component
const Dashboard = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Dashboard</h1>
      <p>Welcome to your Kivity dashboard! Manage your children's activities all in one place.</p>
      
      <div style={{ 
        display: 'flex', 
        gap: '20px', 
        marginTop: '30px',
        flexWrap: 'wrap'
      }}>
        <div style={{ 
          flex: '1 1 300px', 
          padding: '20px', 
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <h3>Quick Actions</h3>
          <ul style={{ paddingLeft: '20px', lineHeight: '2' }}>
            <li><Link to="/children" style={{ color: '#4a6da7' }}>Manage Children</Link></li>
            <li><Link to="/activities" style={{ color: '#4a6da7' }}>Manage Activities</Link></li>
            <li><Link to="/calendar" style={{ color: '#4a6da7' }}>View Calendar</Link></li>
          </ul>
        </div>
        
        <div style={{ 
          flex: '1 1 300px', 
          padding: '20px', 
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <h3>Upcoming Activities</h3>
          <div style={{ color: '#666', fontStyle: 'italic', marginTop: '10px' }}>
            <p>No activities scheduled yet.</p>
            <Link to="/activities" style={{ 
              display: 'inline-block',
              marginTop: '10px',
              padding: '8px 16px',
              backgroundColor: '#4a6da7',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '4px',
              fontSize: '14px'
            }}>Add Activity</Link>
          </div>
        </div>
        
        <div style={{ 
          flex: '1 1 300px', 
          padding: '20px', 
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <h3>Children</h3>
          <div style={{ color: '#666', fontStyle: 'italic', marginTop: '10px' }}>
            <p>No children profiles created yet.</p>
            <Link to="/children" style={{ 
              display: 'inline-block',
              marginTop: '10px',
              padding: '8px 16px',
              backgroundColor: '#4a6da7',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '4px',
              fontSize: '14px'
            }}>Add Child</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

// About page
const About = () => {
  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>About Kivity</h1>
      <p style={{ fontSize: '18px', lineHeight: '1.6' }}>
        Kivity is an after-school activity scheduler designed to help parents manage and coordinate their children's activities.
      </p>
      
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        marginTop: '30px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Our Mission</h2>
        <p style={{ lineHeight: '1.6' }}>
          Our mission is to simplify the scheduling process for families, reducing the mental load of activity management
          and enabling better coordination between parents, children, and caregivers.
        </p>
      </div>
      
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Features</h2>
        <ul style={{ lineHeight: '1.8' }}>
          <li><strong>Calendar Management:</strong> View all your children's activities in one place</li>
          <li><strong>Activity Scheduling:</strong> Create and manage recurring activities</li>
          <li><strong>Child Profiles:</strong> Organize activities by child with color coding</li>
          <li><strong>PDF Exports:</strong> Create printable schedules for reference</li>
          <li><strong>Co-Parent Coordination:</strong> Share schedules with other family members (Premium)</li>
          <li><strong>Conflict Detection:</strong> Get alerts when activities overlap (Premium)</li>
        </ul>
      </div>
      
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Development Status</h2>
        <p style={{ lineHeight: '1.6' }}>
          Kivity is currently in development. This is a preview version designed to demonstrate the core functionality.
        </p>
      </div>
    </div>
  );
};

// Settings page
const Settings = () => {
  const { user } = useAuth();
  
  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Settings</h1>
      
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Account Information</h2>
        <div style={{ marginTop: '20px' }}>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Name:</strong> {user?.name}</p>
          <p><strong>Account Type:</strong> Free Tier (Development)</p>
        </div>
      </div>
      
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Preferences</h2>
        <div style={{ marginTop: '20px' }}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              Default Calendar View
            </label>
            <select 
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            >
              <option value="week">Week</option>
              <option value="month">Month</option>
              <option value="day">Day</option>
            </select>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              Time Format
            </label>
            <select 
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            >
              <option value="12">12-hour (AM/PM)</option>
              <option value="24">24-hour</option>
            </select>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              fontWeight: 'bold',
              cursor: 'pointer'
            }}>
              <input 
                type="checkbox" 
                style={{ marginRight: '10px', width: '18px', height: '18px' }}
              />
              Email Notifications
            </label>
          </div>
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
            marginTop: '10px'
          }}
        >
          Save Preferences
        </button>
      </div>
      
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Premium Features</h2>
        <p style={{ marginTop: '10px', lineHeight: '1.6' }}>
          Upgrade to Premium to unlock more features like co-parent coordination, 
          conflict detection, and enhanced PDF exports.
        </p>
        <button 
          style={{ 
            padding: '10px 20px', 
            backgroundColor: '#f50057', 
            color: 'white', 
            border: 'none', 
            borderRadius: '4px', 
            cursor: 'pointer',
            fontSize: '16px',
            marginTop: '10px'
          }}
        >
          Upgrade to Premium
        </button>
      </div>
    </div>
  );
};

// Layout component
const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div style={{ 
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f9f9f9',
      minHeight: '100vh'
    }}>
      <header style={{ 
        backgroundColor: '#4a6da7', 
        color: 'white',
        padding: '15px 20px',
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
          <Navigation />
        </div>
      </header>
      
      <main style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {children}
      </main>
      
      <footer style={{ 
        backgroundColor: '#333', 
        color: 'white',
        padding: '20px',
        marginTop: '40px'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <p>© 2025 Kivity - After-School Activity Scheduler</p>
          <p style={{ fontSize: '14px', marginTop: '5px' }}>
            <Link to="/about" style={{ color: 'white', textDecoration: 'none', margin: '0 10px' }}>About</Link> |
            <Link to="/" style={{ color: 'white', textDecoration: 'none', margin: '0 10px' }}>Home</Link> |
            <Link to="/settings" style={{ color: 'white', textDecoration: 'none', margin: '0 10px' }}>Settings</Link>
          </p>
        </div>
      </footer>
    </div>
  );
};

// Main App
const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/about" element={
              <ProtectedRoute>
                <About />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />
            <Route path="/children" element={
              <ProtectedRoute>
                <Children />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            <Route path="/activities" element={
              <ProtectedRoute>
                <Activities />
              </ProtectedRoute>
            } />
            <Route path="/calendar" element={
              <ProtectedRoute>
                <div style={{ padding: '20px' }}>
                  <h1>Calendar View</h1>
                  <p>The calendar view will be implemented in a future update.</p>
                  <div style={{ 
                    backgroundColor: 'white', 
                    padding: '30px', 
                    borderRadius: '8px', 
                    marginTop: '20px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    textAlign: 'center'
                  }}>
                    <h3>Coming Soon</h3>
                    <p>The calendar feature is under development. Check back later!</p>
                    <Link to="/dashboard" style={{ 
                      display: 'inline-block',
                      marginTop: '20px',
                      padding: '10px 20px',
                      backgroundColor: '#4a6da7',
                      color: 'white',
                      textDecoration: 'none',
                      borderRadius: '4px',
                      fontSize: '16px'
                    }}>
                      Return to Dashboard
                    </Link>
                  </div>
                </div>
              </ProtectedRoute>
            } />
            <Route path="/" element={<Navigate to="/login" />} />
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
};

// Render the app
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
); 