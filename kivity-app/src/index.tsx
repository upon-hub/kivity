import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// Define theme constants
const theme = {
  colors: {
    primary: '#4285F4',
    secondary: '#34A853',
    warning: '#FBBC05',
    danger: '#EA4335',
    light: '#FFFFFF',
    lightGray: '#F5F5F5',
    gray: '#DDDDDD',
    darkGray: '#666666',
    dark: '#333333'
  },
  shadows: {
    small: '0 2px 4px rgba(0,0,0,0.1)',
    medium: '0 2px 8px rgba(0,0,0,0.1)',
    large: '0 4px 12px rgba(0,0,0,0.15)',
    hover: '0 4px 12px rgba(0,0,0,0.15)'
  },
  borderRadius: {
    small: '4px',
    medium: '8px',
    large: '12px',
    circle: '50%'
  },
  spacing: {
    xs: '5px',
    sm: '10px',
    md: '15px',
    lg: '20px',
    xl: '30px'
  },
  typography: {
    fontFamily: 'Arial, sans-serif',
    fontSizes: {
      xs: '12px',
      sm: '14px',
      md: '16px',
      lg: '18px',
      xl: '24px',
      xxl: '30px'
    }
  },
  buttons: {
    primary: {
      backgroundColor: '#4285F4',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    secondary: {
      backgroundColor: '#34A853',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    warning: {
      backgroundColor: '#FBBC05',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    danger: {
      backgroundColor: '#EA4335',
      color: '#FFFFFF',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    ghost: {
      backgroundColor: 'transparent',
      color: '#4285F4',
      border: 'none',
      padding: '8px 16px',
      cursor: 'pointer'
    },
    outline: {
      backgroundColor: 'transparent',
      border: '1px solid #ddd',
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer'
    }
  }
};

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
          borderRadius: theme.borderRadius.circle, 
          backgroundColor: theme.colors.secondary,
          color: theme.colors.light,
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
          backgroundColor: theme.colors.light,
          boxShadow: theme.shadows.large,
          borderRadius: theme.borderRadius.medium,
          width: '200px',
          zIndex: 10,
          overflow: 'hidden'
        }}>
          <div style={{ padding: '10px 15px', borderBottom: '1px solid #eee' }}>
            <p style={{ margin: '5px 0', fontWeight: 'bold', color: theme.colors.dark }}>Developer User</p>
            <p style={{ margin: '5px 0', fontSize: theme.typography.fontSizes.sm, color: theme.colors.darkGray }}>dev@example.com</p>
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
              color: theme.colors.dark,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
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
              color: theme.colors.dark,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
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
              color: theme.colors.dark,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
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
              color: theme.colors.danger,
              cursor: 'pointer',
              fontSize: theme.typography.fontSizes.sm
            }}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

// Add a hook for determining if the device is mobile
const useMobileDetect = () => {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    
    return () => {
      window.removeEventListener('resize', checkIfMobile);
    };
  }, []);
  
  return isMobile;
};

