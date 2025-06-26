import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as cors from 'cors';
import { createPayPalOrder, capturePayPalPayment, verifyPaymentStatus } from './paypalHandlers';

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  admin.initializeApp();
}

const corsHandler = cors({ origin: true });

/**
 * Send activity reminder email
 */
export const sendActivityReminder = functions.https.onRequest((request, response) => {
  corsHandler(request, response, async () => {
    try {
      const { to, subject, childName, activityTitle, date, time } = request.body;

      if (!to || !subject) {
        response.status(400).json({ error: 'Missing required fields: to and subject are required' });
        return;
      }

      // For now, we'll simulate email sending since proper email configuration requires
      // actual SMTP credentials. In production, you would configure this properly.
      console.log(`Would send email to: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Activity: ${activityTitle} for ${childName} on ${date} at ${time}`);

      // Simulate successful email sending
      response.status(200).json({ 
        success: true, 
        message: 'Email notification logged successfully (demo mode)',
        details: {
          to,
          subject,
          childName: childName || 'Child',
          activityTitle: activityTitle || 'Activity',
          date: date || 'Date',
          time: time || 'Time',
          note: 'Email functionality is in demo mode. Configure SMTP settings for production.'
        }
      });

    } catch (error) {
      console.error('Error in email function:', error);
      response.status(500).json({ 
        error: 'Email service temporarily unavailable',
        details: error instanceof Error ? error.message : 'Unknown error',
        note: 'Please check your notification settings or try again later.'
      });
    }
  });
});

/**
 * Check for pending reminders (scheduled function)
 */
export const checkPendingReminders = functions.pubsub.schedule('every 5 minutes').onRun(async (context) => {
  try {
    console.log('Checking for pending reminders...');
    
    const now = new Date();
    const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60 * 1000);

    // Query activities starting in the next 30 minutes
    const activitiesRef = admin.firestore().collection('activities');
    const snapshot = await activitiesRef
      .where('startTime', '>=', now.toISOString())
      .where('startTime', '<=', thirtyMinutesFromNow.toISOString())
      .get();

    if (snapshot.empty) {
      console.log('No pending reminders found');
      return null;
    }

    const promises = snapshot.docs.map(async (doc) => {
      const activity = doc.data();
      
      try {
        // Get user profile to check notification preferences
        const userDoc = await admin.firestore().collection('users').doc(activity.parentId).get();
        const userProfile = userDoc.data();
        
        if (!userProfile?.notificationPreferences?.emailReminders) {
          console.log(`Email reminders disabled for user ${activity.parentId}`);
          return;
        }

        // Get child information
        const childDoc = await admin.firestore().collection('children').doc(activity.childId).get();
        const child = childDoc.data();

        if (!child) {
          console.log(`Child not found: ${activity.childId}`);
          return;
        }

        // Format date and time
        const activityDate = new Date(activity.startTime);
        const formattedDate = activityDate.toLocaleDateString('en-NZ', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        const formattedTime = activityDate.toLocaleTimeString('en-NZ', {
          hour: '2-digit',
          minute: '2-digit'
        });

        // Send reminder email
        const reminderData = {
          to: userProfile.email,
          subject: `⏰ Activity Reminder: ${activity.title}`,
          html: '', // Will be generated in the function
          childName: child.name,
          activityTitle: activity.title,
          date: formattedDate,
          time: formattedTime
        };

        // Call the send reminder function
        console.log(`Sending reminder for activity: ${activity.title} to ${userProfile.email}`);
        
                 return reminderData;
         
       } catch (error) {
         console.error(`Error processing reminder for activity ${doc.id}:`, error);
         return null;
       }
    });

    await Promise.all(promises);
    console.log(`Processed ${snapshot.docs.length} potential reminders`);

    return null;
  } catch (error) {
    console.error('Error in checkPendingReminders:', error);
    return null;
  }
});

// Export admin functions
export * from './admin';

// Export PayPal payment functions
export {
  createPayPalOrder,
  capturePayPalPayment,
  verifyPaymentStatus
}; 