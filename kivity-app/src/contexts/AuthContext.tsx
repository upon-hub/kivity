import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../config/supabase';
import { User, Session } from '@supabase/supabase-js';
import { createUserProfile, updateLastLogin, getUserProfile, updateUserProfile as updateUserData } from '../services/userService';
import { checkAndGrantReferralPremium } from '../services/referralService';
import { UserProfile } from '../types/user';
import { Capacitor } from '@capacitor/core';
import { GoogleAuth } from '@southdevs/capacitor-google-auth';

import {
  checkRateLimit,
  recordFailedAttempt,
  recordSuccess,
  recordApiRequest,
  getClientIP,
  isValidEmail,
  validatePasswordStrength
} from '../services/securityService';

// Adapter to keep backwards compatibility with legacy user.uid properties used throughout the app
export interface ExtendedUser extends User {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  email?: string;
  emailVerified: boolean;
  isAnonymous: boolean;
  metadata: {
    creationTime: string;
    lastSignInTime?: string;
  };
}

const formatUser = (supabaseUser: User | null): ExtendedUser | null => {
  if (!supabaseUser) return null;
  return {
    ...supabaseUser,
    uid: supabaseUser.id,
    displayName: supabaseUser.user_metadata?.full_name || supabaseUser.user_metadata?.name || supabaseUser.user_metadata?.displayName || null,
    photoURL: supabaseUser.user_metadata?.avatar_url || supabaseUser.user_metadata?.photoURL || null,
    email: supabaseUser.email || null,
    emailVerified: !!supabaseUser.email_confirmed_at,
    isAnonymous: false,
    metadata: {
      creationTime: supabaseUser.created_at,
      lastSignInTime: supabaseUser.last_sign_in_at
    }
  } as ExtendedUser;
};

// Define the Auth context types
interface AuthContextType {
  user: ExtendedUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<any>;
  register: (email: string, password: string) => Promise<any>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<any>;
  signInWithApple: () => Promise<any>;
  updateUserDisplayName: (displayName: string) => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateUserProfile: (data: { firstName?: string, lastName?: string, photoURL?: string }) => Promise<void>;
  refreshUserData: () => Promise<void>;
  signup: (email: string, password: string, displayName: string) => Promise<any>;
  isAuthenticated: boolean;
  isOAuthUser: boolean;
}

// Create the Auth context
const AuthContext = createContext<AuthContextType>({
  user: null,
  userProfile: null,
  loading: true,
  isAdmin: false,
  login: async () => { throw new Error('Not implemented'); },
  register: async () => { throw new Error('Not implemented'); },
  logout: async () => { throw new Error('Not implemented'); },
  resetPassword: async () => { throw new Error('Not implemented'); },
  signInWithGoogle: async () => { throw new Error('Not implemented'); },
  signInWithApple: async () => { throw new Error('Not implemented'); },
  updateUserDisplayName: async () => { throw new Error('Not implemented'); },
  updatePassword: async () => { throw new Error('Not implemented'); },
  updateUserProfile: async () => { throw new Error('Not implemented'); },
  refreshUserData: async () => { throw new Error('Not implemented'); },
  signup: async () => { throw new Error('Not implemented'); },
  isAuthenticated: false,
  isOAuthUser: false,
});

// Export a hook to use the Auth context
export const useAuth = () => useContext(AuthContext);

// Read the cached Supabase session from localStorage synchronously so the first render
// already knows the auth state — eliminates the loading screen entirely.
function getInitialAuthState(): { user: ExtendedUser | null; authInitialized: boolean; loading: boolean } {
  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
    const projectRef = supabaseUrl ? new URL(supabaseUrl).hostname.split('.')[0] : '';
    if (!projectRef) return { user: null, authInitialized: true, loading: false };
    const raw = localStorage.getItem(`sb-${projectRef}-auth-token`);
    if (!raw) return { user: null, authInitialized: true, loading: false };
    const stored = JSON.parse(raw);
    if (!stored?.access_token || !stored?.user) return { user: null, authInitialized: true, loading: false };
    const expiresAt = stored.expires_at as number | undefined;
    if (expiresAt && expiresAt * 1000 < Date.now()) return { user: null, authInitialized: true, loading: false };
    return { user: formatUser(stored.user), authInitialized: true, loading: false };
  } catch {
    return { user: null, authInitialized: true, loading: false };
  }
}

