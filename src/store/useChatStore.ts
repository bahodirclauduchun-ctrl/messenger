import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { RealtimeChannel, User as AuthUser } from '@supabase/supabase-js';
import type { Chat, ComposerAction, Message, MessageDraft, Profile, Settings, Story, Toast, User } from '../types';
import { ME_ID, colorFor, defaultAvatar, getMyUid, getUser, registerUsers, setMyUid, toLocalId, toRemoteId } from '../data/users';
import { getCountry } from '../data/countries';
import { supabase } from '../lib/supabase';
import { profileFromUser } from '../lib/auth';
import {
  ensureUploaded,
  isMissingSchema,
  type ChatRow,
  type ContactRow,
  type MemberRow,
  type MessageRow,
  type ProfileRow,
  type StoryRow,
} from '../lib/db';
import { STORY_TTL } from '../lib/stories';
import { t } from '../locales';
import { uid } from '../lib/uid';
import { playNotificationSound } from '../lib/sound';

interface LightboxState {
  src: string;
  alt: string;
}

export const defaultSettings: Settings = {
  notifications: true,
  sound: true,
  messagePreview: true,
  lastSeen: 'all',
  phoneVisibility: 'contacts',
  profilePhotoVisibility: 'all',
  fontSize: 14,
  enterToSend: true,
};

export type SyncStatus = 'idle' | 'loading' | 'ready' | 'no-schema' | 'error';

interface ChatState {
  profile: Profile | null;
  settings: Settings;
  status: SyncStatus;
  chats: Chat[];
  messages: Record<string, Message[]>;
  stories: Story[];
  /** Kontaktlar va suhbatdoshlar (men'siz) */
  contacts: User[];
  /** Onlayn holat yoki profil o'zgarganda oshadi — komponentlar qayta chiziladi */
  usersVersion: number;
  activeChatId: string | null;

  // —— saqlanmaydigan UI holati ——
  /** chatId → yozayotgan foydalanuvchi id */
  typing: Record<string, string>;
  lightbox: LightboxState | null;
  toasts: Toast[];
  composer: ComposerAction | null;
  /** Hikoyasi ochilgan foydalanuvchi */
  storyViewerUserId: string | null;

  // —— hisob ——
  /** Kirgandan keyin: ma'lumotlarni yuklash va real vaqt obunasi */
  start: (user: AuthUser, opts?: { avatar?: string }) => Promise<void>;
  /** Xato bo'lsa — matni, bo'lmasa null */
  updateProfile: (patch: Partial<Profile>) => Promise<string | null>;
  updateSettings: (patch: Partial<Settings>) => void;
  /** Mahalliy holatni tozalash (Supabase sessiyasi alohida yopiladi) */
  logout: () => void;
  deleteAccount: () => Promise<string | null>;
  clearAllHistory: () => void;

  // —— chatlar ——
  selectChat: (chatId: string | null) => void;
  toggleMute: (chatId: string) => void;
  togglePin: (chatId: string) => void;
  leaveChat: (chatId: string) => void;
  clearChat: (chatId: string) => void;
  addMembers: (chatId: string, userIds: string[]) => Promise<void>;
  openDirectChat: (userId: string) => Promise<string | null>;
  openSavedChat: () => Promise<string | null>;
  /** Xato bo'lsa — matni, bo'lmasa null */
  createGroup: (name: string, memberIds: string[], avatar?: string) => Promise<string | null>;
  createChannel: (data: {
    name: string;
    description: string;
    link: string;
    avatar?: string;
    memberIds: string[];
  }) => Promise<string | null>;
  joinChannel: (chatId: string) => Promise<void>;
  addContact: (data: {
    firstName: string;
    lastName: string;
    country: string;
    phone: string;
  }) => Promise<{ id: string } | { error: string }>;

  // —— xabarlar ——
  sendMessage: (chatId: string, draft: MessageDraft) => void;
  sendDirectMessage: (userId: string, text: string) => void;
  editMessage: (chatId: string, messageId: string, text: string) => void;
  deleteMessage: (chatId: string, messageId: string) => void;
  saveToSaved: (chatId: string, messageId: string) => void;
  toggleReaction: (chatId: string, messageId: string, emoji: string) => void;
  setComposer: (action: ComposerAction | null) => void;
  notifyTyping: (chatId: string) => void;

  // —— hikoyalar ——
  addStory: (imageUrl: string, caption?: string) => void;
  deleteStory: (storyId: string) => void;
  markStoryViewed: (storyId: string) => void;
  openStories: (userId: string) => void;
  closeStories: () => void;

  // —— boshqa ——
  openLightbox: (src: string, alt: string) => void;
  closeLightbox: () => void;
  pushToast: (toast: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
}

/** localStorage to'lib qolsa yoki bloklangan bo'lsa ilova yiqilmasligi uchun */
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch (err) {
      console.warn("Holatni saqlab bo'lmadi:", err);
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* e'tiborsiz */
    }
  },
};

export const previewText = (m: Message): string => {
  switch (m.type) {
    case 'voice':
      return t.preview.voice;
    case 'image':
      return m.text || t.preview.photo;
    case 'file':
      return t.preview.files(m.files?.length ?? 0);
    default:
      return m.text ?? '';
  }
};

