"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onUserCreate = exports.sendPasswordResetConfirmation = exports.sendWelcomeEmail = void 0;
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
        secure: SMTP_PORT === 465,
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
//# sourceMappingURL=index.js.map