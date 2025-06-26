# Guide to Fix Firebase Permission Issues

## Problem: "Missing or insufficient permissions" Error

This error occurs when your Firebase security rules are too restrictive or there's an issue with the authentication token.

## Solution Steps

### 1. Update Firestore Security Rules

1. Open the [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `kivity-anz`
3. In the left sidebar, click **Firestore Database**
4. Select the **Rules** tab
5. Replace the current rules with these more permissive ones:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow authenticated users to read and write to all collections
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

6. Click **Publish**

### 2. Refresh Authentication Token

In your application, log out and log back in to get a fresh authentication token.

### 3. If Issues Persist, Use the Database Debug Page

1. Navigate to the `/debug-database` route in your application
2. Use the **Firebase Permission Fixer** tool to:
   - Check Authentication (refresh token)
   - Test Direct Write to verify database access
   - Check Existing Documents to verify read access

### 4. For Developers: Browser Console Testing

Run this code in your browser console after logging in:

```javascript
// Refresh authentication token
const refreshToken = async () => {
  const user = firebase.auth().currentUser;
  if (user) {
    try {
      const token = await user.getIdToken(true);
      console.log('Token refreshed successfully');
      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  } else {
    console.error('No user logged in');
    return false;
  }
};

// Test it
refreshToken();
```

## Technical Background

The "Missing or insufficient permissions" error typically occurs because:

1. **Firebase Security Rules** - The rules are too restrictive for your application's needs
2. **Authentication Token Issues** - Your auth token may be expired or invalid
3. **Database Path Structure** - Your code might be trying to access data in a path that doesn't match your security rules

The solution provided here takes a broad approach by:
- Making security rules more permissive (any authenticated user can access any document)
- Refreshing authentication tokens
- Providing direct testing tools

After resolving the immediate issue, you should consider implementing more specific security rules for better data protection. 