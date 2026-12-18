import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error('Supabase sozlanmagan: .env faylida VITE_SUPABASE_URL va VITE_SUPABASE_PUBLISHABLE_KEY ni kiriting.');
}

export const supabase = createClient(url ?? '', key ?? '', {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'suhbat-auth' },
});
