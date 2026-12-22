import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** Build paytida VITE_SUPABASE_* berilmagan bo'lsa (masalan, Vercel'da) — ilova yiqilmasdan sozlash ekranini ko'rsatadi */
export const supabaseConfigured = Boolean(url && key);

if (!supabaseConfigured) {
  console.error('Supabase sozlanmagan: VITE_SUPABASE_URL va VITE_SUPABASE_PUBLISHABLE_KEY muhit o‘zgaruvchilarini kiriting.');
}

export const supabase = createClient(url || 'https://not-configured.supabase.co', key || 'not-configured', {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'suhbat-auth' },
});
