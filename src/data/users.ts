import type { Profile, User } from '../types';

/**
 * Komponentlar "men"ni doim ME_ID orqali taniydi. Bazadagi haqiqiy UUID
 * store'da shu qiymatga almashtiriladi (toLocalId / toRemoteId).
 */
export const ME_ID = 'me';

let myUid: string | null = null;
export const setMyUid = (id: string | null) => {
  myUid = id;
};
export const getMyUid = () => myUid;
export const toLocalId = (id: string | null | undefined): string => (!id ? 'unknown' : id === myUid ? ME_ID : id);
export const toRemoteId = (id: string): string => (id === ME_ID && myUid ? myUid : id);

const dicebear = (seed: string, bg: string) =>
  `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(seed)}&backgroundColor=${bg}`;

export const defaultAvatar = (seed: string) => dicebear(seed || 'Suhbat', 'c0aede');

const COLORS = ['#E57FA1', '#E5A15A', '#7C8CE6', '#4FB3D9', '#3DBE8B', '#9C7CE6', '#E58BD0', '#7C6FE6'];
/** Id'dan barqaror rang (rasm yuklanmasa bosh harf foni) */
export const colorFor = (id: string) => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

const unknownUser: User = {
  id: 'unknown',
  name: "Noma'lum",
  firstName: "Noma'lum",
  avatar: '',
  online: false,
  color: '#6B6880',
};

/** Bazadan yuklangan foydalanuvchilar (store yangilab turadi) */
let usersById: Record<string, User> = {};
export const registerUsers = (map: Record<string, User>) => {
  usersById = map;
};

export const getUser = (id: string): User => usersById[id] ?? unknownUser;

export const findUserByFirstName = (name: string): User | undefined => {
  const lower = name.toLowerCase();
  return Object.values(usersById).find((u) => u.firstName.toLowerCase() === lower);
};

/** Mening profilimni User ko'rinishiga keltiradi */
export const profileToUser = (p: Profile | null): User => {
  if (!p) return { ...unknownUser, id: ME_ID };
  const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
  return {
    id: ME_ID,
    name,
    firstName: p.firstName,
    avatar: p.avatar,
    online: true,
    color: '#7C6FE6',
    username: p.username,
    bio: p.bio,
  };
};
