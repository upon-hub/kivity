# Kivity App

After-school activity scheduler for parents to manage children's activities.

## Setup Instructions

### Firebase Configuration

1. Create a Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. Add a web app to your Firebase project
3. Copy the Firebase configuration values to your `.env` files 
4. Enable Firestore, Authentication, and Storage services

### Setting up Google Sign-in

To enable Google Sign-in for your Kivity app, follow these steps:

1. Go to the [Firebase Console](https://console.firebase.google.com/) and select your project
2. Navigate to Authentication > Sign-in method
3. Enable the Google provider
4. Configure your OAuth consent screen in the Google Cloud Console:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Select your project
   - Navigate to APIs & Services > OAuth consent screen
   - Fill in the required information (app name, support email, etc.)
   - Add necessary scopes (at minimum: email, profile)
   - Add your domains to the authorized domains list
5. Set up authorized origins in Firebase Authentication settings:
   - For development, add `http://localhost:3000`
   - For production, add your production domain

### Environment Variables

Create `.env.development` and `.env.production` files with the following variables:

```
REACT_APP_FIREBASE_API_KEY=your-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
REACT_APP_FIREBASE_APP_ID=your-app-id
REACT_APP_FIREBASE_MEASUREMENT_ID=your-measurement-id
REACT_APP_FIREBASE_FUNCTIONS_URL=http://localhost:5001/your-project-id/us-central1
```

### Setting up SMTP for Email Functionality

To enable email functionality with Firebase Functions:

1. Install Firebase CLI:
   ```
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```
   firebase login
   ```

3. Configure SMTP settings:
   ```
   firebase functions:config:set smtp.host=your-smtp-host smtp.port=587 smtp.user=your-email smtp.pass=your-email-password app.url=your-app-url
   ```

   For Gmail, you'll need to:
   - Use an app password instead of your regular password
   - Enable 2-factor authentication on your Google account
   - Generate an app password at [https://myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)

4. Deploy functions:
   ```
   cd kivity-app
   firebase deploy --only functions
   ```

5. For local development, start the Firebase emulators:
   ```
   firebase emulators:start
   ```

## Development

```
npm install
npm start
```

## Building for Production

```
npm run build
firebase deploy
``` 