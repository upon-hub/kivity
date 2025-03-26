import React from 'react';

const About: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>About Kivity</h1>
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px',
        marginTop: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h2>After-School Activity Scheduler</h2>
        <p style={{ marginTop: '20px', lineHeight: '1.6' }}>
          Kivity is a comprehensive solution for parents to manage their children's after-school activities. 
          Our platform helps you organize, schedule, and coordinate activities across multiple children, 
          making family management easier and more efficient.
        </p>
        
        <h3 style={{ marginTop: '30px' }}>Features</h3>
        <ul style={{ marginTop: '10px', lineHeight: '1.6' }}>
          <li>Easy activity scheduling and management</li>
          <li>Multiple children profiles with color coding</li>
          <li>Calendar integration and conflict detection</li>
          <li>Co-parent coordination capabilities</li>
          <li>PDF exports for schedules and activities</li>
        </ul>
      </div>
    </div>
  );
};

export default About; 