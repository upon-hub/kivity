import React from 'react';
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer'; // Removed Font for now to avoid load issues
import { Activity } from '../../types/activity';

interface CalendarPDFProps {
  activities?: Activity[];
  title?: string;
  view?: 'daily' | 'weekly' | 'monthly';
  orientation?: 'portrait' | 'landscape';
  layout?: 'list' | 'grid'; // 'list' = classic vertical, 'grid' = column-based
}

// Type definitions needed
interface ProcessedActivity extends Activity {
  dayOfWeek: string;
  startMinutes: number;
  endMinutes: number;
}
interface DayActivities {
  dayName: string;
  date: string;
  activities: ProcessedActivity[];
}

const timeToMinutes = (time: string): number => {
  if (!time) return 0;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const formatTime12Hour = (time: string): string => {
  if (!time) return '';
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, '0')} ${period}`;
};

const getDayName = (dateString: string): string => {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getDay()];
};

const formatDateDisplay = (dateString: string): string => {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${day}`;
};

const getActivityColor = (title: string): string => {
  const lower = title.toLowerCase();
  if (lower.includes('school') || lower.includes('class')) return '#f59e0b'; // Amber
  if (lower.includes('sport') || lower.includes('soccer') || lower.includes('swim')) return '#f97316'; // Orange
  if (lower.includes('party') || lower.includes('play')) return '#ec4899'; // Pink
  if (lower.includes('doctor') || lower.includes('dentist')) return '#ef4444'; // Red
  return '#3b82f6'; // Blue
};

const processActivities = (activities: Activity[]): DayActivities[] => {
  const processed: ProcessedActivity[] = activities
    .filter(a => a.date) // Ensure date exists
    .map(a => ({
      ...a,
      dayOfWeek: getDayName(a.date),
      startMinutes: timeToMinutes(a.startTime),
      endMinutes: timeToMinutes(a.endTime),
    }));

  const byDate = new Map<string, ProcessedActivity[]>();
  processed.forEach(a => {
    if (!byDate.has(a.date)) byDate.set(a.date, []);
    byDate.get(a.date)!.push(a);
  });

  const res: DayActivities[] = [];
  byDate.forEach((acts, date) => {
    acts.sort((a, b) => a.startMinutes - b.startMinutes);
    res.push({
      dayName: getDayName(date),
      date,
      activities: acts
    });
  });

  res.sort((a, b) => a.date.localeCompare(b.date));
  return res;
};

