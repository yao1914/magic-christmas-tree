import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

const AFTER_LOGIN_KEY = 'xmas-after-login';

interface AuthState {
  user: User | null;
  loading: boolean;
  signIn: (returnTo?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // After the Google redirect, go back to the page the user was on.
  useEffect(() => {
    if (!session) return;
    const returnTo = sessionStorage.getItem(AFTER_LOGIN_KEY);
    if (returnTo) {
      sessionStorage.removeItem(AFTER_LOGIN_KEY);
      window.location.hash = returnTo;
    }
    // Remove the leftover ?code=... from the address bar.
    if (window.location.search.includes('code=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }, [session]);

  const signIn = async (returnTo?: string) => {
    sessionStorage.setItem(AFTER_LOGIN_KEY, returnTo ?? window.location.hash.replace(/^#/, '') ?? '/');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    if (error) alert('Sign-in failed: ' + error.message);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
