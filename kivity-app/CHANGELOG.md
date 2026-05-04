# Kivity Changelog

---

## [1.11.0] — 2026-04-14

### Android App Experience Rework

Three bugs fixed and the Android app experience reworked to feel like a native app rather than a wrapped website.

#### Bug Fixes

**Header overflow on Android — right side cut off**
- `src/components/Layout/AppLayout.tsx`: Logo now uses `small` variant on mobile screens (`isSmallScreen` via `useMediaQuery`). `variant="large"` (44px + 2.1rem text) was causing overflow on 320–360px Android screens.
- `AppLayout.tsx`: Toolbar padding reduced on xs (`px: { xs: 1, sm: 2 }`) — saves 16px.
- `AppLayout.tsx`: `LanguageToggle` hidden from header on xs (`display: { xs: 'none', sm: 'flex' }`) — saves ~44px. Language switching moved into the user avatar menu (visible only on xs).
- `AppLayout.tsx`: Right controls `ml` reduced from fixed `2` to responsive `{ xs: 0.5, sm: 2 }` — saves 12px. Result: 224px total fixed content on 320px screens, up from 348px (overflow by 28px).

**Google OAuth loading forever on Android**
- Root cause: `@capacitor/browser` was not installed. `supabase.auth.signInWithOAuth()` attempted to redirect the Capacitor WebView to Google's OAuth consent screen, which failed silently. No session was ever established.
- Installed `@capacitor/browser@7.0.5`.
- `src/contexts/AuthContext.tsx`: `signInWithGoogle()` now detects `Capacitor.isNativePlatform()`. On native, uses `skipBrowserRedirect: true` to retrieve the OAuth URL without redirecting, then opens it via `Browser.open()` (Chrome Custom Tab on Android). Web path unchanged.
- `AuthContext.tsx`: Added Effect C — `App.addListener('appUrlOpen', ...)` listener. When the deep link `app.kivity.mobile://auth-callback?code=...` fires after Google consent, calls `supabase.auth.exchangeCodeForSession(url)` to complete PKCE exchange, then closes the browser tab. `onAuthStateChange` fires normally, session is established, user reaches dashboard.
- `AuthContext.tsx`: `getCallbackUrl()` returns `app.kivity.mobile://auth-callback` on native, `window.location.origin + '/auth/callback'` on web. Preserves www-origin PKCE verifier matching on web.
- `android/app/src/main/AndroidManifest.xml`: Added intent filter for `android:scheme="app.kivity.mobile"` so Android intercepts the OAuth deep link and reopens the app.
- `src/pages/Login.tsx`: Fixed `googleLoading` spinner not clearing on native. Added `finally { setGoogleLoading(false) }` to `handleGoogleSignIn`. On web, the page navigates away during the `await` so `finally` never executes — no regression.

**App opens to marketing landing page instead of native login**
- `src/routes/AppRoutes.tsx`: `/` route now renders `<Navigate to="/login" replace />` when `Capacitor.isNativePlatform()`. Web users continue to see the `Landing` marketing page.
- `src/pages/Login.tsx`: Back-to-landing `ArrowBack` button hidden on native — it was navigating to `/` which would redirect straight back to `/login`.

#### Manual Step Required (post-deploy)

Add the following to **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**:

```
app.kivity.mobile://auth-callback
```

Without this entry, Supabase rejects the OAuth redirect URL and Google Sign In fails on Android even with the code changes in place.

#### Files Changed

| File | Change |
|------|--------|
| `kivity-app/package.json` | Added `@capacitor/browser@^7.0.5` |
| `src/contexts/AuthContext.tsx` | Native OAuth via Browser.open + appUrlOpen deep link handler |
| `src/components/Layout/AppLayout.tsx` | Responsive logo, reduced Toolbar padding, LanguageToggle moved to user menu on xs |
| `src/routes/AppRoutes.tsx` | `/` route skips Landing on native, redirects to `/login` |
| `src/pages/Login.tsx` | Hide back button on native, fix googleLoading finally block |
| `android/app/src/main/AndroidManifest.xml` | Intent filter for `app.kivity.mobile://` deep link scheme |

---

## [1.10.9] — Prior

See git history for earlier changes.
