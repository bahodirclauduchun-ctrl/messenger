import type { AuthError, User } from '@supabase/supabase-js';
import type { Profile } from '../types';
import { defaultAvatar } from '../data/users';
import { t } from '../locales';
import { supabase } from './supabase';

/**
 * Ro'yxatdan o'tishdagi ma'lumotlar signUp metadata'si orqali yuboriladi —
 * bazadagi trigger shulardan profiles va user_phones qatorlarini yaratadi.
 * Yuklangan rasm (data: URL) tokenni kattalashtirmasligi uchun metadata'ga yozilmaydi.
 */
function toMetadata(p: Profile) {
  return {
    first_name: p.firstName,
    last_name: p.lastName,
    username: p.username,
    bio: p.bio,
    country: p.country,
    region: p.region,
    dial_code: p.dialCode,
    phone: p.phone,
    avatar_url: p.avatar.startsWith('data:') ? '' : p.avatar,
  };
}

export function profileFromUser(user: User): Profile {
  const m = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const firstName = m.first_name || user.email?.split('@')[0] || '';
  return {
    firstName,
    lastName: m.last_name ?? '',
    username: m.username ?? '',
    bio: m.bio ?? '',
    country: m.country || 'UZ',
    region: m.region ?? '',
    dialCode: m.dial_code || '+998',
    phone: m.phone ?? '',
    avatar: m.avatar_url || defaultAvatar(firstName),
    email: user.email,
  };
}

function errorText(error: AuthError | null | undefined): string {
  if (!error) return t.auth.errors.unknown;
  if (error.name === 'AuthRetryableFetchError' || /fetch/i.test(error.message)) return t.auth.errors.network;
  switch (error.code) {
    case 'user_already_exists':
    case 'email_exists':
      return t.auth.errors.exists;
    case 'invalid_credentials':
      return t.auth.errors.invalid;
    case 'weak_password':
      return t.auth.errors.weak;
    case 'email_address_invalid':
    case 'validation_failed':
      return t.auth.emailError;
    case 'email_not_confirmed':
      return t.auth.errors.notConfirmed;
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return t.auth.errors.rate;
    case 'signup_disabled':
      return t.auth.errors.signupDisabled;
    default:
      return error.message || t.auth.errors.unknown;
  }
}

type Result = { user: User; error?: undefined } | { user?: undefined; error: string };

export async function signUp(email: string, password: string, profile: Profile): Promise<Result> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: toMetadata(profile) },
    });
    if (error) return { error: errorText(error) };
    // Sessiya qaytmasa — loyihada email tasdiqlash yoqilgan
    if (!data.session || !data.user) return { error: t.auth.errors.confirmEnabled };
    return { user: data.user };
  } catch {
    return { error: t.auth.errors.network };
  }
}

export async function signIn(email: string, password: string): Promise<Result> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return { error: errorText(error) };
    return { user: data.user };
  } catch {
    return { error: t.auth.errors.network };
  }
}

export async function signOut() {
  try {
    await supabase.auth.signOut();
  } catch {
    /* tarmoq xatosi bo'lsa ham mahalliy sessiya tozalanadi */
  }
}
