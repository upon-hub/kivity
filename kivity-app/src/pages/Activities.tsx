import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../index.tsx';

// Mock data for activities
const mockActivities = [
  { 
    id: '1', 
    title: 'Piano Lessons', 
    childId: '1', 
    childName: 'Emma',
    location: 'Music Academy',
    startTime: new Date('2023-03-26T16:00:00'),
    endTime: new Date('2023-03-26T17:00:00'),
    recurring: true,
    recurrencePattern: 'weekly',
    recurrenceDays: ['wednesday'],
    color: '#FF5733', // Same as child's color
    notes: 'Bring sheet music'
  },
  { 
    id: '2', 
    title: 'Soccer Practice', 
    childId: '2', 
    childName: 'Noah',
    location: 'Community Field',
    startTime: new Date('2023-03-26T15:30:00'),
    endTime: new Date('2023-03-26T17:00:00'),
    recurring: true,
    recurrencePattern: 'weekly',
    recurrenceDays: ['tuesday', 'thursday'],
    color: '#33A8FF', // Same as child's color
    notes: 'Wear cleats and shin guards'
  }
];

const Activities: React.FC = () => {
  const { user } = useAuth();
  const [activities, setActivities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setActivities(mockActivities);
      setIsLoading(false);
    }, 500);
  }, []);

  const handleDeleteActivity = (id: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this activity?');
    if (confirmed) {
      setActivities(activities.filter(activity => activity.id !== id));
    }
  };

  const filteredActivities = filter === 'all' 
    ? activities 
    : activities.filter(activity => activity.childId === filter);

  // Format date and time
  const formatDateTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatRecurrence = (activity: any) => {
    if (!activity.recurring) return 'One-time';
    
    if (activity.recurrencePattern === 'weekly') {
      const days = activity.recurrenceDays.map((day: string) => 
        day.charAt(0).toUpperCase() + day.slice(1)
      ).join(', ');
      return `Weekly on ${days}`;
    }
    
    return activity.recurrencePattern;
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Activities Management</h1>
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px',
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>Scheduled Activities</h2>
        <p>View and manage your children's activities here.</p>
        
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
          Add Activity
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1>Activities</h1>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div>
            <label htmlFor="filter" style={{ marginRight: '10px' }}>Filter by Child:</label>
            <select 
              id="filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              style={{
                padding: '8px',
                borderRadius: '4px',
                border: '1px solid #ccc'
              }}
            >
              <option value="all">All Children</option>
              <option value="1">Emma</option>
              <option value="2">Noah</option>
            </select>
          </div>
          <button
            onClick={() => setShowAddForm(true)}
            style={{
              padding: '10px 20px',
              backgroundColor: '#4a6da7',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Add Activity
          </button>
        </div>
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading...</p>
        </div>
      ) : filteredActivities.length === 0 ? (
        <div style={{ 
          backgroundColor: 'white', 
          padding: '30px', 
          borderRadius: '8px', 
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <h3>No Activities Found</h3>
          <p>Add your first activity to start managing your schedule.</p>
          <button
            onClick={() => setShowAddForm(true)}
            style={{
              marginTop: '20px',
              padding: '10px 20px',
              backgroundColor: '#4a6da7',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Add Activity
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {filteredActivities.map(activity => (
            <div
              key={activity.id}
              style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                padding: '20px',
                position: 'relative',
                borderLeft: `5px solid ${activity.color}`
              }}
            >
              <h2 style={{ marginTop: '0' }}>{activity.title}</h2>
              <p style={{ margin: '5px 0', fontSize: '14px', color: '#666' }}>
                {activity.childName}
              </p>
              <p style={{ margin: '5px 0' }}><strong>Location:</strong> {activity.location}</p>
              <p style={{ margin: '5px 0' }}><strong>Time:</strong> {formatDateTime(activity.startTime)} - {formatDateTime(activity.endTime)}</p>
              <p style={{ margin: '5px 0' }}><strong>Recurrence:</strong> {formatRecurrence(activity)}</p>
              {activity.notes && (
                <p style={{ margin: '5px 0' }}><strong>Notes:</strong> {activity.notes}</p>
              )}
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                <button
                  style={{
                    padding: '5px 10px',
                    backgroundColor: '#f50057',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                  onClick={() => handleDeleteActivity(activity.id)}
                >
                  Delete
                </button>
                <button
                  style={{
                    padding: '5px 10px',
                    backgroundColor: '#4a6da7',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    // Edit functionality would go here
                    alert('Edit functionality not implemented in this preview');
                  }}
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddForm && (
        <div style={{
          position: 'fixed',
          top: '0',
          left: '0',
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            width: '90%',
            maxWidth: '500px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h2 style={{ marginTop: '0' }}>Add Activity</h2>
            <p style={{ color: '#666' }}>
              Activity form would go here. In this preview, we're showing the form structure without functionality.
            </p>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
              <button
                onClick={() => setShowAddForm(false)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#f5f5f5',
                  color: '#333',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  alert('Add functionality would be implemented here');
                  setShowAddForm(false);
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#4a6da7',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Add Activity
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Activities; 