// Modern styles factory
const createStyles = (orientation: 'portrait' | 'landscape', layout: 'list' | 'grid') => StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: orientation === 'landscape' ? 25 : 20,
    fontFamily: 'Helvetica',
  },
  header: {
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1', // Slate-300
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleContainer: {
    flexDirection: 'column',
  },
  title: {
    fontSize: orientation === 'landscape' ? 18 : 20,
    color: '#1e293b', // Slate-800
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 10,
    color: '#64748b', // Slate-500
    marginTop: 2,
  },
  // GRID LAYOUT STYLES
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: orientation === 'landscape' ? 5 : 3,
    height: '90%', // Fill remaining space
  },
  gridDayColumn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0', // Slate-200
    borderRadius: 3,
    backgroundColor: '#f8fafc', // Slate-50
    flexDirection: 'column',
  },
  gridDayHeader: {
    backgroundColor: '#3b82f6', // Blue-500
    padding: 6,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  gridDayTitle: {
    fontSize: orientation === 'landscape' ? 10 : 8,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  gridActivityList: {
    padding: orientation === 'landscape' ? 6 : 4,
    flexDirection: 'column',
    gap: 4,
  },
  // LIST LAYOUT STYLES (Classic)
  listContainer: {
    flexDirection: 'column',
    gap: 8,
  },
  listDaySection: {
    marginBottom: 6,
  },
  listDayHeader: {
    backgroundColor: '#f1f5f9', // Slate-100
    padding: 6,
    borderRadius: 4,
    marginBottom: 4,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  listDayTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#334155',
  },
  // COMMON ACTIVITY ITEMS
  activityItem: {
    backgroundColor: '#ffffff',
    padding: orientation === 'landscape' ? 5 : 3,
    borderRadius: 3,
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6', // Default blue
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 2,
  },
  activityTime: {
    fontSize: orientation === 'landscape' ? 8 : 7,
    fontWeight: 'bold',
    color: '#475569',
    marginBottom: 2,
  },
  activityTitle: {
    fontSize: orientation === 'landscape' ? 9 : 8,
    color: '#1e293b',
  },
  childBadge: {
    fontSize: orientation === 'landscape' ? 7 : 6,
    color: '#ffffff',
    backgroundColor: '#64748b',
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 2,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    fontSize: 8,
    color: '#94a3b8',
    textAlign: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

let styles: any; // Dynamic styles container

// Activity Item Component
const ActivityItem: React.FC<{ activity: ProcessedActivity, layout: 'list' | 'grid' }> = ({ activity, layout }) => (
  <View style={[
    styles.activityItem,
    { borderLeftColor: getActivityColor(activity.title) },
    layout === 'list' && { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8 }
  ]}>
    <Text style={styles.activityTime}>
      {formatTime12Hour(activity.startTime)}
      {layout === 'grid' && ` - ${formatTime12Hour(activity.endTime)}`}
    </Text>
    <View style={{ flex: 1 }}>
      <Text style={styles.activityTitle}>
        {activity.title}
      </Text>
      {activity.childName && (
        <Text style={styles.childBadge}>{activity.childName}</Text>
      )}
    </View>
  </View>
);

const CalendarPDFDocument: React.FC<CalendarPDFProps> = ({
  activities = [],
  title = 'Family Calendar',
  view = 'weekly',
  orientation = 'portrait',
  layout = 'list'
}) => {
  styles = createStyles(orientation, layout);
  const dayActivities = processActivities(activities);
  const dateRange = dayActivities.length > 0
    ? `${formatDateDisplay(dayActivities[0].date)} - ${formatDateDisplay(dayActivities[dayActivities.length - 1].date)}`
    : '';

  return (
    <Document>
      <Page size="A4" orientation={orientation} style={styles.page}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{view.charAt(0).toUpperCase() + view.slice(1)} Schedule • {dateRange}</Text>
          </View>
          <Text style={styles.subtitle}>{activities.length} Events</Text>
        </View>

        {layout === 'grid' ? (
          <View style={styles.gridContainer}>
            {dayActivities.map((day, i) => (
              <View key={i} style={styles.gridDayColumn}>
                <View style={styles.gridDayHeader}>
                  <Text style={styles.gridDayTitle}>{day.dayName.substring(0, 3).toUpperCase()} {formatDateDisplay(day.date)}</Text>
                </View>
                <View style={styles.gridActivityList}>
                  {day.activities.map((act, j) => <ActivityItem key={j} activity={act} layout="grid" />)}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.listContainer}>
            {dayActivities.map((day, i) => (
              <View key={i} style={styles.listDaySection}>
                <View style={styles.listDayHeader}>
                  <Text style={styles.listDayTitle}>{day.dayName}, {formatDateDisplay(day.date)}</Text>
                </View>
                {day.activities.map((act, j) => (
                  <View key={j} style={{ flexDirection: 'row', marginLeft: 10, marginBottom: 4 }}>
                    <Text style={{ fontSize: 9, width: 60, color: '#64748b', marginTop: 2 }}>{formatTime12Hour(act.startTime)}</Text>
                    <View style={{ flex: 1, backgroundColor: '#f8fafc', padding: 4, borderRadius: 2, borderLeftWidth: 3, borderLeftColor: getActivityColor(act.title) }}>
                      <Text style={{ fontSize: 10, color: '#334155', fontWeight: 'bold' }}>{act.title}</Text>
                      <Text style={{ fontSize: 8, color: '#94a3b8' }}>{act.childName}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        <View style={styles.footer}>
          <Text>Generated by Kivity Family App</Text>
          <Text>{new Date().toLocaleDateString()}</Text>
        </View>
      </Page>
    </Document>
  );
};

const generatePDF = async (
  activities: Activity[],
  view: 'daily' | 'weekly' | 'monthly' = 'weekly',
  title?: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
  layout: 'list' | 'grid' = 'list'
): Promise<Blob> => {
  return pdf(
    <CalendarPDFDocument
      activities={activities}
      view={view}
      title={title}
      orientation={orientation}
      layout={layout}
    />
  ).toBlob();
};

export { CalendarPDFDocument, generatePDF };
export default CalendarPDFDocument;
