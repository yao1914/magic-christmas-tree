/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

if (!url || !key) {
  // Shown in the browser console so a missing .env.local is easy to spot.
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.local.');
}

export const supabase = createClient(url ?? 'http://invalid.local', key ?? 'missing-key', {
  auth: {
    // PKCE returns ?code=... instead of #access_token=..., which keeps HashRouter routes intact.
    flowType: 'pkce',
    detectSessionInUrl: true,
    persistSession: true,
  },
});

export const PHOTO_BUCKET = 'tree-photos';