const SimpleApp = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const isMobile = useMobileDetect();
  const [children, setChildren] = useState<Array<{id: number, name: string, age: number, gender: string, image: string}>>([
    {id: 1, name: 'Alex Smith', age: 8, gender: 'Male', image: ''},
    {id: 2, name: 'Emma Johnson', age: 6, gender: 'Female', image: ''}
  ]);
  const [newChild, setNewChild] = useState({name: '', age: '', gender: 'Male', image: ''});
  const [showAddChildForm, setShowAddChildForm] = useState(false);
  const [editingChild, setEditingChild] = useState<{id: number, name: string, age: number, gender: string, image: string} | null>(null);
  const [selectedChild, setSelectedChild] = useState<number | null>(null);
  
  // Activities state
  const [activities, setActivities] = useState<Array<{id: number, name: string, description: string, dayOfWeek: string, time: string, location: string, color: string}>>([
    {id: 1, name: 'Soccer Practice', description: 'Weekly soccer training', dayOfWeek: 'Monday', time: '16:00-17:30', location: 'City Sports Center', color: '#4285F4'},
    {id: 2, name: 'Piano Lessons', description: 'Private piano lessons', dayOfWeek: 'Wednesday', time: '15:00-16:00', location: 'Music School', color: '#34A853'}
  ]);
  const [newActivity, setNewActivity] = useState({name: '', description: '', dayOfWeek: 'Monday', time: '', location: '', color: '#4285F4'});
  const [showAddActivityForm, setShowAddActivityForm] = useState(false);
  
  // Settings state
  const [darkMode, setDarkMode] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [calendarSync, setCalendarSync] = useState(false);
  
  // Function to get initials from name
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase();
  };
  
  const handleAddChild = () => {
    if (newChild.name.trim() === '' || newChild.age === '') {
      alert('Please fill in all required fields');
      return;
    }
    
    const childToAdd = {
      id: children.length > 0 ? Math.max(...children.map(c => c.id)) + 1 : 1,
      name: newChild.name,
      age: parseInt(newChild.age),
      gender: newChild.gender,
      image: ''
    };
    
    setChildren([...children, childToAdd]);
    setNewChild({name: '', age: '', gender: 'Male', image: ''});
    setShowAddChildForm(false);
  };
  
  const handleChildInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewChild({
      ...newChild,
      [name]: value
    });
  };
  
  const handleEditChildInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (editingChild) {
      setEditingChild({
        ...editingChild,
        [name]: name === 'age' ? parseInt(value) || '' : value
      });
    }
  };
  
  const startEditingChild = (child: {id: number, name: string, age: number, gender: string, image: string}) => {
    setEditingChild(child);
    setShowAddChildForm(false);
  };
  
  const cancelEditingChild = () => {
    setEditingChild(null);
  };
  
  const saveEditedChild = () => {
    if (!editingChild) return;
    
    if (editingChild.name.trim() === '' || !editingChild.age) {
      alert('Please fill in all required fields');
      return;
    }
    
    setChildren(children.map(child => 
      child.id === editingChild.id ? editingChild : child
    ));
    
    setEditingChild(null);
  };
  
  const deleteChild = (id: number) => {
    if (window.confirm('Are you sure you want to delete this child?')) {
      setChildren(children.filter(child => child.id !== id));
      if (selectedChild === id) {
        setSelectedChild(null);
        setActiveTab('children');
      }
    }
  };
  
  const viewChildProfile = (id: number) => {
    setSelectedChild(id);
    setActiveTab('childProfile');
  };
  
  const manageChildActivities = (id: number) => {
    setSelectedChild(id);
    setActiveTab('childActivities');
  };
  
  const handleAddActivity = () => {
    if (newActivity.name.trim() === '' || newActivity.time.trim() === '' || newActivity.location.trim() === '') {
      alert('Please fill in all required fields');
      return;
    }
    
    const activityToAdd = {
      id: activities.length > 0 ? Math.max(...activities.map(a => a.id)) + 1 : 1,
      name: newActivity.name,
      description: newActivity.description,
      dayOfWeek: newActivity.dayOfWeek,
      time: newActivity.time,
      location: newActivity.location,
      color: newActivity.color
    };
    
    setActivities([...activities, activityToAdd]);
    setNewActivity({name: '', description: '', dayOfWeek: 'Monday', time: '', location: '', color: '#4285F4'});
    setShowAddActivityForm(false);
  };
  
  const handleActivityInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewActivity({
      ...newActivity,
      [name]: value
    });
  };
  
  return (
    <div style={{ 
      fontFamily: theme.typography.fontFamily,
      margin: 0,
      padding: 0,
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <header style={{ 
        backgroundColor: theme.colors.primary, 
        color: theme.colors.light,
        padding: theme.spacing.md,
        boxShadow: theme.shadows.small
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: '1200px',
          margin: '0 auto',
          flexWrap: isMobile ? 'wrap' : 'nowrap'
        }}>
          <div>
            <h1 style={{ margin: 0, fontSize: theme.typography.fontSizes.xl }}>Kivity</h1>
            <p style={{ margin: '5px 0 0 0', fontSize: theme.typography.fontSizes.sm }}>After-School Activity Scheduler</p>
          </div>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center',
            width: isMobile ? '100%' : 'auto',
            marginTop: isMobile ? theme.spacing.md : 0,
            justifyContent: isMobile ? 'space-between' : 'flex-end'
          }}>
            <nav style={{ 
              marginRight: theme.spacing.lg,
              display: isMobile ? 'flex' : 'block',
              flexWrap: 'wrap',
              justifyContent: 'center'
            }}>
              <button 
                onClick={() => setActiveTab('dashboard')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: theme.colors.light, 
                  marginRight: isMobile ? theme.spacing.xs : theme.spacing.md, 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'dashboard' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: isMobile ? theme.typography.fontSizes.sm : theme.typography.fontSizes.md
                }}
              >
                Dashboard
              </button>
              <button 
                onClick={() => setActiveTab('children')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: theme.colors.light, 
                  marginRight: isMobile ? theme.spacing.xs : theme.spacing.md, 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'children' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: isMobile ? theme.typography.fontSizes.sm : theme.typography.fontSizes.md
                }}
              >
                Children
              </button>
              <button 
                onClick={() => setActiveTab('activities')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: theme.colors.light, 
                  marginRight: isMobile ? theme.spacing.xs : theme.spacing.md, 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'activities' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: isMobile ? theme.typography.fontSizes.sm : theme.typography.fontSizes.md
                }}
              >
                Activities
              </button>
              <button 
                onClick={() => setActiveTab('profile')}
                style={{ 
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: theme.colors.light, 
                  padding: '3px 0',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'profile' ? '2px solid white' : 'none',
                  fontFamily: 'inherit',
                  fontSize: isMobile ? theme.typography.fontSizes.sm : theme.typography.fontSizes.md
                }}
              >
                Profile
              </button>
            </nav>
            <UserAvatarMenu setActiveTab={setActiveTab} />
          </div>
        </div>
      </header>
      
      <main style={{ 
        flex: 1, 
        maxWidth: '1200px', 
        margin: '0 auto', 
        padding: isMobile ? theme.spacing.md : theme.spacing.xl,
        width: '100%',
        boxSizing: 'border-box'
      }}>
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
            <p>Manage your children's profiles and activities.</p>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3>Your Children</h3>
              <button 
                onClick={() => {
                  setShowAddChildForm(!showAddChildForm);
                  setEditingChild(null);
                }} 
                style={{ 
                  backgroundColor: theme.colors.primary, 
                  color: theme.colors.light, 
                  border: 'none', 
                  padding: '8px 16px', 
                  borderRadius: theme.borderRadius.small,
                  cursor: 'pointer' 
                }}>
                {showAddChildForm ? 'Cancel' : '+ Add Child'}
              </button>
            </div>
            
            {showAddChildForm && (
              <div style={{ 
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                marginBottom: '20px'
              }}>
                <h3 style={{ marginTop: 0 }}>Add New Child</h3>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Child's Name*</label>
                  <input 
                    type="text" 
                    name="name"
                    value={newChild.name}
                    onChange={handleChildInputChange}
                    placeholder="Enter child's name"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Age*</label>
                  <input 
                    type="number" 
                    name="age"
                    value={newChild.age}
                    onChange={handleChildInputChange}
                    placeholder="Enter child's age"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Gender</label>
                  <select 
                    name="gender"
                    value={newChild.gender}
                    onChange={handleChildInputChange}
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div style={{ marginTop: '20px' }}>
                  <button 
                    onClick={handleAddChild}
                    style={{ 
                      backgroundColor: theme.colors.secondary, 
                      color: theme.colors.light, 
                      border: 'none', 
                      padding: '8px 16px', 
                      borderRadius: '4px',
                      cursor: 'pointer',
                      marginRight: '10px'
                    }}>
                    Save Child
                  </button>
                  <button 
                    onClick={() => setShowAddChildForm(false)}
                    style={{ 
                      backgroundColor: 'transparent', 
                      border: 'none', 
                      padding: '8px 16px', 
                      borderRadius: '4px',
                      cursor: 'pointer' 
                    }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            
            {editingChild && (
              <div style={{ 
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                marginBottom: '20px'
              }}>
                <h3 style={{ marginTop: 0 }}>Edit Child</h3>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Child's Name*</label>
                  <input 
                    type="text" 
                    name="name"
                    value={editingChild.name}
                    onChange={handleEditChildInputChange}
                    placeholder="Enter child's name"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Age*</label>
                  <input 
                    type="number" 
                    name="age"
                    value={editingChild.age}
                    onChange={handleEditChildInputChange}
                    placeholder="Enter child's age"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Gender</label>
                  <select 
                    name="gender"
                    value={editingChild.gender}
                    onChange={handleEditChildInputChange}
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div style={{ marginTop: '20px' }}>
                  <button 
                    onClick={saveEditedChild}
                    style={{ 
                      backgroundColor: theme.colors.secondary, 
                      color: theme.colors.light, 
                      border: 'none', 
                      padding: '8px 16px', 
                      borderRadius: '4px',
                      cursor: 'pointer',
                      marginRight: '10px'
                    }}>
                    Save Changes
                  </button>
                  <button 
                    onClick={cancelEditingChild}
                    style={{ 
                      backgroundColor: 'transparent', 
                      border: 'none', 
                      padding: '8px 16px', 
                      borderRadius: '4px',
                      cursor: 'pointer' 
                    }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', 
              gap: '20px'
            }}>
              {children.map(child => (
                <div key={child.id} style={{
                  backgroundColor: 'white',
                  borderRadius: '8px',
                  padding: '20px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '15px' }}>
                    <div
                      style={{ 
                        width: '50px', 
                        height: '50px', 
                        borderRadius: '50%', 
                        marginRight: '15px',
                        backgroundColor: theme.colors.primary,
                        color: theme.colors.light,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'bold',
                        fontSize: '18px'
                      }} 
                    >
                      {getInitials(child.name)}
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 5px 0' }}>{child.name}</h3>
                      <p style={{ margin: 0, color: theme.colors.darkGray }}>{child.age} years old • {child.gender}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <button 
                      onClick={() => viewChildProfile(child.id)}
                      style={{
                        padding: '8px 12px',
                        backgroundColor: theme.colors.primary,
                        color: theme.colors.light,
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                      }}>
                      View Profile
                    </button>
                    <button 
                      onClick={() => manageChildActivities(child.id)}
                      style={{
                        padding: '8px 12px',
                        backgroundColor: theme.colors.warning,
                        color: theme.colors.light,
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                      }}>
                      Manage Activities
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <button 
                      onClick={() => startEditingChild(child)}
                      style={{
                        padding: '8px 12px',
                        backgroundColor: theme.colors.secondary,
                        color: theme.colors.light,
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        width: '48%'
                      }}>
                      Edit
                    </button>
                    <button 
                      onClick={() => deleteChild(child.id)}
                      style={{
                        padding: '8px 12px',
                        backgroundColor: theme.colors.danger,
                        color: theme.colors.light,
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        width: '48%'
                      }}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {children.length === 0 && !showAddChildForm && !editingChild && (
              <div style={{ 
                textAlign: 'center', 
                padding: '40px', 
                backgroundColor: theme.colors.lightGray,
                borderRadius: '8px'
              }}>
                <p>No children added yet. Click the "Add Child" button to get started.</p>
              </div>
            )}
          </>
        )}
        
        {activeTab === 'childProfile' && selectedChild && (
          <>
            {(() => {
              const child = children.find(c => c.id === selectedChild);
              if (!child) return <p>Child not found</p>;
              
              return (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
                    <button 
                      onClick={() => setActiveTab('children')}
                      style={{ 
                        backgroundColor: 'transparent', 
                        border: 'none', 
                        color: theme.colors.primary,
                        cursor: 'pointer', 
                        fontSize: theme.typography.fontSizes.md
                      }}
                    >
                      ← Back to Children
                    </button>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '30px' }}>
                    <div 
                      style={{ 
                        width: '80px', 
                        height: '80px', 
                        borderRadius: '50%', 
                        marginRight: '20px',
                        backgroundColor: theme.colors.primary,
                        color: theme.colors.light,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'bold',
                        fontSize: '30px'
                      }}
                    >
                      {getInitials(child.name)}
                    </div>
                    <div>
                      <h2 style={{ margin: '0 0 5px 0' }}>{child.name}</h2>
                      <p style={{ margin: 0, color: theme.colors.darkGray, fontSize: theme.typography.fontSizes.lg }}>{child.age} years old • {child.gender}</p>
                    </div>
                  </div>
                  
                  <div style={{ 
                    backgroundColor: 'white',
                    padding: '20px',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    marginBottom: '20px'
                  }}>
                    <h3>Profile Information</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', rowGap: '15px', marginTop: '15px' }}>
                      <div style={{ fontWeight: 'bold' }}>Name:</div>
                      <div>{child.name}</div>
                      
                      <div style={{ fontWeight: 'bold' }}>Age:</div>
                      <div>{child.age} years</div>
                      
                      <div style={{ fontWeight: 'bold' }}>Gender:</div>
                      <div>{child.gender}</div>
                      
                      <div style={{ fontWeight: 'bold' }}>Upcoming Activities:</div>
                      <div>
                        {activities.length > 0 ? (
                          <ul style={{ margin: 0, paddingLeft: '20px' }}>
                            {activities.map(activity => (
                              <li key={activity.id} style={{ marginBottom: '5px' }}>
                                {activity.name} ({activity.dayOfWeek}, {activity.time})
                              </li>
                            ))}
                          </ul>
                        ) : (
                          'No upcoming activities'
                        )}
                      </div>
                    </div>
                    
                    <div style={{ marginTop: '20px' }}>
                      <button 
                        onClick={() => {
                          startEditingChild(child);
                          setActiveTab('children');
                        }}
                        style={{ 
                          backgroundColor: theme.colors.secondary, 
                          color: theme.colors.light, 
                          border: 'none', 
                          padding: '8px 16px', 
                          borderRadius: '4px',
                          cursor: 'pointer',
                          marginRight: '10px'
                        }}>
                        Edit Profile
                      </button>
                      <button 
                        onClick={() => manageChildActivities(child.id)}
                        style={{ 
                          backgroundColor: theme.colors.warning, 
                          color: theme.colors.light, 
                          border: 'none', 
                          padding: '8px 16px', 
                          borderRadius: '4px',
                          cursor: 'pointer' 
                        }}>
                        Manage Activities
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </>
        )}
        
        {activeTab === 'childActivities' && selectedChild && (
          <>
            {(() => {
              const child = children.find(c => c.id === selectedChild);
              if (!child) return <p>Child not found</p>;
              
              return (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
                    <button 
                      onClick={() => setActiveTab('children')}
                      style={{ 
                        backgroundColor: 'transparent', 
                        border: 'none', 
                        color: theme.colors.primary,
                        cursor: 'pointer', 
                        fontSize: theme.typography.fontSizes.md
                      }}
                    >
                      ← Back to Children
                    </button>
                  </div>
                  
                  <h2>Activities for {child.name}</h2>
                  <p>Manage {child.name}'s activities and schedule.</p>
                  
                  <div style={{ 
                    backgroundColor: 'white',
                    padding: '20px',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    marginBottom: '20px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0 }}>Current Activities</h3>
                      <button
                        onClick={() => {
                          setActiveTab('activities');
                          setShowAddActivityForm(true);
                        }}
                        style={{ 
                          backgroundColor: theme.colors.primary, 
                          color: theme.colors.light, 
                          border: 'none', 
                          padding: '8px 16px', 
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        + Add Activity
                      </button>
                    </div>
                    
                    {activities.length > 0 ? (
                      <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
                        gap: '20px',
                        marginTop: '20px'
                      }}>
                        {activities.map(activity => (
                          <div key={activity.id} style={{
                            backgroundColor: 'white',
                            borderRadius: '8px',
                            padding: '15px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                            border: `1px solid ${activity.color}`,
                            borderLeft: `5px solid ${activity.color}`
                          }}>
                            <h4 style={{ margin: '0 0 5px 0' }}>{activity.name}</h4>
                            <p style={{ margin: '0 0 10px 0', fontSize: theme.typography.fontSizes.sm, color: theme.colors.darkGray }}>
                              {activity.dayOfWeek}, {activity.time} at {activity.location}
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                              <button style={{
                                padding: '5px 10px',
                                backgroundColor: 'transparent',
                                color: theme.colors.danger,
                                border: '1px solid #EA4335',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: theme.typography.fontSizes.sm
                              }}>
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ 
                        textAlign: 'center', 
                        padding: '30px', 
                        backgroundColor: theme.colors.lightGray,
                        borderRadius: '8px',
                        marginTop: '20px'
                      }}>
                        <p>No activities assigned to {child.name} yet.</p>
                        <button
                          onClick={() => {
                            setActiveTab('activities');
                            setShowAddActivityForm(true);
                          }}
                          style={{ 
                            backgroundColor: theme.colors.primary, 
                            color: theme.colors.light, 
                            border: 'none', 
                            padding: '8px 16px', 
                            borderRadius: '4px',
                            cursor: 'pointer',
                            marginTop: '10px'
                          }}
                        >
                          Add An Activity
                        </button>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </>
        )}
        
        {activeTab === 'activities' && (
          <>
            <h2>Activities</h2>
            <p>Manage your children's activities and schedules.</p>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3>Your Activities</h3>
              <button 
                onClick={() => setShowAddActivityForm(!showAddActivityForm)} 
                style={{ 
                  backgroundColor: theme.colors.primary, 
                  color: theme.colors.light, 
                  border: 'none', 
                  padding: '8px 16px', 
                  borderRadius: '4px',
                  cursor: 'pointer' 
                }}>
                {showAddActivityForm ? 'Cancel' : '+ Add Activity'}
              </button>
            </div>
            
            {showAddActivityForm && (
              <div style={{ 
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                marginBottom: '20px'
              }}>
                <h3 style={{ marginTop: 0 }}>Add New Activity</h3>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Activity Name*</label>
                  <input 
                    type="text" 
                    name="name"
                    value={newActivity.name}
                    onChange={handleActivityInputChange}
                    placeholder="Enter activity name"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Description</label>
                  <textarea 
                    name="description"
                    value={newActivity.description}
                    onChange={handleActivityInputChange}
                    placeholder="Describe the activity"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd',
                      minHeight: '80px'
                    }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Day of Week*</label>
                    <select 
                      name="dayOfWeek"
                      value={newActivity.dayOfWeek}
                      onChange={handleActivityInputChange}
                      style={{ 
                        width: '100%', 
                        padding: '8px', 
                        borderRadius: '4px', 
                        border: '1px solid #ddd' 
                      }}
                    >
                      <option value="Monday">Monday</option>
                      <option value="Tuesday">Tuesday</option>
                      <option value="Wednesday">Wednesday</option>
                      <option value="Thursday">Thursday</option>
                      <option value="Friday">Friday</option>
                      <option value="Saturday">Saturday</option>
                      <option value="Sunday">Sunday</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Time*</label>
                    <input 
                      type="text" 
                      name="time"
                      value={newActivity.time}
                      onChange={handleActivityInputChange}
                      placeholder="e.g. 15:00-16:30"
                      style={{ 
                        width: '100%', 
                        padding: '8px', 
                        borderRadius: '4px', 
                        border: '1px solid #ddd' 
                      }}
                    />
                  </div>
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Location*</label>
                  <input 
                    type="text" 
                    name="location"
                    value={newActivity.location}
                    onChange={handleActivityInputChange}
                    placeholder="Enter location"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd' 
                    }}
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Color</label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {['#4285F4', '#34A853', '#FBBC05', '#EA4335', '#8E44AD', '#16A085'].map(color => (
                      <div 
                        key={color}
                        onClick={() => setNewActivity({...newActivity, color})}
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '50%',
                          backgroundColor: color,
                          cursor: 'pointer',
                          border: newActivity.color === color ? '2px solid #000' : 'none'
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div style={{ marginTop: '20px' }}>
                  <button 
                    onClick={handleAddActivity}
                    style={{ 
                      backgroundColor: theme.colors.secondary, 
                      color: theme.colors.light, 
                      border: 'none', 
                      padding: '8px 16px', 
                      borderRadius: '4px',
                      cursor: 'pointer',
                      marginRight: '10px'
                    }}>
                    Save Activity
                  </button>
                  <button 
                    onClick={() => setShowAddActivityForm(false)}
                    style={{ 
                      backgroundColor: 'transparent', 
                      border: 'none', 
                      padding: '8px 16px', 
                      borderRadius: '4px',
                      cursor: 'pointer' 
                    }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
              gap: '20px'
            }}>
              {activities.map(activity => (
                <div key={activity.id} style={{
                  backgroundColor: 'white',
                  borderRadius: '8px',
                  padding: '20px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  borderLeft: `5px solid ${activity.color}`
                }}>
                  <h3 style={{ margin: '0 0 10px 0' }}>{activity.name}</h3>
                  <p style={{ margin: '0 0 15px 0', color: theme.colors.darkGray }}>{activity.description}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', marginRight: '10px', minWidth: '80px' }}>Day:</span> 
                      <span>{activity.dayOfWeek}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', marginRight: '10px', minWidth: '80px' }}>Time:</span> 
                      <span>{activity.time}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', marginRight: '10px', minWidth: '80px' }}>Location:</span> 
                      <span>{activity.location}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                    <button style={{
                      padding: '8px 12px',
                      backgroundColor: theme.colors.primary,
                      color: theme.colors.light,
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}>
                      Edit
                    </button>
                    <button style={{
                      padding: '8px 12px',
                      backgroundColor: theme.colors.danger,
                      color: theme.colors.light,
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {activities.length === 0 && !showAddActivityForm && (
              <div style={{ 
                textAlign: 'center', 
                padding: '40px', 
                backgroundColor: theme.colors.lightGray,
                borderRadius: '8px'
              }}>
                <p>No activities added yet. Click the "Add Activity" button to get started.</p>
              </div>
            )}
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
                backgroundColor: theme.colors.primary, 
                color: theme.colors.light, 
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
              backgroundColor: theme.colors.primary, 
              color: theme.colors.light, 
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
                backgroundColor: theme.colors.primary, 
                color: theme.colors.light, 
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
        backgroundColor: theme.colors.primary, 
        color: theme.colors.light,
        padding: theme.spacing.md,
        marginTop: 'auto'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <p>© 2025 Kivity - After-School Activity Scheduler</p>
          <div style={{ 
            marginTop: theme.spacing.sm,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}>
            <button 
              onClick={() => setActiveTab('about')}
              style={{ 
                backgroundColor: 'transparent',
                border: 'none',
                color: theme.colors.light,
                margin: `0 ${theme.spacing.sm}`, 
                cursor: 'pointer',
                fontSize: theme.typography.fontSizes.sm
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
                color: theme.colors.light,
                margin: `0 ${theme.spacing.sm}`, 
                cursor: 'pointer',
                fontSize: theme.typography.fontSizes.sm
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
                color: theme.colors.light,
                margin: `0 ${theme.spacing.sm}`, 
                cursor: 'pointer',
                fontSize: theme.typography.fontSizes.sm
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