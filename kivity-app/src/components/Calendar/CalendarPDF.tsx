import React from 'react';
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer';
import { Activity } from '../../types/activity';

// Consistent styles for timetable layout
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: 15,
  },
  header: {
    marginBottom: 15,
    textAlign: 'center',
  },
  title: {
    fontSize: 16,
    color: '#1565c0',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 12,
    color: '#1565c0',
    marginBottom: 10,
  },
  table: {
    display: 'flex',
    width: '100%',
    borderStyle: 'solid',
    borderColor: '#1976d2',
    borderWidth: 1,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#1976d2',
    borderBottomStyle: 'solid',
    height: 30, // Fixed height for all rows
  },
  tableRowHeader: {
    backgroundColor: '#1976d2',
    height: 40, // Slightly taller header
  },
  tableHeaderCol: {
    width: '12.85%',
    borderRightWidth: 1,
    borderRightColor: '#ffffff',
    borderRightStyle: 'solid',
  },
  tableHeaderCell: {
    textAlign: 'center',
    margin: 4,
    fontSize: 10,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerChildName: {
    textAlign: 'center',
    fontSize: 8,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: -2,
  },
  timeCol: {
    width: '10%',
    borderRightWidth: 1,
    borderRightColor: '#1976d2',
    borderRightStyle: 'solid',
    backgroundColor: '#e3f2fd',
  },
  dayCol: {
    width: '12.85%',
    borderRightWidth: 1,
    borderRightColor: '#1976d2',
    borderRightStyle: 'solid',
    position: 'relative', // For absolute positioned activity blocks
  },
  timeCell: {
    textAlign: 'center',
    margin: 4,
    fontSize: 8,
    fontWeight: 'bold',
  },
  activityCell: {
    padding: 4,
    borderRadius: 2,
    height: '100%',
    overflow: 'hidden',
  },
  activityBlock: {
    position: 'absolute',
    left: 2,
    right: 2,
    borderRadius: 2,
    padding: 4,
    overflow: 'hidden',
    zIndex: 2,
  },
  emptyCell: {
    textAlign: 'center',
    fontSize: 7,
    color: '#999999',
    fontStyle: 'italic',
    fontWeight: 'bold',
  },
  swimActivityCell: {
    backgroundColor: '#673ab7', // Purple for swimming
    color: 'white',
  },
  fullDayActivityCell: {
    backgroundColor: '#3f51b5', // Indigo for full day
    color: 'white',
  },
  activityTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    color: 'inherit',
  },
  childName: {
    fontSize: 7,
    fontWeight: 'bold',
    color: 'inherit',
    marginTop: 1,
  },
});

