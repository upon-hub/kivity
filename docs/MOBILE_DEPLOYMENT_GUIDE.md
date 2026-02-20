# Mobile App Deployment Guide (V2 Self-Hosted)

This guide covers how to build and deploy the Kivity mobile apps for Android and iOS using the new self-hosted Node.js + PostgreSQL backend.

## 1. Important: API Configuration

Unlike the web app which can rely on `localhost`, mobile apps running on a physical device **cannot** access `localhost` directly. You must host your backend on a public server or use a tunnel (like Ngrok) for development.

### Development (Emulator/Device)
To test on a real device or emulator, update your `kivity-app/.env` or `.env.local`:

```
# For Android Emulator (Standard Loopback)
REACT_APP_API_URL=http://10.0.2.2:3001/api

# For Physical Device (on same WiFi)
REACT_APP_API_URL=http://<YOUR_PC_IP_ADDRESS>:3001/api 
# Example: http://192.168.1.105:3001/api
```

### Production (App Stores)
Before building the final release, ensure you have a production `.env.production` file:

```
# kivity-app/.env.production
REACT_APP_API_URL=https://your-production-domain.com/api
# e.g., https://api.kivity-app.com/api
```

**Step 0:** Always run `npm run build` after changing `.env` files to bake the new URL into the app.

---

## 2. Syncing Changes
Whenever you update the web code (`src/*`), you must sync it to the native projects:

```bash
cd kivity-app
npm run build
npx cap sync
```

---

## 3. Android Build (Google Play)

### Prerequisites
- **Android Studio** installed.
- **Java JDK 11+** installed.

### Building
1. Open the android project:
   ```bash
   npx cap open android
   ```
2. In Android Studio, wait for Gradle sync to finish.
3. **Menu**: Build > Generate Signed Bundle / APK.
4. Select **Android App Bundle** (for Play Store) or **APK** (for direct install).
5. Create a new Key Store path (keep this safe!) or use an existing one.
6. Build 'Release' variant.
7. Locate the file in `android/app/build/outputs/`.

### Tablet Support
The application is already configured to support Tablets.
- **Responsive Layout**: The React app uses Material-UI responsive breakpoints.
- **Manifest**: `AndroidManifest.xml` already includes `supports-screens` (resizeable).
- **Orientation**: Default allows both Portrait and Landscape.

---

## 4. iOS Build (App Store)

### Prerequisites (Mac Only)
- **macOS** computer.
- **Xcode** installed.
- **CocoaPods** installed (`sudo gem install cocoapods`).

### Building
1. Open the iOS project:
   ```bash
   npx cap open ios
   ```
2. In Xcode, set your **Development Team** in Signing & Capabilities.
3. Select "Any iOS Device (arm64)" as build target.
4. **Menu**: Product > Archive.
5. Once archived, the Organizer window will open.
6. Click **Distribute App** > **App Store Connect**.

---

## 5. Troubleshooting

**"Network Error" on Device:**
- Ensure backend is running.
- Ensure `REACT_APP_API_URL` is correct and accessible from the phone's network.
- Use `http://<IP>:3001` instead of `localhost`.
- Check Firewall settings on your PC.

**"Cleartext Traffic not permitted":**
- Android blocks HTTP by default (Release builds).
- Use HTTPS for production.
- For local dev, ensure `android:usesCleartextTraffic="true"` is in `AndroidManifest.xml`'s `<application>` tag (Debug only).
