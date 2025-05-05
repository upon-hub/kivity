# Kivity Admin Setup Guide

This document explains how to set up and use the admin functionality in Kivity.

## Understanding Admin Roles

Kivity has three levels of user access:

1. **Regular Users**: Standard users who can manage their own children, activities, and co-parent relationships.
2. **System Administrators (isAdmin)**: Users who can manage all users, view their data, and directly manage co-parent relationships.
3. **Site Administrators (isSiteAdmin)**: Users who have full control over the application, including managing other administrators.

## Setting Up Admin Access

### Initial Setup

The first admin user must be created manually in the Firestore database:

1. Go to the Firebase Console > Firestore Database
2. Find your user document in the `users` collection
3. Add the field `isAdmin: true` to your user document
4. Reload the application and you should now have access to the Admin Panel

Alternatively, for development purposes, you can use the "Make Me Admin" button on the Admin Panel page when you first visit it.

### Managing Admin Users

Once you have at least one admin user, you can use the Admin Panel to:

- View all users in the system
- Grant admin privileges to other users
- Revoke admin privileges

Only users with `isSiteAdmin: true` can manage other administrators.

## Admin Functionality

### 1. Firebase Cloud Functions

The admin functionality is implemented using Firebase Cloud Functions, which allows you to bypass the Firestore security rules for administrative operations.

Key functions include:
- `listAllUsers`: Lists all users in the system
- `updateUserAdminStatus`: Grants or revokes admin privileges
- `manageCoParentRelationship`: Directly manages co-parent relationships

### 2. Admin Panel UI

The Admin Panel has three tabs:

- **User Tools**: Basic admin tools accessible to all admins
  - Direct Co-Parent Management for fixing relationship issues
  
- **System Admin**: Advanced tools for system administrators
  - User Management for viewing and managing user accounts
  
- **Site Admin**: High-level tools for site administrators
  - System Settings for application configuration
  - Admin User Management for controlling who has admin access

### 3. Firestore Security Rules

The security rules have been updated to accommodate admin roles:

```
function isAdmin() {
  // Check if the user has admin role in their profile
  let userDoc = get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
  let hasAdminRole = userDoc != null && (userDoc.isAdmin == true || userDoc.isSiteAdmin == true);
  
  // List of admin emails - add your email here
  let isAdminEmail = request.auth.token.email in ['admin@example.com'];
  
  return hasAdminRole || isAdminEmail;
}
```

## Co-Parent Management for Admins

As an admin, you can directly manage co-parent relationships without the normal permission constraints:

1. Navigate to the Admin Panel > User Tools
2. Use the Direct Co-Parent Management tool to:
   - Add co-parent relationships between any two users
   - Remove co-parent relationships
   - Fix orphaned or broken relationships

## Deploying Firebase Functions

To deploy the admin functions:

```bash
cd functions
npm install
npm run build
firebase deploy --only functions
```

## Important Security Considerations

1. **Be careful who you grant admin access to** - Admins have the ability to view and modify all user data.

2. **Never expose admin functions publicly** - The Firebase Cloud Functions should only be callable by authenticated users with admin privileges.

3. **Keep the admin tools behind authentication** - The Admin Panel should never be accessible to unauthenticated users.

4. **Audit admin actions** - Consider implementing logging for all admin actions for security and compliance purposes.

## Troubleshooting

If you encounter issues with admin functionality:

1. Check that your Firebase Cloud Functions are properly deployed
2. Verify that you have the `isAdmin: true` field in your user document
3. Check the Firebase console for any function errors
4. Ensure your Firestore security rules are updated to include the admin checks 