import type { User } from '../types';
import { useChatStore } from '../store/useChatStore';

/** Kontaktlar va suhbatdoshlar (Supabase'dan) — men'siz */
export function useAllUsers(): User[] {
  return useChatStore((s) => s.contacts);
}