// ————————————————————————————————————————————————————————————————
// Bazadan kelgan xom ma'lumotlar (store'dan tashqarida, React'ga kerak emas)
// ————————————————————————————————————————————————————————————————
const db = {
  chatRows: new Map<string, ChatRow>(),
  /** chatId → barcha a'zolar */
  members: new Map<string, MemberRow[]>(),
  profiles: new Map<string, ProfileRow>(),
  contacts: new Map<string, ContactRow>(),
  online: new Set<string>(),
  /** Hali serverga yetmagan (optimistik) xabarlar */
  pending: new Set<string>(),
  realtime: null as RealtimeChannel | null,
  presence: null as RealtimeChannel | null,
  refreshTimer: 0,
  readTimers: new Map<string, number>(),
  typingTimers: new Map<string, number>(),
  lastTypingSent: 0,
};

const ts = (iso: string | null | undefined) => (iso ? Date.parse(iso) : 0);
const me = () => getMyUid() ?? '';
const myMember = (chatId: string) => db.members.get(chatId)?.find((m) => m.user_id === me());

const reset = () => {
  db.chatRows.clear();
  db.members.clear();
  db.profiles.clear();
  db.contacts.clear();
  db.online.clear();
  db.pending.clear();
  window.clearTimeout(db.refreshTimer);
  db.readTimers.forEach((id) => window.clearTimeout(id));
  db.readTimers.clear();
  db.typingTimers.forEach((id) => window.clearTimeout(id));
  db.typingTimers.clear();
  if (db.realtime) void supabase.removeChannel(db.realtime);
  if (db.presence) void supabase.removeChannel(db.presence);
  db.realtime = null;
  db.presence = null;
};

const buildUser = (p: ProfileRow): User => {
  const name = [p.first_name, p.last_name].filter(Boolean).join(' ') || (p.username ? `@${p.username}` : t.common.user);
  const contact = db.contacts.get(p.id);
  return {
    id: p.id,
    name,
    firstName: p.first_name || name,
    avatar: p.avatar_url || defaultAvatar(p.id),
    online: db.online.has(p.id),
    color: colorFor(p.id),
    username: p.username || undefined,
    bio: p.bio || undefined,
    phone: contact?.phone || undefined,
  };
};

/** Boshqa a'zolar oxirgi marta qachon o'qigan (mening xabarim "o'qildi" belgisi uchun) */
const othersReadAt = (chatId: string) =>
  Math.max(0, ...(db.members.get(chatId) ?? []).filter((m) => m.user_id !== me()).map((m) => ts(m.last_read_at)));

const withStatus = (m: Message, chatType: Chat['type'] | undefined, readAt: number): Message =>
  m.senderId !== ME_ID ? m : { ...m, status: chatType === 'saved' || chatType === 'channel' || m.createdAt <= readAt ? 'read' : 'sent' };

const toMessage = (r: MessageRow): Message => {
  const chatType = db.chatRows.get(r.chat_id)?.type;
  return withStatus(
    {
      id: r.id,
      chatId: r.chat_id,
      senderId: toLocalId(r.forward_from ?? r.sender_id),
      type: r.type,
      text: r.text ?? undefined,
      imageUrl: r.image_url ?? undefined,
      duration: r.duration ?? undefined,
      files: r.files ?? undefined,
      createdAt: ts(r.created_at),
      reactions: (r.reactions ?? []).map((x) => ({ emoji: x.emoji, userIds: x.userIds.map(toLocalId) })),
      replyToId: r.reply_to_id ?? undefined,
      edited: r.edited || undefined,
      views: chatType === 'channel' ? r.views : undefined,
    },
    chatType,
    othersReadAt(r.chat_id),
  );
};

const buildChat = (row: ChatRow, messages: Message[] | undefined): Chat => {
  const mine = myMember(row.id);
  const lastRead = ts(mine?.last_read_at);
  const unread = row.type === 'saved' ? 0 : (messages ?? []).filter((m) => m.senderId !== ME_ID && m.createdAt > lastRead).length;
  const base = {
    id: row.id,
    type: row.type,
    unread,
    muted: mine?.muted ?? false,
    pinned: mine?.pinned || undefined,
    createdAt: ts(row.created_at),
  };

  if (row.type === 'direct') {
    const otherUid = row.direct_key?.split(':').find((id) => id !== me()) ?? '';
    const other = getUser(otherUid);
    return { ...base, name: other.name, avatar: other.avatar, color: other.color, memberIds: [ME_ID, otherUid] };
  }
  if (row.type === 'saved') {
    return { ...base, name: t.chat.savedTitle, color: '#7C6FE6', memberIds: [ME_ID] };
  }
  return {
    ...base,
    name: row.title,
    avatar: row.avatar_url || undefined,
    color: colorFor(row.id),
    memberIds: (db.members.get(row.id) ?? []).map((m) => toLocalId(m.user_id)),
    description: row.description || undefined,
    link: row.link || undefined,
    ownerId: row.owner_id ? toLocalId(row.owner_id) : undefined,
  };
};

