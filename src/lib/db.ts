import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from './supabase';

/** Supabase jadvallari qatorlari (supabase/schema.sql bilan mos) */
export interface ProfileRow {
  id: string;
  first_name: string;
  last_name: string;
  username: string | null;
  bio: string;
  avatar_url: string;
  country: string;
  region: string;
  last_seen: string;
}

export interface ChatRow {
  id: string;
  type: 'direct' | 'group' | 'channel' | 'saved';
  title: string;
  description: string;
  avatar_url: string;
  link: string | null;
  owner_id: string | null;
  direct_key: string | null;
  created_at: string;
}

export interface MemberRow {
  chat_id: string;
  user_id: string;
  role: 'owner' | 'member';
  muted: boolean;
  pinned: boolean;
  last_read_at: string;
  cleared_at: string | null;
}

export interface MessageRow {
  id: string;
  chat_id: string;
  sender_id: string | null;
  type: 'text' | 'image' | 'voice' | 'file';
  text: string | null;
  image_url: string | null;
  duration: number | null;
  files: { name: string; size: number }[] | null;
  reply_to_id: string | null;
  forward_from: string | null;
  edited: boolean;
  views: number;
  reactions: { emoji: string; userIds: string[] }[];
  created_at: string;
}

export interface StoryRow {
  id: string;
  user_id: string;
  image_url: string;
  caption: string;
  created_at: string;
  story_views?: { viewer_id: string }[];
}

export interface ContactRow {
  owner_id: string;
  contact_id: string;
  first_name: string;
  last_name: string;
  phone: string;
}

/** Jadval/funksiya topilmadi yoki ruxsat berilmagan — schema.sql (to'liq, oxirgi versiyasi) ishga tushirilmagan */
export const isMissingSchema = (e: PostgrestError | null | undefined) =>
  !!e && ['PGRST205', 'PGRST202', '42P01', '42883', '42501'].includes(e.code);

/** Data URL rasmni Storage'ga yuklaydi va ommaviy havolasini qaytaradi */
export async function uploadImage(dataUrl: string, uid: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${uid}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('media')
    .upload(path, blob, { contentType: blob.type || 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}

/** Rasm data URL bo'lsa yuklaydi, oddiy havola bo'lsa o'zini qaytaradi */
export const ensureUploaded = (url: string | undefined, uid: string) =>
  url && url.startsWith('data:') ? uploadImage(url, uid) : Promise.resolve(url ?? '');
