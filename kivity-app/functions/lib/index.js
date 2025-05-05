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
exports.removeCoParentRelationship = exports.onCoParentInvitationCreated = exports.sendCoParentInvitation = exports.onUserCreate = exports.sendPasswordResetConfirmation = exports.sendWelcomeEmail = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");
const cors = require("cors");
// Initialize Firebase Admin
admin.initializeApp();
// Configure CORS middleware
const corsHandler = cors({ origin: true });
// Configure nodemailer - with fallback for local development
const configureTransport = async () => {
    var _a, _b, _c, _d;
    // Check if we're running in development/emulator
    const isEmulator = process.env.FUNCTIONS_EMULATOR === 'true';
    // For production, use environment variables
    const SMTP_HOST = ((_a = functions.config().smtp) === null || _a === void 0 ? void 0 : _a.host) || 'smtp.gmail.com';
    const SMTP_PORT = parseInt(((_b = functions.config().smtp) === null || _b === void 0 ? void 0 : _b.port) || '587');
    const SMTP_USER = ((_c = functions.config().smtp) === null || _c === void 0 ? void 0 : _c.user) || 'your-email@gmail.com';
    const SMTP_PASS = ((_d = functions.config().smtp) === null || _d === void 0 ? void 0 : _d.pass) || 'your-app-password';
    // If we're in development and don't have real SMTP credentials, use ethereal.email test account
    if (isEmulator && (SMTP_USER === 'your-email@gmail.com' || !SMTP_PASS)) {
        console.log('Using test email account for development...');
        // Create a test account at ethereal.email
        const testAccount = await nodemailer.createTestAccount();
        // Create a test transport
        return nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });
    }
    // Use real SMTP configuration
    console.log(`Using SMTP configuration: ${SMTP_HOST}:${SMTP_PORT}`);
    return nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465, // true for 465, false for other ports
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS,
        },
    });
};
// Helper to log preview URL for development environments
const logEmailPreviewUrl = (info) => {
    // If using ethereal.email, log the preview URL
    if (info && info.messageId && info.preview) {
        console.log('Message sent: %s', info.messageId);
        console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }
};
// Function to send welcome email
exports.sendWelcomeEmail = functions.https.onRequest((request, response) => {
    return corsHandler(request, response, async () => {
        var _a, _b, _c, _d;
        try {
            // Check if method is POST
            if (request.method !== 'POST') {
                response.status(405).send('Method Not Allowed');
                return;
            }
            // Get request body
            const { email, name } = request.body;
            if (!email) {
                response.status(400).send('Email is required');
                return;
            }
            // Configure transport
            const transporter = await configureTransport();
            // Setup email data
            const mailOptions = {
                from: `"Kivity App" <${((_a = functions.config().smtp) === null || _a === void 0 ? void 0 : _a.user) || 'noreply@kivity.app'}>`,
                to: email,
                subject: 'Welcome to Kivity - Your After-School Activity Scheduler',
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #1976d2; padding: 20px; text-align: center; color: white;">
              <h1>Welcome to Kivity!</h1>
            </div>
            <div style="padding: 20px; border: 1px solid #e0e0e0; border-top: none;">
              <p>Hello ${name || 'there'},</p>
              <p>Thank you for joining Kivity, your all-in-one solution for managing your children's after-school activities!</p>
              <p>With Kivity, you can:</p>
              <ul>
                <li>Create and manage your children's profiles</li>
                <li>Schedule and track after-school activities</li>
                <li>Get calendar views of all activities</li>
                <li>Receive reminders for upcoming events</li>
                <li>Coordinate with co-parents (Premium feature)</li>
              </ul>
              <p>We're excited to help you simplify your family's activity management!</p>
              <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
              <div style="margin-top: 30px; text-align: center;">
                <a href="${((_b = functions.config().app) === null || _b === void 0 ? void 0 : _b.url) || 'https://kivity.app'}" 
                   style="background-color: #1976d2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                  Get Started Now
                </a>
              </div>
              <p style="margin-top: 30px; font-size: 0.8em; color: #757575;">
                If you did not sign up for Kivity, please ignore this email.
              </p>
            </div>
            <div style="background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 0.8em; color: #757575;">
              <p>© ${new Date().getFullYear()} Kivity App. All rights reserved.</p>
              <p>
                <a href="${((_c = functions.config().app) === null || _c === void 0 ? void 0 : _c.url) || 'https://kivity.app'}/terms" style="color: #1976d2; text-decoration: none;">Terms of Service</a> |
                <a href="${((_d = functions.config().app) === null || _d === void 0 ? void 0 : _d.url) || 'https://kivity.app'}/privacy" style="color: #1976d2; text-decoration: none;">Privacy Policy</a>
              </p>
            </div>
          </div>
        `,
            };
            // Send email
            const info = await transporter.sendMail(mailOptions);
            // Log preview URL if in development
            logEmailPreviewUrl(info);
            // Return success
            response.status(200).send({ success: true, message: 'Welcome email sent successfully' });
        }
        catch (error) {
            console.error('Error sending welcome email:', error);
            response.status(500).send({ error: 'Failed to send welcome email' });
        }
    });
});
// Function to send password reset confirmation
exports.sendPasswordResetConfirmation = functions.https.onRequest((request, response) => {
    return corsHandler(request, response, async () => {
        var _a, _b;
        try {
            // Check if method is POST
            if (request.method !== 'POST') {
                response.status(405).send('Method Not Allowed');
                return;
            }
            // Get request body
            const { email } = request.body;
            if (!email) {
                response.status(400).send('Email is required');
                return;
            }
            // Configure transport
            const transporter = await configureTransport();
            // Setup email data
            const mailOptions = {
                from: `"Kivity App" <${((_a = functions.config().smtp) === null || _a === void 0 ? void 0 : _a.user) || 'noreply@kivity.app'}>`,
                to: email,
                subject: 'Password Reset Confirmation - Kivity App',
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #1976d2; padding: 20px; text-align: center; color: white;">
              <h1>Password Reset Confirmation</h1>
            </div>
            <div style="padding: 20px; border: 1px solid #e0e0e0; border-top: none;">
              <p>Hello,</p>
              <p>We've received a request to reset your password for your Kivity account.</p>
              <p>If you didn't make this request, you can safely ignore this email.</p>
              <p>Your password has been reset successfully.</p>
              <p>You can now log in with your new password.</p>
              <div style="margin-top: 30px; text-align: center;">
                <a href="${((_b = functions.config().app) === null || _b === void 0 ? void 0 : _b.url) || 'https://kivity.app'}/login" 
                   style="background-color: #1976d2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                  Log In Now
                </a>
              </div>
            </div>
            <div style="background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 0.8em; color: #757575;">
              <p>© ${new Date().getFullYear()} Kivity App. All rights reserved.</p>
            </div>
          </div>
        `,
            };
            // Send email
            const info = await transporter.sendMail(mailOptions);
            // Log preview URL if in development
            logEmailPreviewUrl(info);
            // Return success
            response.status(200).send({ success: true, message: 'Password reset confirmation sent successfully' });
        }
        catch (error) {
            console.error('Error sending password reset confirmation:', error);
            response.status(500).send({ error: 'Failed to send password reset confirmation' });
        }
    });
});
// Handle new user creation in Firestore - trigger welcome email
exports.onUserCreate = functions.firestore
    .document('users/{userId}')
    .onCreate(async (snapshot, context) => {
    var _a, _b, _c, _d;
    try {
        const userData = snapshot.data();
        if (!userData || !userData.email) {
            console.error('User data or email missing');
            return null;
        }
        // Configure transport
        const transporter = await configureTransport();
        // Setup email data
        const mailOptions = {
            from: `"Kivity App" <${((_a = functions.config().smtp) === null || _a === void 0 ? void 0 : _a.user) || 'noreply@kivity.app'}>`,
            to: userData.email,
            subject: 'Welcome to Kivity - Your After-School Activity Scheduler',
            html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #1976d2; padding: 20px; text-align: center; color: white;">
              <h1>Welcome to Kivity!</h1>
            </div>
            <div style="padding: 20px; border: 1px solid #e0e0e0; border-top: none;">
              <p>Hello ${userData.firstName || 'there'},</p>
              <p>Thank you for joining Kivity, your all-in-one solution for managing your children's after-school activities!</p>
              <p>With Kivity, you can:</p>
              <ul>
                <li>Create and manage your children's profiles</li>
                <li>Schedule and track after-school activities</li>
                <li>Get calendar views of all activities</li>
                <li>Receive reminders for upcoming events</li>
                <li>Coordinate with co-parents (Premium feature)</li>
              </ul>
              <p>We're excited to help you simplify your family's activity management!</p>
              <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
              <div style="margin-top: 30px; text-align: center;">
                <a href="${((_b = functions.config().app) === null || _b === void 0 ? void 0 : _b.url) || 'https://kivity.app'}" 
                   style="background-color: #1976d2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                  Get Started Now
                </a>
              </div>
            </div>
            <div style="background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 0.8em; color: #757575;">
              <p>© ${new Date().getFullYear()} Kivity App. All rights reserved.</p>
              <p>
                <a href="${((_c = functions.config().app) === null || _c === void 0 ? void 0 : _c.url) || 'https://kivity.app'}/terms" style="color: #1976d2; text-decoration: none;">Terms of Service</a> |
                <a href="${((_d = functions.config().app) === null || _d === void 0 ? void 0 : _d.url) || 'https://kivity.app'}/privacy" style="color: #1976d2; text-decoration: none;">Privacy Policy</a>
              </p>
            </div>
          </div>
        `,
        };
        // Send email
        const info = await transporter.sendMail(mailOptions);
        // Log preview URL if in development
        logEmailPreviewUrl(info);
        console.log(`Welcome email sent to ${userData.email}`);
        return null;
    }
    catch (error) {
        console.error('Error sending welcome email on user create:', error);
        return null;
    }
});
// Function to send co-parent invitation
exports.sendCoParentInvitation = functions.https.onRequest((request, response) => {
    return corsHandler(request, response, async () => {
        var _a, _b, _c, _d;
        try {
            // Check if method is POST
            if (request.method !== 'POST') {
                response.status(405).send('Method Not Allowed');
                return;
            }
            // Get request body
            const { inviterName, inviterEmail, inviteeEmail, token, expiresAt } = request.body;
            if (!inviteeEmail || !token) {
                response.status(400).send('Email and token are required');
                return;
            }
            // Configure transport
            const transporter = await configureTransport();
            // Format expiry date
            const expiryDate = new Date(expiresAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            // Setup email data
            const mailOptions = {
                from: `"Kivity App" <${((_a = functions.config().smtp) === null || _a === void 0 ? void 0 : _a.user) || 'noreply@kivity.app'}>`,
                to: inviteeEmail,
                subject: `${inviterName} has invited you to co-parent on Kivity`,
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #1976d2; padding: 20px; text-align: center; color: white;">
              <h1>Co-Parent Invitation</h1>
            </div>
            <div style="padding: 20px; border: 1px solid #e0e0e0; border-top: none;">
              <p>Hello,</p>
              <p><strong>${inviterName}</strong> (${inviterEmail}) has invited you to co-parent on Kivity!</p>
              <p>Kivity is an after-school activity scheduler that helps parents coordinate their children's activities. By accepting this invitation, you'll be able to:</p>
              <ul>
                <li>View and manage shared children's activities</li>
                <li>Add and edit activities for shared children</li>
                <li>Receive notifications about schedule changes</li>
                <li>Coordinate schedules efficiently</li>
              </ul>
              <p>This invitation will expire on ${expiryDate}.</p>
              <div style="margin-top: 30px; text-align: center;">
                <a href="${((_b = functions.config().app) === null || _b === void 0 ? void 0 : _b.url) || 'https://kivity.app'}/accept-invitation/${token}" 
                   style="background-color: #1976d2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                  Accept Invitation
                </a>
              </div>
              <p style="margin-top: 30px; font-size: 0.8em; color: #757575;">
                If you did not expect this invitation, you can safely ignore this email.
              </p>
            </div>
            <div style="background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 0.8em; color: #757575;">
              <p>© ${new Date().getFullYear()} Kivity App. All rights reserved.</p>
              <p>
                <a href="${((_c = functions.config().app) === null || _c === void 0 ? void 0 : _c.url) || 'https://kivity.app'}/terms" style="color: #1976d2; text-decoration: none;">Terms of Service</a> |
                <a href="${((_d = functions.config().app) === null || _d === void 0 ? void 0 : _d.url) || 'https://kivity.app'}/privacy" style="color: #1976d2; text-decoration: none;">Privacy Policy</a>
              </p>
            </div>
          </div>
        `,
            };
            // Send email
            const info = await transporter.sendMail(mailOptions);
            // Log preview URL if in development
            logEmailPreviewUrl(info);
            // Return success
            response.status(200).send({ success: true, message: 'Co-parent invitation sent successfully' });
        }
        catch (error) {
            console.error('Error sending co-parent invitation:', error);
            response.status(500).send({ error: 'Failed to send co-parent invitation' });
        }
    });
});
// Add a new Firestore trigger to automatically send emails when an invitation is created
exports.onCoParentInvitationCreated = functions.firestore
    .document('coParentInvitations/{invitationId}')
    .onCreate(async (snapshot, context) => {
    try {
        const invitationData = snapshot.data();
        const invitationId = context.params.invitationId;
        console.log(`New co-parent invitation created: ${invitationId}`);
        // Check if we have all required data
        if (!invitationData.recipientEmail || !invitationData.senderName || !invitationData.senderEmail) {
            console.error('Missing required data for sending invitation email');
            return null;
        }
        // Calculate expiry date (30 days from now)
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        // Create a mock request to pass to sendCoParentInvitation
        const mockRequest = {
            method: 'POST',
            body: {
                inviterName: invitationData.senderName,
                inviterEmail: invitationData.senderEmail,
                inviteeEmail: invitationData.recipientEmail,
                token: invitationId,
                expiresAt: new Date(new Date().getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
            },
            get: () => null,
            headers: {}
        };
        // Create a mock response to pass to sendCoParentInvitation
        const mockResponse = {
            status: (code) => ({
                send: (data) => {
                    console.log(`Email sending response [${code}]:`, data);
                    return null;
                }
            }),
            setHeader: (key, value) => { },
            end: () => { },
            statusCode: 200
        };
        // Instead of using corsHandler, directly call the email sending function
        // This avoids TypeScript errors with the corsHandler
        try {
            await (0, exports.sendCoParentInvitation)(mockRequest, mockResponse);
            console.log(`Co-parent invitation email triggered for ${invitationData.recipientEmail}`);
        }
        catch (emailError) {
            console.error('Error in email sending function:', emailError);
        }
        return null;
    }
    catch (error) {
        console.error('Error sending co-parent invitation email:', error);
        return null;
    }
});
// Function to remove co-parent relationship
exports.removeCoParentRelationship = functions.https.onCall(async (data, context) => {
    // Ensure the user is authenticated
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'You must be logged in to remove a co-parent relationship.');
    }
    const { coParentUserId } = data;
    const userId = context.auth.uid;
    // Validate input
    if (!coParentUserId || typeof coParentUserId !== 'string') {
        throw new functions.https.HttpsError('invalid-argument', 'The function must be called with a valid coParentUserId.');
    }
    try {
        console.log(`Attempting to remove co-parent relationship between ${userId} and ${coParentUserId}`);
        // Get references to both user documents
        const userRef = admin.firestore().doc(`users/${userId}`);
        const coParentRef = admin.firestore().doc(`users/${coParentUserId}`);
        // Get both documents
        const [userDoc, coParentDoc] = await Promise.all([
            userRef.get(),
            coParentRef.get()
        ]);
        // Check if the documents exist
        if (!userDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'User document not found.');
        }
        if (!coParentDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'Co-parent document not found.');
        }
        // Get the data from the documents
        const userData = userDoc.data();
        const coParentData = coParentDoc.data();
        if (!userData || !coParentData) {
            throw new functions.https.HttpsError('internal', 'Failed to get document data.');
        }
        // Process the current user's co-parents array
        const userCoParents = userData.coParents || [];
        const updatedUserCoParents = userCoParents.filter((cp) => cp.userId !== coParentUserId);
        // Process the co-parent's co-parents array
        const coParentCoParents = coParentData.coParents || [];
        const updatedCoParentCoParents = coParentCoParents.filter((cp) => cp.userId !== userId);
        // Update both documents in a transaction to ensure consistency
        const db = admin.firestore();
        await db.runTransaction(async (transaction) => {
            transaction.update(userRef, { coParents: updatedUserCoParents });
            transaction.update(coParentRef, { coParents: updatedCoParentCoParents });
        });
        console.log(`Successfully removed co-parent relationship between ${userId} and ${coParentUserId}`);
        return { success: true };
    }
    catch (error) {
        console.error(`Error removing co-parent relationship: ${error}`);
        throw new functions.https.HttpsError('internal', 'An error occurred while removing the co-parent relationship.', error);
    }
});
// Export admin functions
__exportStar(require("./admin"), exports);
//# sourceMappingURL=index.js.map