import React from 'react';
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer';
import { Activity } from '../../types/activity';

interface CalendarPDFProps {
  activities?: Activity[];
  title?: string;
  view?: 'daily' | 'weekly' | 'monthly';
}

// Modern A4-optimized styles
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: 30,
    fontFamily: 'Helvetica',
  },
  header: {
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: '#2c3e50',
  },
  title: {
    fontSize: 20,
    color: '#2c3e50',
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 11,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  weekGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  daySection: {
    marginBottom: 6,
  },
  dayHeader: {
    backgroundColor: '#34495e',
    padding: 6,
    borderRadius: 3,
    marginBottom: 4,
  },
  dayTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  activitiesContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
  },
  activityRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 3,
    overflow: 'hidden',
    minHeight: 28,
  },
  timeSection: {
    width: '20%',
    backgroundColor: '#f5f6fa',
    padding: 5,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#e0e0e0',
  },
  timeText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
  },
  contentSection: {
    width: '80%',
    padding: 5,
    justifyContent: 'center',
  },
  activityTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 2,
  },
  activityDetails: {
    fontSize: 8,
    color: '#7f8c8d',
    marginTop: 1,
  },
  childBadge: {
    fontSize: 7,
    color: '#ffffff',
    backgroundColor: '#3498db',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 2,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  emptyDay: {
    padding: 8,
    textAlign: 'center',
    fontSize: 9,
    color: '#95a5a6',
    fontStyle: 'italic',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 30,
    right: 30,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    fontSize: 8,
    color: '#95a5a6',
    textAlign: 'center',
  },
  overlappingIndicator: {
    fontSize: 7,
    color: '#e74c3c',
    fontWeight: 'bold',
    marginTop: 2,
  },
});

// Type definitions for processed data
interface ProcessedActivity extends Activity {
  dayOfWeek: string;
  startMinutes: number;
  endMinutes: number;
  isOverlapping?: boolean;
}

interface DayActivities {
  dayName: string;
  date: string;
  activities: ProcessedActivity[];
}

// Utility: Convert time string to minutes since midnight
const timeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

// Utility: Format time in 12-hour format
const formatTime12Hour = (time: string): string => {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, '0')} ${period}`;
};

// Utility: Get day of week name
const getDayName = (dateString: string): string => {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getDay()];
};

// Utility: Format date for display
const formatDateDisplay = (dateString: string): string => {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${day}, ${year}`;
};

// Utility: Get activity type color
const getActivityTypeColor = (title: string): string => {
  const lowerTitle = title.toLowerCase();

  if (lowerTitle.includes('swimming') || lowerTitle.includes('swim') || lowerTitle.includes('water') || lowerTitle.includes('pool')) {
    return '#3498db'; // Blue for water activities
  } else if (lowerTitle.includes('sport') || lowerTitle.includes('soccer') || lowerTitle.includes('basketball') || lowerTitle.includes('tennis') || lowerTitle.includes('football')) {
    return '#e67e22'; // Orange for sports
  } else if (lowerTitle.includes('school') || lowerTitle.includes('class') || lowerTitle.includes('lesson') || lowerTitle.includes('tutor')) {
    return '#9b59b6'; // Purple for education
  } else if (lowerTitle.includes('music') || lowerTitle.includes('art') || lowerTitle.includes('dance')) {
    return '#e91e63'; // Pink for arts
  } else {
    return '#27ae60'; // Green for general activities
  }
};

// Core: Process activities and group by day
const processActivitiesForPDF = (activities: Activity[]): DayActivities[] => {
  // Process each activity
  const processedActivities: ProcessedActivity[] = activities
    .filter(activity => activity.startTime && activity.endTime)
    .map(activity => ({
      ...activity,
      dayOfWeek: getDayName(activity.date),
      startMinutes: timeToMinutes(activity.startTime),
      endMinutes: timeToMinutes(activity.endTime),
    }));

  // Group by date
  const activitiesByDate = new Map<string, ProcessedActivity[]>();

  processedActivities.forEach(activity => {
    const dateKey = activity.date;
    if (!activitiesByDate.has(dateKey)) {
      activitiesByDate.set(dateKey, []);
    }
    activitiesByDate.get(dateKey)!.push(activity);
  });

  // Sort activities within each day and detect overlaps
  const dayActivitiesArray: DayActivities[] = [];

  activitiesByDate.forEach((activities, date) => {
    // Sort by start time
    activities.sort((a, b) => a.startMinutes - b.startMinutes);

    // Detect overlapping activities
    for (let i = 0; i < activities.length - 1; i++) {
      const current = activities[i];
      const next = activities[i + 1];

      if (current.endMinutes > next.startMinutes) {
        current.isOverlapping = true;
        next.isOverlapping = true;
      }
    }

    dayActivitiesArray.push({
      dayName: getDayName(date),
      date: date,
      activities: activities,
    });
  });

  // Sort days chronologically
  dayActivitiesArray.sort((a, b) => a.date.localeCompare(b.date));

  return dayActivitiesArray;
};

