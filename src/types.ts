export type ID = string;

export interface User {
  id: ID;
  /** To'liq ism, masalan "Kamola Yusupova" */
  name: string;
  /** Qisqa ism — eslatmalar (@Kamola) va guruh preview'larida ishlatiladi */
  firstName: string;
  avatar: string;
  online: boolean;
  /** Avatar yuklanmasa, bosh harf foni */
  color: string;
  phone?: string;
  username?: string;
  bio?: string;
}

/** Ro'yxatdan o'tgan foydalanuvchining (mening) profili */
export interface Profile {
  firstName: string;
  lastName: string;
  username: string;
  bio: string;
  /** Mamlakat kodi, masalan "UZ" */
  country: string;
  /** Viloyat (O'zbekiston uchun) */
  region: string;
  dialCode: string;
  /** Faqat raqamlar, kod siz */
  phone: string;
  avatar: string;
  /** Supabase hisobining emaili */
  email?: string;
}

export type LastSeenVisibility = 'all' | 'contacts' | 'nobody';

export interface Settings {
  notifications: boolean;
  sound: boolean;
  messagePreview: boolean;
  lastSeen: LastSeenVisibility;
  phoneVisibility: LastSeenVisibility;
  profilePhotoVisibility: LastSeenVisibility;
  /** Xabar matni o'lchami, px */
  fontSize: number;
  /** true: Enter — yuborish; false: Ctrl+Enter — yuborish */
  enterToSend: boolean;
}

export type ChatType = 'direct' | 'group' | 'channel' | 'saved';

export interface Chat {
  id: ID;
  type: ChatType;
  name: string;
  avatar?: string;
  /** Rasm bo'lmasa — bosh harf foni rangi */
  color?: string;
  memberIds: ID[];
  unread: number;
  muted: boolean;
  pinned?: boolean;
  createdAt: number;
  /** Kanal/guruh tavsifi */
  description?: string;
  /** Ommaviy havola: suhbat.uz/<link> */
  link?: string;
  /** Kanal egasi — faqat u post yoza oladi */
  ownerId?: ID;
  /** memberIds dan tashqari simulyatsiya qilingan obunachilar soni */
  extraSubscribers?: number;
}

export type MessageType = 'text' | 'image' | 'voice' | 'file';

export interface Reaction {
  emoji: string;
  userIds: ID[];
}

export interface FileAttachment {
  name: string;
  size: number;
}

export type MessageStatus = 'sent' | 'read';

export interface Message {
  id: ID;
  chatId: ID;
  senderId: ID;
  type: MessageType;
  text?: string;
  imageUrl?: string;
  /** Ovozli xabar davomiyligi, soniyada */
  duration?: number;
  files?: FileAttachment[];
  createdAt: number;
  reactions: Reaction[];
  status?: MessageStatus;
  replyToId?: ID;
  edited?: boolean;
  /** Kanal postini ko'rganlar soni */
  views?: number;
}

export type MessageDraft = Pick<Message, 'type'> &
  Partial<Pick<Message, 'text' | 'imageUrl' | 'duration' | 'files' | 'replyToId'>>;

export interface Story {
  id: ID;
  userId: ID;
  imageUrl: string;
  caption?: string;
  createdAt: number;
  viewed: boolean;
  /** Mock hikoyalar 24 soatdan keyin ham ko'rinib turadi */
  seed?: boolean;
}

export interface Toast {
  id: ID;
  /** Bosilganda ochiladigan chat (bo'lmasa — oddiy xabarcha) */
  chatId?: ID;
  title: string;
  text: string;
  avatar?: string;
  color?: string;
}

export interface ComposerAction {
  chatId: ID;
  messageId: ID;
  kind: 'reply' | 'edit';
}

export type ChatFilter = 'all' | 'unread' | 'groups' | 'channels';
