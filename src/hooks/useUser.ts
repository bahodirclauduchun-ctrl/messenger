import { useChatStore } from '../store/useChatStore';
import { ME_ID, getUser, profileToUser } from '../data/users';
import type { User } from '../types';

/** Foydalanuvchini qaytaradi; "Men" uchun ro'yxatdan o'tgan profil ma'lumotlari ishlatiladi */
export function useUser(id: string): User {
  const profile = useChatStore((s) => (id === ME_ID ? s.profile : null));
  return id === ME_ID ? profileToUser(profile) : getUser(id);
}

export function useMe(): User {
  return useUser(ME_ID);
}
