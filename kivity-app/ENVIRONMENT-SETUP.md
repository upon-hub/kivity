# Environment Setup Guide

## Required Environment Variables

Create a `.env` file in the root directory with the following variables:

```bash
# Firebase Configuration
REACT_APP_FIREBASE_API_KEY=your_firebase_api_key_here
REACT_APP_FIREBASE_AUTH_DOMAIN=kivity.app
REACT_APP_FIREBASE_PROJECT_ID=kivity-anz
REACT_APP_FIREBASE_STORAGE_BUCKET=kivity-anz.firebasestorage.app
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=757038939292
REACT_APP_FIREBASE_APP_ID=1:757038939292:web:bb8e5c9af72bb61ffd4159
REACT_APP_FIREBASE_MEASUREMENT_ID=G-JDMG2Z1HN9

# App Configuration
REACT_APP_NAME=Kivity
REACT_APP_VERSION=1.2.3
REACT_APP_ENVIRONMENT=production

# Feature Flags
REACT_APP_ENABLE_ANALYTICS=true
REACT_APP_ENABLE_PWA=true
REACT_APP_ENABLE_OFFLINE=true

# API Endpoints
REACT_APP_API_BASE_URL=https://kivity.app
REACT_APP_FUNCTIONS_BASE_URL=https://us-central1-kivity-anz.cloudfunctions.net
```

## How to Get Firebase API Key

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `kivity-anz`
3. Click on the gear icon (Project Settings)
4. Go to the "General" tab
5. Scroll down to "Your apps" section
6. Find your web app and copy the API key

## Security Notes

- Never commit the `.env` file to version control
- The `.env` file is already in `.gitignore`
- Use different API keys for development and production
- Rotate API keys regularly for security

## Testing Environment Variables

After creating the `.env` file, restart your development server:

```bash
npm start
```

The app should now use the proper Firebase configuration instead of placeholder values.
