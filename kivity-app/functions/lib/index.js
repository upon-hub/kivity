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
const nodemailer = require("nodemailer");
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
 * Get SMTP transporter based on configuration
 * Checks Firebase Functions config first, then Firestore settings
 */
async function getEmailTransporter() {
    try {
        // First, try to get SMTP config from Firebase Functions config
        const functionsConfig = functions.config();
        const smtpConfig = functionsConfig.smtp;
        if ((smtpConfig === null || smtpConfig === void 0 ? void 0 : smtpConfig.host) && (smtpConfig === null || smtpConfig === void 0 ? void 0 : smtpConfig.user) && (smtpConfig === null || smtpConfig === void 0 ? void 0 : smtpConfig.pass)) {
            return nodemailer.createTransport({
                host: smtpConfig.host,
                port: smtpConfig.port || 587,
                secure: smtpConfig.secure === 'true' || smtpConfig.port === '465',
                auth: {
                    user: smtpConfig.user,
                    pass: smtpConfig.pass
                }
            });
        }
        // Fallback: Check Firestore settings (less secure, but allows admin panel configuration)
        const settingsDoc = await admin.firestore().collection('settings').doc('smtp').get();
        if (settingsDoc.exists) {
            const settings = settingsDoc.data();
            if ((settings === null || settings === void 0 ? void 0 : settings.enabled) && (settings === null || settings === void 0 ? void 0 : settings.host) && (settings === null || settings === void 0 ? void 0 : settings.user)) {
                // Note: Password should come from Functions config, not Firestore
                // This is a fallback for development/testing
                const password = (smtpConfig === null || smtpConfig === void 0 ? void 0 : smtpConfig.pass) || process.env.SMTP_PASSWORD;
                if (password) {
                    return nodemailer.createTransport({
                        host: settings.host,
                        port: settings.port || 587,
                        secure: settings.secure || false,
                        auth: {
                            user: settings.user,
                            pass: password
                        }
                    });
                }
            }
        }
        return null;
    }
    catch (error) {
        console.error('Error creating email transporter:', error);
        return null;
    }
}
/**
 * Send email using configured SMTP
 */
async function sendEmail(to, subject, html, from) {
    var _a;
    try {
        const transporter = await getEmailTransporter();
        if (!transporter) {
            return {
                success: false,
                message: 'Email service not configured. Please configure SMTP settings.',
                error: 'No SMTP transporter available'
            };
        }
        const mailOptions = {
            from: from || ((_a = functions.config().smtp) === null || _a === void 0 ? void 0 : _a.from) || 'noreply@kivity-anz.web.app',
            to,
            subject,
            html
        };
        const info = await transporter.sendMail(mailOptions);
        return {
            success: true,
            message: `Email sent successfully. Message ID: ${info.messageId}`
        };
    }
    catch (error) {
        console.error('Error sending email:', error);
        return {
            success: false,
            message: 'Failed to send email',
            error: error.message || 'Unknown error'
        };
    }
}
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
        // Try to send email via SMTP
        const emailResult = await sendEmail(invitation.recipientEmail, emailSubject, emailBody, 'noreply@kivity-anz.web.app');
        // Log email details in Firestore
        await admin.firestore().collection('emailLogs').add({
            type: 'coparent_invitation',
            invitationId,
            to: invitation.recipientEmail,
            from: invitation.senderEmail,
            subject: emailSubject,
            body: emailBody,
            status: emailResult.success ? 'sent' : 'failed',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            note: emailResult.success
                ? `Email sent successfully: ${emailResult.message}`
                : `Email sending failed: ${emailResult.message}. ${emailResult.error || ''}`
        });
        if (emailResult.success) {
            console.log('✅ CoParent invitation email sent successfully to:', invitation.recipientEmail);
        }
        else {
            console.warn('⚠️ CoParent invitation email failed to send:', emailResult.message);
        }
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
            // Generate HTML email body
            const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2196f3;">${subject}</h2>
          ${childName ? `<p><strong>Child:</strong> ${childName}</p>` : ''}
          ${activityTitle ? `<p><strong>Activity:</strong> ${activityTitle}</p>` : ''}
          ${date ? `<p><strong>Date:</strong> ${date}</p>` : ''}
          ${time ? `<p><strong>Time:</strong> ${time}</p>` : ''}
          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
          <p style="color: #999; font-size: 12px;">
            This is an automated message from Kivity Family Activity Management.
          </p>
        </div>
      `;
            // Try to send email via SMTP
            const emailResult = await sendEmail(to, subject, htmlBody);
            // Log email attempt
            await admin.firestore().collection('emailLogs').add({
                type: 'activity_reminder',
                to,
                from: 'noreply@kivity-anz.web.app',
                subject,
                body: htmlBody,
                status: emailResult.success ? 'sent' : 'failed',
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                note: emailResult.success
                    ? `Email sent successfully: ${emailResult.message}`
                    : `Email sending failed: ${emailResult.message}. ${emailResult.error || ''}`
            });
            if (emailResult.success) {
                response.status(200).json({
                    success: true,
                    message: 'Email sent successfully',
                    details: {
                        to,
                        subject,
                        childName: childName || 'Child',
                        activityTitle: activityTitle || 'Activity',
                        date: date || 'Date',
                        time: time || 'Time',
                        messageId: emailResult.message
                    }
                });
            }
            else {
                response.status(500).json({
                    success: false,
                    message: 'Email sending failed',
                    error: emailResult.message,
                    details: {
                        to,
                        subject,
                        note: 'Email was logged but not sent. Please configure SMTP settings.'
                    }
                });
            }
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