// Auth Provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState(() => {
    const initial = getInitialAuthState();
    return {
      user: initial.user,
      userProfile: null as UserProfile | null,
      loading: initial.loading,
      isAdmin: false,
      authError: null as string | null,
      isMobile: false,
      authInitialized: initial.authInitialized,
    };
  });

  useEffect(() => {
    const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
    setAuthState(prev => ({ ...prev, isMobile: isMobileDevice }));
  }, []);

  const checkIfAdmin = useCallback((email: string | null | undefined, profile: UserProfile | null) => {
    if (profile && (profile.role === 'ADMIN' || profile.isAdmin === true || profile.isSiteAdmin === true)) {
      return true;
    }
    if (!email) return false;
    const adminEmails = ((import.meta.env.VITE_ADMIN_EMAILS as string) || '')
      .split(',').map(e => e.trim()).filter(Boolean);
    return adminEmails.length > 0 && adminEmails.includes(email);
  }, []);

  const loadUserProfile = useCallback(async (currentUser: ExtendedUser | null) => {
    if (!currentUser) {
      setAuthState(prev => ({ ...prev, userProfile: null }));
      return;
    }

    try {
      const userData = await getUserProfile(currentUser.uid);

      if (userData) {
        setAuthState(prev => ({
          ...prev,
          userProfile: userData,
          isAdmin: checkIfAdmin(currentUser.email, userData)
        }));
      } else {
        setAuthState(prev => ({ ...prev, userProfile: null }));
      }
    } catch (error) {
      setAuthState(prev => ({ ...prev, userProfile: null }));
    }
  }, [checkIfAdmin]);

  // Effect A: Auth subscription — SYNCHRONOUS callback only, no awaits.
  // Supabase v2 holds an internal session lock during the onAuthStateChange callback.
  // Any await inside that callback (including getUserProfile) will deadlock all other
  // Supabase table queries until the callback resolves. Keep this handler sync only.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const currentUser = formatUser(session?.user || null);

      setAuthState(prev => ({
        ...prev,
        user: currentUser,
        authError: null,
        authInitialized: true,
        loading: false,
      }));

      // Fire-and-forget via setTimeout — breaks out of the sync callback context
      // so Supabase's session lock is released before this runs.
      if (event === 'SIGNED_IN' && currentUser) {
        setTimeout(() => {
          updateLastLogin(currentUser.uid).catch(e =>
            console.error('Error updating last login:', e)
          );
        }, 0);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Effect B: Profile loader — runs freely after auth state is set, no session lock held.
  // Keyed on user.uid so it re-runs on login/logout/user switch only.
  useEffect(() => {
    const currentUser = authState.user;

    if (!currentUser?.uid) {
      setAuthState(prev => ({ ...prev, userProfile: null, isAdmin: false }));
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const existingProfile = await getUserProfile(currentUser.uid);
        if (cancelled) return;

        if (!existingProfile) {
          await createUserProfile(currentUser.uid, {
            email: currentUser.email || '',
            displayName: currentUser.displayName || '',
            photoURL: currentUser.photoURL || '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isPremium: false,
            firstName: '',
            lastName: ''
          });
          if (cancelled) return;
          await loadUserProfile(currentUser);

          // Record referral for OAuth signups (e.g. Google) — the ?ref= code is stored
          // in sessionStorage before the OAuth redirect and survives the round-trip.
          const inviteRef = sessionStorage.getItem('kivity_invite_ref');
          if (inviteRef) {
            sessionStorage.removeItem('kivity_invite_ref');
            void supabase.from('User').update({ referredByCode: inviteRef }).eq('id', currentUser.uid).then(null, () => {});
          }
        } else {
          if (cancelled) return;
          setAuthState(prev => ({
            ...prev,
            userProfile: existingProfile,
            isAdmin: checkIfAdmin(currentUser.email, existingProfile)
          }));

          // Non-critical: check if user has earned referral premium (2 friends signed up via their code).
          // Excluded for family_plus (lifetime) users — they have no benefit to gain.
          // Fire-and-forget — refreshes profile if premium was just granted.
          if (!existingProfile.isPremium && existingProfile.tier !== 'family_plus') {
            checkAndGrantReferralPremium(currentUser.uid).then(async (granted) => {
              if (granted && !cancelled) {
                const updatedProfile = await getUserProfile(currentUser.uid);
                if (!cancelled && updatedProfile) {
                  setAuthState(prev => ({
                    ...prev,
                    userProfile: updatedProfile,
                    isAdmin: checkIfAdmin(currentUser.email, updatedProfile)
                  }));
                }
              }
            }).catch(() => {});
          }
        }
      } catch (e) {
        console.error('Error loading user profile:', e);
        if (!cancelled) {
          setAuthState(prev => ({ ...prev, userProfile: null }));
        }
      }
    })();

    return () => { cancelled = true; };
  }, [authState.user?.uid, loadUserProfile, checkIfAdmin]);

  const login = async (email: string, password: string): Promise<any> => {
    if (!isValidEmail(email)) throw new Error('Invalid email format');

    const emailRateLimit = checkRateLimit(email, 'email', 'login');
    if (!emailRateLimit.allowed) throw new Error(emailRateLimit.reason || 'Too many login attempts.');

    const clientIP = getClientIP();
    const ipRateLimit = checkRateLimit(clientIP, 'ip', 'login');
    if (!ipRateLimit.allowed) throw new Error(ipRateLimit.reason || 'Too many login attempts.');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      recordSuccess(email, 'email', 'login');
      recordSuccess(clientIP, 'ip', 'login');

      return { user: formatUser(data.user) };
    } catch (error: any) {
      console.error('Login error:', error.message);
      recordFailedAttempt(email, 'email', 'login');
      recordFailedAttempt(clientIP, 'ip', 'login');
      throw error;
    }
  };

  const register = async (email: string, password: string): Promise<any> => {
    if (!isValidEmail(email)) throw new Error('Invalid email format');

    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.valid) throw new Error(`Weak password: ${passwordValidation.feedback.join(', ')}`);

    const emailRateLimit = checkRateLimit(email, 'email', 'register');
    if (!emailRateLimit.allowed) throw new Error(emailRateLimit.reason || 'Too many registrations.');

    const clientIP = getClientIP();
    const ipRateLimit = checkRateLimit(clientIP, 'ip', 'register');
    if (!ipRateLimit.allowed) throw new Error(ipRateLimit.reason || 'Too many registrations.');

    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;

      recordSuccess(email, 'email', 'register');
      recordSuccess(clientIP, 'ip', 'register');

      return { user: formatUser(data.user) };
    } catch (error: any) {
      console.error('Registration error:', error.message);
      recordFailedAttempt(email, 'email', 'register');
      recordFailedAttempt(clientIP, 'ip', 'register');
      throw error;
    }
  };

  const signup = async (email: string, password: string, displayName: string): Promise<any> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: displayName,
            displayName: displayName
          }
        }
      });
      if (error) throw error;

      return { user: formatUser(data.user) };
    } catch (error: any) {
      console.error('Signup error:', error.message);
      throw error;
    }
  };

  // Return callback URL for the current origin — must NOT strip www.
  // With PKCE, the code verifier is stored in localStorage keyed to the current origin.
  // If sign-in starts on www.kivity.app, the callback MUST return to www.kivity.app
  // or the verifier lookup fails. Both origins must be whitelisted in Supabase dashboard:
  //   https://kivity.app/auth/callback
  //   https://www.kivity.app/auth/callback
  //   http://localhost:3000/auth/callback
  //   app.kivity.mobile://auth-callback  (Android/iOS native deep link)
  const getCallbackUrl = (): string => {
    if (Capacitor.isNativePlatform()) {
      return 'app.kivity.mobile://auth-callback';
    }
    return window.location.origin + '/auth/callback';
  };

  const signInWithGoogle = async (): Promise<any> => {
    const clientIP = getClientIP();
    const ipRateLimit = checkRateLimit(clientIP, 'ip', 'login');
    if (!ipRateLimit.allowed) throw new Error(ipRateLimit.reason || 'Too many sign-in attempts.');

    try {
      if (Capacitor.isNativePlatform()) {
        // On native (Android/iOS), use the native Google Sign-In SDK via
        // @capacitor-community/google-auth. This shows the system account picker
        // directly — no browser, no redirect, no PKCE deep link needed.
        // Returns an idToken which is exchanged for a Supabase session.
        const googleUser = await GoogleAuth.signIn({ scopes: ['profile', 'email'] });
        const idToken = googleUser.authentication.idToken;
        if (!idToken) throw new Error('No ID token returned from Google Sign-In');

        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: idToken,
        });

        if (error) throw error;
        recordSuccess(clientIP, 'ip', 'login');
        return { user: formatUser(data.user) };
      } else {
        // Web: standard redirect flow. Browser navigates away to Google OAuth.
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: getCallbackUrl(),
            // No prompt: 'select_account' — forcing the picker every attempt causes
            // infinite loops when auth fails. Let Google handle session reuse naturally.
          }
        });

        if (error) throw error;
        recordSuccess(clientIP, 'ip', 'login');

        // Note: This redirects the browser. Profile creation is handled in Effect B.
        return { user: null };
      }
    } catch (error: any) {
      console.error('Google sign-in error:', error.message);
      recordFailedAttempt(clientIP, 'ip', 'login');
      throw error;
    }
  };

  const signInWithApple = async (): Promise<any> => {
    const clientIP = getClientIP();
    const ipRateLimit = checkRateLimit(clientIP, 'ip', 'login');
    if (!ipRateLimit.allowed) throw new Error(ipRateLimit.reason || 'Too many sign-in attempts.');

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo: getCallbackUrl(),
        }
      });

      if (error) throw error;
      recordSuccess(clientIP, 'ip', 'login');

      // Note: This redirects the browser. Profile creation is handled in Effect B.
      return { user: null };
    } catch (error: any) {
      console.error('Apple sign-in error:', error.message);
      recordFailedAttempt(clientIP, 'ip', 'login');
      throw error;
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;
      setAuthState(prev => ({ ...prev, user: null, userProfile: null, isAdmin: false }));
      window.location.href = '/login';
    } catch (error: any) {
      console.error('Logout error:', error.message);
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    if (!isValidEmail(email)) throw new Error('Invalid email format');

    const emailRateLimit = checkRateLimit(email, 'email', 'password-reset');
    if (!emailRateLimit.allowed) throw new Error('If an account exists, a reset link has been sent.');

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/reset-password',
      });
      if (error) {
        if (error.status === 404 || error.status === 422) {
          // mask user not found
          return;
        }
        throw error;
      }
      recordApiRequest(email, 'email');
    } catch (error: any) {
      console.error('Reset password error:', error.message);
      throw error;
    }
  };

  const updateUserDisplayName = async (displayName: string) => {
    try {
      if (authState.user) {
        const { error, data } = await supabase.auth.updateUser({
          data: { displayName: displayName, full_name: displayName }
        });
        if (error) throw error;

        setAuthState(prev => ({
          ...prev,
          user: formatUser(data.user)
        }));
      }
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  };

  const updatePassword = async (currentPassword: string, newPassword: string) => {
    try {
      if (authState.user) {
        // Supabase allows password update directly if logged in securely
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
      } else {
        throw new Error('User not logged in');
      }
    } catch (error: any) {
      console.error('Update password error:', error.message);
      throw error;
    }
  };

  const updateUserProfile = async (data: { firstName?: string, lastName?: string, photoURL?: string }) => {
    try {
      if (authState.user) {
        if (!authState.userProfile) {
          await createUserProfile(authState.user.uid, {
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            email: authState.user.email || '',
            photoURL: data.photoURL !== undefined ? data.photoURL : (authState.user.photoURL || ''),
            createdAt: new Date().toISOString(),
          });
        } else {
          await updateUserData(authState.user.uid, data);
        }

        if (data.photoURL !== undefined || data.firstName || data.lastName) {
          const firstName = data.firstName || (authState.userProfile?.firstName || '');
          const lastName = data.lastName || (authState.userProfile?.lastName || '');
          const displayName = `${firstName} ${lastName}`.trim();

          const { error, data: updatedUser } = await supabase.auth.updateUser({
            data: {
              ...(data.photoURL !== undefined && { photoURL: data.photoURL, avatar_url: data.photoURL }),
              ...(displayName && { displayName: displayName, full_name: displayName })
            }
          });
          if (error) throw error;

          setAuthState(prev => ({
            ...prev,
            user: formatUser(updatedUser.user)
          }));
        }

        setAuthState(prev => ({
          ...prev,
          userProfile: prev.userProfile ? { ...prev.userProfile, ...data } : null
        }));
      }
    } catch (error) {
      console.error('Update user profile error:', error);
      throw error;
    }
  };

  const refreshUserData = async (): Promise<void> => {
    if (authState.user) {
      try {
        const profile = await getUserProfile(authState.user.uid);
        setAuthState(prev => ({
          ...prev,
          userProfile: profile,
          isAdmin: checkIfAdmin(authState.user?.email || null, profile)
        }));
      } catch (error) {
        console.error('Error refreshing user profile:', error);
        throw error;
      }
    }
  };

  const value = useMemo(() => ({
    user: authState.user,
    userProfile: authState.userProfile,
    loading: authState.loading,
    isAdmin: authState.isAdmin,
    login,
    register,
    logout,
    resetPassword,
    signInWithGoogle,
    signInWithApple,
    updateUserDisplayName,
    updatePassword,
    updateUserProfile,
    refreshUserData,
    signup,
    isAuthenticated: !!authState.user,
    isOAuthUser: authState.user?.app_metadata?.provider !== 'email' && !!authState.user,
  }), [
    authState.user,
    authState.userProfile,
    authState.loading,
    authState.isAdmin,
    login,
    register,
    logout,
    resetPassword,
    signInWithGoogle,
    signInWithApple,
    updateUserDisplayName,
    updatePassword,
    updateUserProfile,
    refreshUserData,
    signup
  ]);

  if (authState.loading && !authState.authInitialized) {
    return (
      <AuthContext.Provider value={value}>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          width: '100vw',
          flexDirection: 'column',
          background: 'transparent',
          padding: '20px',
          position: 'relative',
          zIndex: 1,
        }}>
          {!authState.authError ? (
            <div style={{ color: '#06b6d4' }}>Initializing secure connection...</div>
          ) : (
            <div>Connection Error: {authState.authError}</div>
          )}
        </div>
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {authState.authInitialized || !authState.loading ? children : null}
    </AuthContext.Provider>
  );
};