// Component: Activity Row
const ActivityRow: React.FC<{ activity: ProcessedActivity }> = ({ activity }) => (
  <View style={styles.activityRow}>
    <View style={styles.timeSection}>
      <Text style={styles.timeText}>
        {formatTime12Hour(activity.startTime)}
      </Text>
      <Text style={[styles.timeText, { fontSize: 7, fontWeight: 'normal' }]}>
        to
      </Text>
      <Text style={styles.timeText}>
        {formatTime12Hour(activity.endTime)}
      </Text>
    </View>

    <View style={[styles.contentSection, { backgroundColor: getActivityTypeColor(activity.title) + '15' }]}>
      <Text style={styles.activityTitle}>{activity.title}</Text>

      {activity.childName && (
        <Text style={styles.childBadge}>{activity.childName}</Text>
      )}

      {activity.location && (
        <Text style={styles.activityDetails}>📍 {activity.location}</Text>
      )}

      {activity.description && (
        <Text style={styles.activityDetails}>{activity.description}</Text>
      )}

      {activity.isOverlapping && (
        <Text style={styles.overlappingIndicator}>⚠️ Overlapping Activity</Text>
      )}
    </View>
  </View>
);

// Component: Day Section
const DaySection: React.FC<{ dayData: DayActivities }> = ({ dayData }) => (
  <View style={styles.daySection}>
    <View style={styles.dayHeader}>
      <Text style={styles.dayTitle}>
        {dayData.dayName} - {formatDateDisplay(dayData.date)}
      </Text>
    </View>

    {dayData.activities.length > 0 ? (
      <View style={styles.activitiesContainer}>
        {dayData.activities.map((activity, index) => (
          <ActivityRow key={activity.id || index} activity={activity} />
        ))}
      </View>
    ) : (
      <Text style={styles.emptyDay}>No activities scheduled</Text>
    )}
  </View>
);

// Main PDF Document Component
const CalendarPDFDocument: React.FC<CalendarPDFProps> = ({
  activities = [],
  title = 'Family Calendar',
  view = 'weekly'
}) => {
  const dayActivities = processActivitiesForPDF(activities);

  const subtitle = view === 'daily'
    ? 'Daily Schedule'
    : view === 'monthly'
    ? 'Monthly Schedule'
    : 'Weekly Schedule';

  const totalActivities = activities.length;
  const dateRange = dayActivities.length > 0
    ? `${formatDateDisplay(dayActivities[0].date)} - ${formatDateDisplay(dayActivities[dayActivities.length - 1].date)}`
    : 'No activities';

  return (
    <Document>
      <Page size="A4" orientation="portrait" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Text style={[styles.subtitle, { marginTop: 2 }]}>
            {dateRange} • {totalActivities} {totalActivities === 1 ? 'Activity' : 'Activities'}
          </Text>
        </View>

        {/* Activities grouped by day */}
        <View style={styles.weekGrid}>
          {dayActivities.length > 0 ? (
            dayActivities.map((dayData, index) => (
              <DaySection key={dayData.date || index} dayData={dayData} />
            ))
          ) : (
            <View style={{ padding: 20, textAlign: 'center' }}>
              <Text style={{ fontSize: 12, color: '#95a5a6' }}>
                No activities scheduled for this period
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          Generated by Kivity • {new Date().toLocaleDateString()}
        </Text>
      </Page>
    </Document>
  );
};

// Export function
const generatePDF = async (
  activities: Activity[],
  view: 'daily' | 'weekly' | 'monthly' = 'weekly',
  title?: string
): Promise<Blob> => {
  try {
    const pdfDocument = (
      <CalendarPDFDocument
        activities={activities}
        view={view}
        title={title}
      />
    );

    const blob = await pdf(pdfDocument).toBlob();
    return blob;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF. Please try again.');
  }
};

// Exports
export { CalendarPDFDocument, generatePDF };
export default CalendarPDFDocument;