// Format time in 12-hour format
const formatTime = (time: string): string => {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, '0')} ${period}`;
};

// Generate time slots from 5 AM to 11 PM
const generateTimeSlots = (): string[] => {
  const slots: string[] = [];
  for (let hour = 5; hour <= 22; hour++) { // Iterate from 5 (5 AM) up to 22 (10 PM slot, ends at 11 PM)
    slots.push(`${hour.toString().padStart(2, '0')}:00`);
  }
  return slots;
};

interface CalendarPDFProps {
  activities: Activity[];
  title?: string;
  view: 'daily' | 'weekly' | 'monthly';
}

interface ActivityBlock {
  id: string;
  activity: Activity;
  day: string;
  startSlot: number;
  endSlot: number;
  rowSpan: number;
}

// Process activities into blocks for PDF rendering
const processActivitiesForBlocks = (activities: Activity[], view: 'daily' | 'weekly' | 'monthly') => {
  const defaultDaysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const timeSlots = generateTimeSlots();
  
  // Group activities by day and title+child
  const activitiesByDayAndTitle: Record<string, Record<string, Activity[]>> = {};
  defaultDaysOfWeek.forEach(day => {
    activitiesByDayAndTitle[day] = {};
  });
  
  // Track which activity is dominant across the week
  let weekActivityCount: Record<string, number> = {};
  let weekActivityData: Record<string, Activity> = {};
  
  // Process each activity
  activities.forEach(activity => {
    try {
      // Handle based on view type and recurrence pattern
      if (!activity.isRecurring) {
        // Non-recurring activities
        const date = new Date(activity.date);
        const dayIndex = date.getDay(); // 0 = Sunday, 1 = Monday, ...
        // Convert to our order (Monday first)
        const adjustedDayIndex = dayIndex === 0 ? 6 : dayIndex - 1;
        const dayName = defaultDaysOfWeek[adjustedDayIndex];
        addActivityToDay(dayName, activity);
      } else if (activity.recurrence) {
        const { pattern, days: recurrenceDays } = activity.recurrence;
        
        // Handle different recurrence patterns
        switch (pattern) {
          case 'daily':
            // Add to all days for daily recurrence
            defaultDaysOfWeek.forEach(day => {
              addActivityToDay(day, activity);
              
              // Track week-long activities
              const activityKey = `${activity.title}-${activity.childName || ''}`;
              if (!weekActivityCount[activityKey]) {
                weekActivityCount[activityKey] = 0;
                weekActivityData[activityKey] = activity;
              }
              weekActivityCount[activityKey]++;
            });
            break;
            
          case 'weekly':
            // Add to specified days for weekly recurrence
            if (Array.isArray(recurrenceDays)) {
              let daysCount = 0;
              
              defaultDaysOfWeek.forEach(day => {
                if (recurrenceDays.some(d => d.toLowerCase() === day.toLowerCase())) {
                  addActivityToDay(day, activity);
                  daysCount++;
                }
              });
              
              // If this is a multi-day activity, track it
              if (daysCount >= 3) {
                const activityKey = `${activity.title}-${activity.childName || ''}`;
                if (!weekActivityCount[activityKey]) {
                  weekActivityCount[activityKey] = 0;
                  weekActivityData[activityKey] = activity;
                }
                weekActivityCount[activityKey] += daysCount;
              }
            }
            break;
            
          case 'monthly':
            // Only show on Saturday for monthly recurrence in PDF view
            const activityCopy = { ...activity, title: `${activity.title} Monthly` };
            if (view === 'monthly' || view === 'weekly') {
              addActivityToDay('Saturday', activityCopy);
            }
            break;
            
          default:
            console.log(`Unsupported recurrence pattern: ${pattern}`);
        }
      }
    } catch (error) {
      console.error('Error processing activity:', activity);
    }
  });
  
  // Helper function to add activity to its day group
  function addActivityToDay(day: string, activity: Activity) {
    // Create a group key based on title and child
    const groupKey = `${activity.title}-${activity.childName || ''}`;
    
    // Initialize group if needed
    if (!activitiesByDayAndTitle[day][groupKey]) {
      activitiesByDayAndTitle[day][groupKey] = [];
    }
    
    // Add to group
    activitiesByDayAndTitle[day][groupKey].push(activity);
  }
  
  // Find dominant activity for column headers
  let dominantActivityKey = '';
  let maxDayCount = 0;
  
  Object.entries(weekActivityCount).forEach(([key, count]) => {
    if (count > maxDayCount) {
      maxDayCount = count;
      dominantActivityKey = key;
    }
  });
  
  let dominantActivity = maxDayCount >= 5 ? weekActivityData[dominantActivityKey] : null;
  
  // Convert grouped activities into activity blocks
  const activityBlocks: ActivityBlock[] = [];
  
  Object.entries(activitiesByDayAndTitle).forEach(([day, groups]) => {
    Object.entries(groups).forEach(([groupKey, activities]) => {
      if (activities.length === 0) return;
      
      // Use the timespan of all activities in the group
      const startTimes = activities.map(a => a.startTime);
      const endTimes = activities.map(a => a.endTime);
      
      // Special handling for "Full day" activities
      let startTime = activities[0].title.toLowerCase().includes('full day') 
        ? '08:00:00' 
        : startTimes.reduce((earliest, time) => time < earliest ? time : earliest);
        
      let endTime = activities[0].title.toLowerCase().includes('full day')
        ? '17:00:00'
        : endTimes.reduce((latest, time) => time > latest ? time : latest);
      
      // Find slot indices
      const startHour = parseInt(startTime.substring(0, 2));
      const endHour = parseInt(endTime.substring(0, 2));
      
      const startSlotIndex = timeSlots.findIndex(slot => parseInt(slot.substring(0, 2)) >= startHour);
      let endSlotIndex = timeSlots.findIndex(slot => parseInt(slot.substring(0, 2)) >= endHour);
      
      // If end time is at the start of the hour, back up one slot
      if (endTime.substring(3, 5) === '00' && endSlotIndex > 0) {
        endSlotIndex--;
      }
      
      // If endSlotIndex is -1, set to the last slot
      if (endSlotIndex === -1) {
        endSlotIndex = timeSlots.length - 1;
      }
      
      // Calculate row span (at least 1)
      const rowSpan = Math.max(1, endSlotIndex - startSlotIndex + 1);
      
      // Create the block
      if (startSlotIndex !== -1) {
        activityBlocks.push({
          id: `${day}-${groupKey}-${startTime}`,
          activity: activities[0], // Use first activity for display
          day,
          startSlot: startSlotIndex,
          endSlot: endSlotIndex,
          rowSpan
        });
      }
    });
  });
  
  // Generate column headers
  const columnHeaders = defaultDaysOfWeek.map(day => {
    return { day, title: day };
  });
  
  return { activityBlocks, timeSlots, columnHeaders, dominantActivity };
};

// Improved Calendar PDF document with proper blocks
const CalendarPDFDocument: React.FC<CalendarPDFProps> = ({ activities = [], title, view = 'weekly' }) => {
  const { activityBlocks, timeSlots, columnHeaders, dominantActivity } = processActivitiesForBlocks(activities, view);
  const defaultDaysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  // Subtitle based on view
  let subtitle = "Weekly Schedule";
  if (view === 'daily') subtitle = "Daily Schedule";
  if (view === 'monthly') subtitle = "Monthly Schedule";
  
  // Calculate row height
  const rowHeight = 30; // Must match the tableRow height in styles
  
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {title && (
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
        )}
        
        <View style={styles.table}>
          {/* Table Header */}
          <View style={[styles.tableRow, styles.tableRowHeader]}>
            <View style={styles.timeCol}>
              <Text style={styles.tableHeaderCell}>Time</Text>
            </View>
            {columnHeaders.map(header => (
              <View key={header.day} style={styles.tableHeaderCol}>
                <Text style={styles.tableHeaderCell}>{header.title}</Text>
              </View>
            ))}
          </View>
          
          {/* Time Slots Rows */}
          {timeSlots.map((timeSlot, rowIndex) => (
            <View key={timeSlot} style={styles.tableRow}>
              {/* Time Column */}
              <View style={styles.timeCol}>
                <Text style={styles.timeCell}>{formatTime(timeSlot)}</Text>
              </View>
              
              {/* Day Columns with Absolute Positioned Activity Blocks */}
              {defaultDaysOfWeek.map(day => (
                <View key={`${day}-${timeSlot}`} style={styles.dayCol}>
                  {/* Render activity blocks that start at this row */}
                  {rowIndex === 0 && activityBlocks
                    .filter(block => block.day === day)
                    .map(block => {
                      // Calculate position and height
                      const top = block.startSlot * rowHeight;
                      const height = block.rowSpan * rowHeight - 1; // -1 for border
                      
                      // Determine style based on activity type
                      const isSwimming = block.activity.title.toLowerCase().includes('swimming');
                      const isFullDay = block.activity.title.toLowerCase().includes('full day');
                      
                      let blockStyle;
                      if (isSwimming) {
                        blockStyle = {
                          ...styles.activityBlock,
                          ...styles.swimActivityCell,
                          top,
                          height
                        };
                      } else if (isFullDay) {
                        blockStyle = {
                          ...styles.activityBlock,
                          ...styles.fullDayActivityCell,
                          top,
                          height
                        };
                      } else {
                        blockStyle = {
                          ...styles.activityBlock,
                          backgroundColor: block.activity.colorCode || '#e3f2fd',
                          top,
                          height
                        };
                      }
                      
                      return (
                        <View key={block.id} style={blockStyle}>
                          <Text style={styles.activityTitle}>{block.activity.title}</Text>
                          {block.activity.childName && (
                            <Text style={styles.childName}>
                              {block.activity.childName} • {block.activity.startTime.substring(0, 5)}-{block.activity.endTime.substring(0, 5)}
                            </Text>
                          )}
                        </View>
                      );
                    })
                  }
                  
                  {/* Empty cell marker (will be hidden by blocks) */}
                  <Text style={styles.emptyCell}>-</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
};

// Function to generate a PDF blob
const generatePDF = async (
  activities: Activity[], 
  view: 'daily' | 'weekly' | 'monthly' = 'weekly', 
  title?: string
): Promise<Blob> => {
  try {
    return await pdf(
      <CalendarPDFDocument activities={activities} view={view} title={title} />
    ).toBlob();
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};

// Export components and functions
export { CalendarPDFDocument, generatePDF };
export default CalendarPDFDocument; 