const toStory = (r: StoryRow): Story => ({
  id: r.id,
  userId: toLocalId(r.user_id),
  imageUrl: r.image_url,
  caption: r.caption || undefined,
  createdAt: ts(r.created_at),
  viewed: r.user_id === me() || (r.story_views ?? []).some((v) => v.viewer_id === me()),
});

const errorText = (e: { code?: string; message?: string } | null | undefined): string => {
  if (!e) return t.toast.genericError;
  if (e.message?.includes('link_taken') || (e.code === '23505' && e.message?.includes('link'))) return t.newChannel.linkTaken;
  if (e.code === '23505' && e.message?.includes('username')) return t.settings.usernameTaken;
  if (e.message?.includes('Failed to fetch')) return t.auth.errors.network;
  return t.toast.genericError;
};

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => {
      // —— ichki yordamchilar ——

      const publishUsers = () => {
        const map: Record<string, User> = {};
        db.profiles.forEach((p) => {
          if (p.id !== me()) map[p.id] = buildUser(p);
        });
        registerUsers(map);

        // Kontaktlar + shaxsiy chat/guruhdagi suhbatdoshlar
        const known = new Set<string>(db.contacts.keys());
        db.chatRows.forEach((row) => {
          if (row.type === 'direct' || row.type === 'group') db.members.get(row.id)?.forEach((m) => known.add(m.user_id));
        });
        known.delete(me());
        const contacts = [...known].filter((id) => map[id]).map((id) => map[id]);
        set((s) => ({ contacts, usersVersion: s.usersVersion + 1 }));
      };

      const rebuildChats = () => {
        const { messages } = get();
        set({ chats: [...db.chatRows.values()].map((row) => buildChat(row, messages[row.id])) });
      };

      const rebuildChat = (chatId: string) => {
        const row = db.chatRows.get(chatId);
        if (!row) return;
        const chat = buildChat(row, get().messages[chatId]);
        set((s) => ({
          chats: s.chats.some((c) => c.id === chatId) ? s.chats.map((c) => (c.id === chatId ? chat : c)) : [chat, ...s.chats],
        }));
      };

      const setChatMessages = (chatId: string, fn: (list: Message[]) => Message[]) =>
        set((s) => ({ messages: { ...s.messages, [chatId]: fn(s.messages[chatId] ?? []) } }));

      const refreshStatuses = (chatId: string) => {
        const type = db.chatRows.get(chatId)?.type;
        const readAt = othersReadAt(chatId);
        setChatMessages(chatId, (list) => list.map((m) => withStatus(m, type, readAt)));
      };

      const loadProfiles = async (ids: Iterable<string>) => {
        const missing = [...new Set(ids)].filter((id) => id && !db.profiles.has(id));
        if (!missing.length) return;
        const { data } = await supabase.from('profiles').select('*').in('id', missing);
        (data as ProfileRow[] | null)?.forEach((p) => db.profiles.set(p.id, p));
      };

      /** Barcha ma'lumotlarni bazadan qayta yuklash */
      const loadAll = async (): Promise<SyncStatus> => {
        const uidNow = me();
        const [mineRes, contactsRes] = await Promise.all([
          supabase.from('chat_members').select('*, chat:chats(*)').eq('user_id', uidNow),
          supabase.from('contacts').select('*'),
        ]);
        if (isMissingSchema(mineRes.error) || isMissingSchema(contactsRes.error)) return 'no-schema';
        if (mineRes.error || contactsRes.error) return 'error';

        const mine = (mineRes.data ?? []) as (MemberRow & { chat: ChatRow | null })[];
        const chatIds = mine.filter((m) => m.chat).map((m) => m.chat_id);
        const since = new Date(Date.now() - STORY_TTL).toISOString();

        const [membersRes, messagesRes, storiesRes] = await Promise.all([
          chatIds.length
            ? supabase.from('chat_members').select('*').in('chat_id', chatIds)
            : Promise.resolve({ data: [] as MemberRow[], error: null }),
          chatIds.length
            ? supabase.from('messages').select('*').in('chat_id', chatIds).order('created_at', { ascending: false }).limit(2000)
            : Promise.resolve({ data: [] as MessageRow[], error: null }),
          supabase.from('stories').select('*, story_views(viewer_id)').gt('created_at', since).order('created_at'),
        ]);
        if (membersRes.error || messagesRes.error || storiesRes.error) return 'error';

        db.chatRows.clear();
        db.members.clear();
        mine.forEach((m) => m.chat && db.chatRows.set(m.chat_id, m.chat));
        (membersRes.data as MemberRow[]).forEach((m) => db.members.set(m.chat_id, [...(db.members.get(m.chat_id) ?? []), m]));
        db.contacts.clear();
        (contactsRes.data as ContactRow[]).forEach((c) => db.contacts.set(c.contact_id, c));

        const rows = messagesRes.data as MessageRow[];
        const storyRows = storiesRes.data as StoryRow[];
        const ids = new Set<string>([uidNow, ...db.contacts.keys()]);
        db.members.forEach((list) => list.forEach((m) => ids.add(m.user_id)));
        db.chatRows.forEach((r) => r.direct_key?.split(':').forEach((id) => id.length === 36 && ids.add(id)));
        rows.forEach((r) => {
          if (r.sender_id) ids.add(r.sender_id);
          if (r.forward_from) ids.add(r.forward_from);
        });
        storyRows.forEach((s) => ids.add(s.user_id));
        await loadProfiles(ids);
        publishUsers();

        // Xabarlar: "tozalangan" vaqtdan keyingilari, eskidan yangiga
        const messages: Record<string, Message[]> = {};
        chatIds.forEach((id) => (messages[id] = []));
        for (const r of rows.slice().reverse()) {
          const cleared = ts(myMember(r.chat_id)?.cleared_at);
          if (ts(r.created_at) <= cleared) continue;
          messages[r.chat_id]?.push(toMessage(r));
        }
        // Hali serverga yetmagan xabarlar yo'qolmasin
        const prev = get().messages;
        db.pending.forEach((id) => {
          for (const [chatId, list] of Object.entries(prev)) {
            const m = list.find((x) => x.id === id);
            if (m && messages[chatId] && !messages[chatId].some((x) => x.id === id)) messages[chatId].push(m);
          }
        });

        const activeChatId = get().activeChatId && db.chatRows.has(get().activeChatId!) ? get().activeChatId : null;
        set({
          messages,
          stories: storyRows.map(toStory),
          activeChatId,
          chats: [...db.chatRows.values()].map((row) => buildChat(row, messages[row.id])),
        });
        return 'ready';
      };

      const scheduleRefresh = () => {
        window.clearTimeout(db.refreshTimer);
        db.refreshTimer = window.setTimeout(() => void loadAll(), 250);
      };

      const markRead = (chatId: string) => {
        window.clearTimeout(db.readTimers.get(chatId));
        db.readTimers.set(
          chatId,
          window.setTimeout(() => {
            db.readTimers.delete(chatId);
            const mine = myMember(chatId);
            if (mine) mine.last_read_at = new Date().toISOString();
            set((s) => ({ chats: s.chats.map((c) => (c.id === chatId && c.unread ? { ...c, unread: 0 } : c)) }));
            void supabase.rpc('mark_read', { p_chat: chatId });
          }, 300),
        );
      };

      const isViewing = (chatId: string) => get().activeChatId === chatId && document.visibilityState === 'visible';

      // —— real vaqt hodisalari ——

      const onMessageInsert = async (r: MessageRow) => {
        if (!db.chatRows.has(r.chat_id)) {
          scheduleRefresh();
          return;
        }
        if (ts(r.created_at) <= ts(myMember(r.chat_id)?.cleared_at)) return;
        await loadProfiles([r.sender_id ?? '', r.forward_from ?? '']);
        if (!db.profiles.has(r.sender_id ?? '')) publishUsers();
        db.pending.delete(r.id);
        const message = toMessage(r);
        const exists = (get().messages[r.chat_id] ?? []).some((m) => m.id === r.id);
        setChatMessages(r.chat_id, (list) => (exists ? list.map((m) => (m.id === r.id ? message : m)) : [...list, message]));
        if (exists || r.sender_id === me()) return;

        // Typing ko'rsatkichini olib tashlash
        if (get().typing[r.chat_id] === message.senderId) {
          set((s) => {
            const typing = { ...s.typing };
            delete typing[r.chat_id];
            return { typing };
          });
        }

        const chat = get().chats.find((c) => c.id === r.chat_id);
        if (isViewing(r.chat_id)) {
          markRead(r.chat_id);
          return;
        }
        set((s) => ({ chats: s.chats.map((c) => (c.id === r.chat_id ? { ...c, unread: c.unread + 1 } : c)) }));
        const { settings } = get();
        if (chat && !chat.muted && settings.notifications) {
          const sender = getUser(message.senderId);
          get().pushToast({
            chatId: chat.id,
            title: chat.type === 'group' ? `${sender.firstName} · ${chat.name}` : chat.name,
            text: settings.messagePreview ? previewText(message) : t.preview.unread(1),
            avatar: chat.avatar,
            color: chat.color,
          });
          if (settings.sound) playNotificationSound();
        }
      };

      const onMessageUpdate = (r: MessageRow) => {
        if (!get().messages[r.chat_id]?.some((m) => m.id === r.id)) return;
        const message = toMessage(r);
        setChatMessages(r.chat_id, (list) => list.map((m) => (m.id === r.id ? message : m)));
      };

      const onMessageDelete = (id: string) => {
        set((s) => {
          const messages = { ...s.messages };
          for (const [chatId, list] of Object.entries(messages)) {
            if (list.some((m) => m.id === id)) messages[chatId] = list.filter((m) => m.id !== id);
          }
          return { messages, composer: s.composer?.messageId === id ? null : s.composer };
        });
        rebuildChats();
      };

      const onMemberChange = (event: string, row: Partial<MemberRow>) => {
        if (!row.chat_id) return;
        if (row.user_id === me()) {
          if (event === 'DELETE') {
            removeChatLocally(row.chat_id);
          } else if (event === 'INSERT' || !db.chatRows.has(row.chat_id)) {
            scheduleRefresh();
          } else {
            const list = db.members.get(row.chat_id) ?? [];
            db.members.set(
              row.chat_id,
              list.map((m) => (m.user_id === row.user_id ? { ...m, ...row } : m)),
            );
            rebuildChat(row.chat_id);
          }
          return;
        }
        if (!db.chatRows.has(row.chat_id)) return;
        if (event === 'UPDATE') {
          const list = db.members.get(row.chat_id) ?? [];
          db.members.set(
            row.chat_id,
            list.map((m) => (m.user_id === row.user_id ? { ...m, ...row } : m)),
          );
          refreshStatuses(row.chat_id);
        } else {
          scheduleRefresh();
        }
      };

      const removeChatLocally = (chatId: string) => {
        db.chatRows.delete(chatId);
        db.members.delete(chatId);
        set((s) => {
          const messages = { ...s.messages };
          delete messages[chatId];
          return {
            chats: s.chats.filter((c) => c.id !== chatId),
            messages,
            activeChatId: s.activeChatId === chatId ? null : s.activeChatId,
          };
        });
      };

      const subscribe = () => {
        db.realtime = supabase
          .channel('suhbat-db')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (p) => {
            if (p.eventType === 'INSERT') void onMessageInsert(p.new as MessageRow);
            else if (p.eventType === 'UPDATE') onMessageUpdate(p.new as MessageRow);
            else if (p.eventType === 'DELETE' && (p.old as Partial<MessageRow>).id) onMessageDelete((p.old as MessageRow).id);
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_members' }, (p) =>
            onMemberChange(p.eventType, (p.eventType === 'DELETE' ? p.old : p.new) as Partial<MemberRow>),
          )
          .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, (p) => {
            if (p.eventType === 'DELETE') {
              const id = (p.old as Partial<ChatRow>).id;
              if (id && db.chatRows.has(id)) removeChatLocally(id);
            } else if (p.eventType === 'UPDATE') {
              const row = p.new as ChatRow;
              if (!db.chatRows.has(row.id)) return;
              db.chatRows.set(row.id, row);
              rebuildChat(row.id);
            }
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, async (p) => {
            if (p.eventType === 'INSERT') {
              const row = p.new as StoryRow;
              await loadProfiles([row.user_id]);
              publishUsers();
              const story = toStory(row);
              set((s) => ({ stories: s.stories.some((x) => x.id === story.id) ? s.stories : [...s.stories, story] }));
            } else if (p.eventType === 'DELETE') {
              const id = (p.old as Partial<StoryRow>).id;
              set((s) => ({ stories: s.stories.filter((x) => x.id !== id) }));
            }
          })
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (p) => {
            const row = p.new as ProfileRow;
            if (row.id === me() || !db.profiles.has(row.id)) return;
            db.profiles.set(row.id, row);
            publishUsers();
            rebuildChats();
          })
          .subscribe();

        // Onlayn holat (presence) va "yozmoqda..." (broadcast)
        db.presence = supabase.channel('suhbat-online', { config: { presence: { key: me() } } });
        db.presence
          .on('presence', { event: 'sync' }, () => {
            const state = db.presence?.presenceState() ?? {};
            db.online = new Set(Object.keys(state));
            publishUsers();
            rebuildChats();
          })
          .on('broadcast', { event: 'typing' }, ({ payload }) => {
            const { chatId, userId } = payload as { chatId: string; userId: string };
            if (!db.chatRows.has(chatId) || userId === me()) return;
            set((s) => ({ typing: { ...s.typing, [chatId]: userId } }));
            window.clearTimeout(db.typingTimers.get(chatId));
            db.typingTimers.set(
              chatId,
              window.setTimeout(() => {
                set((s) => {
                  const typing = { ...s.typing };
                  if (typing[chatId] === userId) delete typing[chatId];
                  return { typing };
                });
              }, 3500),
            );
          })
          .subscribe((status) => {
            if (status === 'SUBSCRIBED' && get().settings.lastSeen !== 'nobody') void db.presence?.track({ at: Date.now() });
          });
      };

      /** Optimistik xabarni darhol ko'rsatib, keyin bazaga yozadi */
      const insertMessage = async (chatId: string, draft: MessageDraft, extra: Partial<MessageRow> = {}) => {
        const id = crypto.randomUUID();
        const chatType = db.chatRows.get(chatId)?.type;
        const optimistic: Message = {
          id,
          chatId,
          senderId: extra.forward_from ? toLocalId(extra.forward_from) : ME_ID,
          createdAt: Date.now(),
          reactions: [],
          status: chatType === 'saved' || chatType === 'channel' ? 'read' : 'sent',
          ...(chatType === 'channel' ? { views: 1 } : {}),
          ...draft,
        };
        db.pending.add(id);
        setChatMessages(chatId, (list) => [...list, optimistic]);
        try {
          const imageUrl = await ensureUploaded(draft.imageUrl, me());
          const { error } = await supabase.from('messages').insert({
            id,
            chat_id: chatId,
            sender_id: me(),
            type: draft.type,
            text: draft.text ?? null,
            image_url: imageUrl || null,
            duration: draft.duration ?? null,
            files: draft.files ?? null,
            reply_to_id: draft.replyToId ?? null,
            ...extra,
          });
          if (error) throw error;
        } catch (e) {
          db.pending.delete(id);
          setChatMessages(chatId, (list) => list.filter((m) => m.id !== id));
          get().pushToast({ title: t.toast.sendFailed, text: errorText(e as { message?: string }) });
        }
      };

      const updateMyMember = (chatId: string, patch: Partial<Pick<MemberRow, 'muted' | 'pinned' | 'cleared_at'>>) => {
        const list = db.members.get(chatId) ?? [];
        db.members.set(
          chatId,
          list.map((m) => (m.user_id === me() ? { ...m, ...patch } : m)),
        );
        rebuildChat(chatId);
        void supabase.from('chat_members').update(patch).eq('chat_id', chatId).eq('user_id', me());
      };

      const ensureChatLoaded = async (chatId: string) => {
        if (!db.chatRows.has(chatId)) await loadAll();
      };

      return {
        profile: null,
        settings: defaultSettings,
        status: 'idle',
        chats: [],
        messages: {},
        stories: [],
        contacts: [],
        usersVersion: 0,
        activeChatId: null,
        typing: {},
        lightbox: null,
        toasts: [],
        composer: null,
        storyViewerUserId: null,

        start: async (user, opts) => {
          reset();
          setMyUid(user.id);
          set({ status: 'loading' });
          const meta = profileFromUser(user);

          let { data: row, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
          if (isMissingSchema(error)) {
            set({ status: 'no-schema', profile: null });
            return;
          }
          if (!row && !error) {
            // Trigger ishlamagan bo'lsa — profilni o'zimiz yaratamiz
            const res = await supabase
              .from('profiles')
              .insert({ id: user.id, first_name: meta.firstName, last_name: meta.lastName, country: meta.country, region: meta.region })
              .select()
              .single();
            row = res.data;
            error = res.error;
          }
          if (error || !row) {
            set({ status: 'error', profile: null });
            return;
          }

          let p = row as ProfileRow;
          if (opts?.avatar?.startsWith('data:')) {
            try {
              const url = await ensureUploaded(opts.avatar, user.id);
              const res = await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id).select().single();
              if (res.data) p = res.data as ProfileRow;
            } catch {
              /* rasm yuklanmasa ham davom etamiz */
            }
          }
          db.profiles.set(p.id, p);

          const profile: Profile = {
            ...meta,
            firstName: p.first_name || meta.firstName,
            lastName: p.last_name,
            username: p.username ?? '',
            bio: p.bio,
            avatar: p.avatar_url || defaultAvatar(p.first_name || meta.firstName),
            country: p.country || meta.country,
            region: p.region || meta.region,
          };

          const status = await loadAll();
          set({ profile, status: status === 'ready' ? 'ready' : status });
          if (status !== 'ready') return;
          subscribe();
          void supabase.from('profiles').update({ last_seen: new Date().toISOString() }).eq('id', user.id);
        },

        updateProfile: async (patch) => {
          const current = get().profile;
          if (!current) return null;
          try {
            const avatar = await ensureUploaded(patch.avatar ?? current.avatar, me());
            const next = { ...current, ...patch, avatar };
            const { error } = await supabase
              .from('profiles')
              .update({
                first_name: next.firstName,
                last_name: next.lastName,
                username: next.username || null,
                bio: next.bio,
                avatar_url: avatar,
              })
              .eq('id', me());
            if (error) return errorText(error);
            set({ profile: next });
            return null;
          } catch (e) {
            return errorText(e as { message?: string });
          }
        },

        updateSettings: (patch) => {
          set((s) => ({ settings: { ...s.settings, ...patch } }));
          // "Oxirgi faollik: hech kim" — onlayn holatni boshqalarga ko'rsatmaslik
          if (patch.lastSeen && db.presence) {
            if (patch.lastSeen === 'nobody') void db.presence.untrack();
            else void db.presence.track({ at: Date.now() });
          }
        },

        logout: () => {
          reset();
          setMyUid(null);
          registerUsers({});
          set({
            profile: null,
            status: 'idle',
            chats: [],
            messages: {},
            stories: [],
            contacts: [],
            activeChatId: null,
            typing: {},
            toasts: [],
            composer: null,
            storyViewerUserId: null,
            lightbox: null,
          });
        },

        deleteAccount: async () => {
          const { error } = await supabase.rpc('delete_my_account');
          if (error) return errorText(error);
          await supabase.auth.signOut().catch(() => undefined);
          get().logout();
          return null;
        },

        clearAllHistory: () => {
          const now = new Date().toISOString();
          db.chatRows.forEach((_, chatId) => {
            const list = db.members.get(chatId) ?? [];
            db.members.set(
              chatId,
              list.map((m) => (m.user_id === me() ? { ...m, cleared_at: now } : m)),
            );
          });
          set((s) => ({ messages: Object.fromEntries(Object.keys(s.messages).map((id) => [id, []])), composer: null }));
          rebuildChats();
          void supabase.from('chat_members').update({ cleared_at: now }).eq('user_id', me());
        },

        selectChat: (chatId) => {
          set((s) => ({
            activeChatId: chatId,
            toasts: chatId ? s.toasts.filter((x) => x.chatId !== chatId) : s.toasts,
          }));
          if (chatId && db.chatRows.has(chatId)) markRead(chatId);
        },

        toggleMute: (chatId) => updateMyMember(chatId, { muted: !myMember(chatId)?.muted }),
        togglePin: (chatId) => updateMyMember(chatId, { pinned: !myMember(chatId)?.pinned }),

        leaveChat: (chatId) => {
          const row = db.chatRows.get(chatId);
          removeChatLocally(chatId);
          // O'z kanalimni (yoki guruhimni) "o'chirish" — butunlay o'chadi; boshqa hollarda chiqib ketaman
          if (row && row.type === 'channel' && row.owner_id === me()) void supabase.from('chats').delete().eq('id', chatId);
          else void supabase.from('chat_members').delete().eq('chat_id', chatId).eq('user_id', me());
        },

        clearChat: (chatId) => {
          setChatMessages(chatId, () => []);
          updateMyMember(chatId, { cleared_at: new Date().toISOString() });
        },

        addMembers: async (chatId, userIds) => {
          const { error } = await supabase.rpc('add_members', { p_chat: chatId, p_members: userIds.map(toRemoteId) });
          if (error) get().pushToast({ title: t.toast.error, text: errorText(error) });
          else await loadAll();
        },

        openDirectChat: async (userId) => {
          const { data, error } = await supabase.rpc('get_or_create_direct', { p_other: toRemoteId(userId) });
          if (error || !data) {
            get().pushToast({ title: t.toast.error, text: errorText(error) });
            return null;
          }
          await ensureChatLoaded(data as string);
          get().selectChat(data as string);
          return data as string;
        },

        openSavedChat: async () => {
          const { data, error } = await supabase.rpc('get_or_create_saved');
          if (error || !data) {
            get().pushToast({ title: t.toast.error, text: errorText(error) });
            return null;
          }
          await ensureChatLoaded(data as string);
          get().selectChat(data as string);
          return data as string;
        },

        createGroup: async (name, memberIds, avatar) => {
          try {
            const url = await ensureUploaded(avatar, me());
            const { data, error } = await supabase.rpc('create_group', {
              p_title: name,
              p_avatar: url,
              p_members: memberIds.map(toRemoteId),
            });
            if (error || !data) return errorText(error);
            await loadAll();
            get().selectChat(data as string);
            return null;
          } catch (e) {
            return errorText(e as { message?: string });
          }
        },

        createChannel: async ({ name, description, link, avatar, memberIds }) => {
          try {
            const url = await ensureUploaded(avatar, me());
            const { data, error } = await supabase.rpc('create_channel', {
              p_title: name,
              p_description: description,
              p_link: link,
              p_avatar: url,
              p_members: memberIds.map(toRemoteId),
            });
            if (error || !data) return errorText(error);
            await loadAll();
            get().selectChat(data as string);
            return null;
          } catch (e) {
            return errorText(e as { message?: string });
          }
        },

        joinChannel: async (chatId) => {
          const { error } = await supabase.rpc('join_channel', { p_chat: chatId });
          if (error) {
            get().pushToast({ title: t.toast.error, text: errorText(error) });
            return;
          }
          await loadAll();
          get().selectChat(chatId);
        },

        addContact: async ({ firstName, lastName, country, phone }) => {
          const c = getCountry(country);
          const fullPhone = `${c.dialCode}${phone}`;
          const { data: id, error } = await supabase.rpc('find_user_by_phone', { p_phone: fullPhone });
          if (error) return { error: errorText(error) };
          if (!id) return { error: t.contacts.notRegistered };
          const { error: insErr } = await supabase.from('contacts').upsert({
            owner_id: me(),
            contact_id: id as string,
            first_name: firstName,
            last_name: lastName,
            phone: fullPhone,
          });
          if (insErr) return { error: errorText(insErr) };
          db.contacts.set(id as string, {
            owner_id: me(),
            contact_id: id as string,
            first_name: firstName,
            last_name: lastName,
            phone: fullPhone,
          });
          await loadProfiles([id as string]);
          publishUsers();
          return { id: id as string };
        },

        sendMessage: (chatId, draft) => void insertMessage(chatId, draft),

        sendDirectMessage: (userId, text) => {
          void (async () => {
            const { data } = await supabase.rpc('get_or_create_direct', { p_other: toRemoteId(userId) });
            if (!data) return;
            await ensureChatLoaded(data as string);
            await insertMessage(data as string, { type: 'text', text });
          })();
        },

        editMessage: (chatId, messageId, text) => {
          setChatMessages(chatId, (list) => list.map((m) => (m.id === messageId ? { ...m, text, edited: true } : m)));
          void supabase.from('messages').update({ text, edited: true }).eq('id', messageId);
        },

        deleteMessage: (chatId, messageId) => {
          setChatMessages(chatId, (list) => list.filter((m) => m.id !== messageId));
          rebuildChat(chatId);
          const c = get().composer;
          if (c && c.messageId === messageId) set({ composer: null });
          void supabase.from('messages').delete().eq('id', messageId);
        },

        saveToSaved: (chatId, messageId) => {
          const original = get().messages[chatId]?.find((m) => m.id === messageId);
          if (!original) return;
          void (async () => {
            const { data } = await supabase.rpc('get_or_create_saved');
            if (!data) return;
            await ensureChatLoaded(data as string);
            await insertMessage(
              data as string,
              {
                type: original.type,
                text: original.text,
                imageUrl: original.imageUrl,
                duration: original.duration,
                files: original.files,
              },
              { forward_from: toRemoteId(original.senderId) },
            );
          })();
        },

        toggleReaction: (chatId, messageId, emoji) => {
          // Optimistik: darhol ko'rsatamiz, server javobi realtime orqali keladi
          setChatMessages(chatId, (list) =>
            list.map((m) => {
              if (m.id !== messageId) return m;
              const existing = m.reactions.find((r) => r.emoji === emoji);
              let reactions;
              if (!existing) {
                reactions = [...m.reactions, { emoji, userIds: [ME_ID] }];
              } else if (existing.userIds.includes(ME_ID)) {
                reactions = m.reactions
                  .map((r) => (r.emoji === emoji ? { ...r, userIds: r.userIds.filter((id) => id !== ME_ID) } : r))
                  .filter((r) => r.userIds.length > 0);
              } else {
                reactions = m.reactions.map((r) => (r.emoji === emoji ? { ...r, userIds: [...r.userIds, ME_ID] } : r));
              }
              return { ...m, reactions };
            }),
          );
          void supabase.rpc('toggle_reaction', { p_message: messageId, p_emoji: emoji });
        },

        setComposer: (action) => set({ composer: action }),

        notifyTyping: (chatId) => {
          const now = Date.now();
          if (!db.presence || now - db.lastTypingSent < 2000) return;
          db.lastTypingSent = now;
          void db.presence.send({ type: 'broadcast', event: 'typing', payload: { chatId, userId: me() } });
        },

        addStory: (imageUrl, caption) => {
          const id = crypto.randomUUID();
          set((s) => ({ stories: [...s.stories, { id, userId: ME_ID, imageUrl, caption, createdAt: Date.now(), viewed: true }] }));
          void (async () => {
            try {
              const url = await ensureUploaded(imageUrl, me());
              const { error } = await supabase.from('stories').insert({ id, user_id: me(), image_url: url, caption: caption ?? '' });
              if (error) throw error;
              set((s) => ({ stories: s.stories.map((x) => (x.id === id ? { ...x, imageUrl: url } : x)) }));
            } catch (e) {
              set((s) => ({ stories: s.stories.filter((x) => x.id !== id) }));
              get().pushToast({ title: t.toast.error, text: errorText(e as { message?: string }) });
            }
          })();
        },
        deleteStory: (storyId) => {
          set((s) => ({ stories: s.stories.filter((x) => x.id !== storyId) }));
          void supabase.from('stories').delete().eq('id', storyId);
        },
        markStoryViewed: (storyId) => {
          const story = get().stories.find((x) => x.id === storyId);
          if (!story || story.viewed) return;
          set((s) => ({ stories: s.stories.map((x) => (x.id === storyId ? { ...x, viewed: true } : x)) }));
          void supabase.from('story_views').upsert({ story_id: storyId, viewer_id: me() }, { ignoreDuplicates: true });
        },
        openStories: (userId) => set({ storyViewerUserId: userId }),
        closeStories: () => set({ storyViewerUserId: null }),

        openLightbox: (src, alt) => set({ lightbox: { src, alt } }),
        closeLightbox: () => set({ lightbox: null }),
        pushToast: (toast) => {
          const id = uid();
          set((s) => ({ toasts: [...s.toasts.slice(-2), { ...toast, id }] }));
          window.setTimeout(() => get().dismissToast(id), 4500);
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
      };
    },
    {
      name: 'suhbat-store',
      version: 4,
      storage: createJSONStorage(() => safeStorage),
      // Endi faqat qurilma sozlamalari saqlanadi — qolgani Supabase'dan keladi
      partialize: (s) => ({ settings: s.settings }),
      migrate: (persisted) => ({ settings: (persisted as Partial<ChatState> | null)?.settings ?? defaultSettings }) as ChatState,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ChatState>;
        return { ...current, settings: { ...defaultSettings, ...p.settings } };
      },
    },
  ),
);

// Boshqa oynadan qaytganda faol chatni o'qilgan deb belgilash
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    const s = useChatStore.getState();
    if (document.visibilityState === 'visible' && s.activeChatId) {
      const chat = s.chats.find((c) => c.id === s.activeChatId);
      if (chat?.unread) s.selectChat(s.activeChatId);
    }
  });
}

const EMPTY: Message[] = [];
export const useChatMessages = (chatId: string) => useChatStore((s) => s.messages[chatId] ?? EMPTY);
