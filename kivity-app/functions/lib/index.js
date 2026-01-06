"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPaymentStatus = exports.capturePayPalPayment = exports.createPayPalOrder = exports.checkPendingReminders = exports.sendActivityReminder = exports.sendCoParentInvitationEmail = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const cors = require("cors");
const paypalHandlers_1 = require("./paypalHandlers");
Object.defineProperty(exports, "createPayPalOrder", { enumerable: true, get: function () { return paypalHandlers_1.createPayPalOrder; } });
Object.defineProperty(exports, "capturePayPalPayment", { enumerable: true, get: function () { return paypalHandlers_1.capturePayPalPayment; } });
Object.defineProperty(exports, "verifyPaymentStatus", { enumerable: true, get: function () { return paypalHandlers_1.verifyPaymentStatus; } });
// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
    admin.initializeApp();
}
const corsHandler = cors({ origin: true });
/**
 * Send Co-Parent invitation email when a new invitation is created
 * Triggered automatically when a document is created in coParentInvitations collection
 */
exports.sendCoParentInvitationEmail = functions.firestore
    .document('coParentInvitations/{invitationId}')
    .onCreate(async (snap, context) => {
    try {
        const invitation = snap.data();
        const invitationId = context.params.invitationId;
        console.log('New CoParent invitation created:', {
            invitationId,
            senderEmail: invitation.senderEmail,
            recipientEmail: invitation.recipientEmail,
            childName: invitation.childName
        });
        // Prepare email content
        const emailSubject = `📨 ${invitation.senderName} wants to share co-parenting for ${invitation.childName}`;
        const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2196f3;">Kivity Co-Parent Invitation</h2>

          <p>Hi there!</p>

          <p><strong>${invitation.senderName}</strong> (${invitation.senderEmail}) has invited you to share co-parenting activities for <strong>${invitation.childName}</strong> on Kivity.</p>

          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0;"><strong>What does this mean?</strong></p>
            <ul style="margin-top: 10px;">
              <li>You'll both be able to see and manage ${invitation.childName}'s activities</li>
              <li>Real-time synchronization of schedules</li>
              <li>Better coordination between households</li>
            </ul>
          </div>

          <p><strong>To accept this invitation:</strong></p>
          <ol>
            <li>Log in to your Kivity account at <a href="https://kivity-anz.web.app" style="color: #2196f3;">kivity-anz.web.app</a></li>
            <li>Go to the "Co-Parents" section</li>
            <li>Review and accept the invitation</li>
          </ol>

          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            If you don't have a Kivity account yet, please create one using this email address (${invitation.recipientEmail}) to see the invitation.
          </p>

          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">

          <p style="color: #999; font-size: 12px;">
            This is an automated message from Kivity Family Activity Management.
            If you believe you received this email in error, please ignore it.
          </p>
        </div>
      `;
        // Log email details (in production, this would send via SendGrid/SMTP)
        console.log('CoParent Invitation Email Details:', {
            to: invitation.recipientEmail,
            subject: emailSubject,
            from: 'noreply@kivity-anz.web.app'
        });
        // In production, you would send via email service like SendGrid:
        // await sendGridClient.send({
        //   to: invitation.recipientEmail,
        //   from: 'noreply@kivity-anz.web.app',
        //   subject: emailSubject,
        //   html: emailBody
        // });
        // For now, store email log in Firestore for tracking
        await admin.firestore().collection('emailLogs').add({
            type: 'coparent_invitation',
            invitationId,
            to: invitation.recipientEmail,
            from: invitation.senderEmail,
            subject: emailSubject,
            body: emailBody,
            status: 'logged', // Change to 'sent' when actual email service is configured
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            note: 'Email logged successfully. Configure email service (SendGrid/SMTP) for actual delivery.'
        });
        console.log('✅ CoParent invitation email logged successfully for:', invitation.recipientEmail);
        return null;
    }
    catch (error) {
        console.error('❌ Error sending co-parent invitation email:', error);
        return null;
    }
});
/**
 * Send activity reminder email
 */
exports.sendActivityReminder = functions.https.onRequest((request, response) => {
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
        }
        catch (error) {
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
exports.checkPendingReminders = functions.pubsub.schedule('every 5 minutes').onRun(async (context) => {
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
            var _a;
            const activity = doc.data();
            try {
                // Get user profile to check notification preferences
                const userDoc = await admin.firestore().collection('users').doc(activity.parentId).get();
                const userProfile = userDoc.data();
                if (!((_a = userProfile === null || userProfile === void 0 ? void 0 : userProfile.notificationPreferences) === null || _a === void 0 ? void 0 : _a.emailReminders)) {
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
            }
            catch (error) {
                console.error(`Error processing reminder for activity ${doc.id}:`, error);
                return null;
            }
        });
        await Promise.all(promises);
        console.log(`Processed ${snapshot.docs.length} potential reminders`);
        return null;
    }
    catch (error) {
        console.error('Error in checkPendingReminders:', error);
        return null;
    }
});
// Export admin functions
__exportStar(require("./admin"), exports);
//# sourceMappingURL=index.js.map