import React from 'react';
import { Document, Page, Text, View, StyleSheet, PDFViewer } from '@react-pdf/renderer';
import { CalendarActivity } from '../../pages/Calendar';

// Create styles with more vivid colors
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: 15,
  },
  header: {
    marginBottom: 10,
    textAlign: 'center',
  },
  title: {
    fontSize: 20,
    color: '#1565c0',
    marginBottom: 8,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  weekGrid: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTop: 1,
    borderLeft: 1,
    borderBottom: 1,
    borderColor: '#1565c0',
    flex: 1,
  },
  timeColumn: {
    width: '8%',
    borderRight: 1,
    borderColor: '#1565c0',
    backgroundColor: '#f8f9fa',
  },
  dayColumn: {
    flex: 1,
    borderRight: 1,
    borderColor: '#1565c0',
    position: 'relative',
  },
  dayHeader: {
    height: 25,
    backgroundColor: '#e3f2fd',
    borderBottom: 1,
    borderColor: '#1565c0',
    justifyContent: 'center',
    padding: 4,
  },
  dayHeaderText: {
    fontSize: 11,
    color: '#0d47a1', // Darker blue for better contrast
    textAlign: 'center',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  timeSlot: {
    height: 35,
    borderBottom: 1,
    borderColor: '#1565c0',
    justifyContent: 'center',
  },
  activityBox: {
    position: 'absolute',
    left: 2,
    right: 2,
    borderRadius: 3,
    padding: 3,
    borderLeft: 3,
  },
  activityTitle: {
    fontSize: 9,
    textAlign: 'left',
    marginBottom: 2,
    fontWeight: 'bold',
    color: '#000000',
  },
  activityTime: {
    fontSize: 8,
    textAlign: 'left',
    color: '#000000',
  },
  timeText: {
    fontSize: 10,
    color: '#1565c0',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Get active time slots for the day
const getActiveTimeSlots = (activities: CalendarActivity[]): { start: number, end: number } => {
  if (!activities?.length) return { start: 8, end: 17 }; // Default 8 AM - 5 PM

  const times = activities.flatMap(activity => {
    const [startHour] = activity.startTime.split(':').map(Number);
    const [endHour, endMinute] = activity.endTime.split(':').map(Number);
    // Only include the next hour if there are minutes
    const adjustedEndHour = endMinute > 0 ? endHour + 1 : endHour;
    return [startHour, adjustedEndHour];
  });

  // Get the actual range of hours with activities
  const minHour = Math.max(7, Math.min(...times));
  const maxHour = Math.min(21, Math.max(...times));
  
  return {
    start: minHour,
    // Don't add extra hour at the end
    end: maxHour
  };
};

// Format time in 12-hour format with padding
const formatTime = (time: string): string => {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  // Add padding to make all times the same width (e.g., "5:00 PM")
  return `${hour12.toString().padStart(2, ' ')}:${minutes.toString().padStart(2, '0')} ${period}`;
};

type ActivityCategory = 'default' | 'sports' | 'academic' | 'arts' | 'music' | 'other';

interface CalendarPDFProps {
  activities: CalendarActivity[];
  title?: string;
}

// Activity colors based on type or category
const getActivityColor = (activity: CalendarActivity): { bg: string, border: string } => {
  const colors: Record<ActivityCategory, { bg: string, border: string }> = {
    default: { bg: '#bbdefb', border: '#1976d2' },
    sports: { bg: '#c8e6c9', border: '#388e3c' },
    academic: { bg: '#fff9c4', border: '#fbc02d' },
    arts: { bg: '#f8bbd0', border: '#c2185b' },
    music: { bg: '#e1bee7', border: '#7b1fa2' },
    other: { bg: '#b2dfdb', border: '#00796b' }
  };

  const category = (activity.category as ActivityCategory) || 'default';
  return colors[category] || colors.default;
};

const DEFAULT_TITLE = 'Weekly Activities';

const CalendarPDF: React.FC<CalendarPDFProps> = ({ activities = [], title = DEFAULT_TITLE }) => {
  // Group activities by day
  const activitiesByDay = daysOfWeek.map((_, index) => {
    return activities.filter((activity: CalendarActivity) => {
      const date = new Date(activity.date);
      return (date.getDay() + 6) % 7 === index;
    }).sort((a: CalendarActivity, b: CalendarActivity) => {
      const [aHour] = a.startTime.split(':').map(Number);
      const [bHour] = b.startTime.split(':').map(Number);
      return aHour - bHour;
    });
  });

  // Get overall time range
  const { start: earliest, end: latest } = getActiveTimeSlots(activities);
  const timeSlots = Array.from(
    { length: latest - earliest + 1 },
    (_, i) => `${(earliest + i).toString().padStart(2, '0')}:00`
  );

  return (
    <PDFViewer style={{ width: '100%', height: '100%' }}>
      <Document>
        <Page size="A4" orientation="landscape" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.title}>{title || DEFAULT_TITLE}</Text>
          </View>

          <View style={styles.weekGrid}>
            <View style={styles.timeColumn}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayHeaderText}>Time</Text>
              </View>
              {timeSlots.map(time => (
                <View key={time} style={styles.timeSlot}>
                  <Text style={styles.timeText}>{formatTime(time)}</Text>
                </View>
              ))}
            </View>

            {daysOfWeek.map((day, dayIndex) => (
              <View key={day} style={styles.dayColumn}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayHeaderText}>{day}</Text>
                </View>
                {timeSlots.map(time => (
                  <View key={`${day}-${time}`} style={styles.timeSlot} />
                ))}
                {activitiesByDay[dayIndex].map((activity, idx) => {
                  const [startHour, startMinute] = activity.startTime.split(':').map(Number);
                  const [endHour, endMinute] = activity.endTime.split(':').map(Number);
                  
                  const slotHeight = 35;
                  const headerHeight = 25;
                  const top = headerHeight + ((startHour - earliest) * slotHeight) + ((startMinute / 60) * slotHeight);
                  const duration = (endHour - startHour) + ((endMinute - startMinute) / 60);
                  const height = Math.max(duration * slotHeight, 20);
                  
                  const colors = getActivityColor(activity);
                  
                  return (
                    <View 
                      key={`${activity.id || idx}`} 
                      style={[
                        styles.activityBox,
                        {
                          top,
                          height,
                          backgroundColor: colors.bg,
                          borderColor: colors.border
                        }
                      ]}
                    >
                      <Text style={styles.activityTitle}>{activity.title}</Text>
                      <Text style={styles.activityTime}>
                        {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </Page>
      </Document>
    </PDFViewer>
  );
};

export default CalendarPDF; 