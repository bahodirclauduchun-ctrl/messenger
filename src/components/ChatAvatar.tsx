import { Bookmark } from 'lucide-react';
import type { Chat } from '../types';
import { ME_ID, getUser } from '../data/users';
import { Avatar } from './Avatar';

interface ChatAvatarProps {
  chat: Chat;
  size?: number;
  showOnline?: boolean;
  dotRingClass?: string;
}

/** Chat avatari: guruh rasmi / bosh harf, shaxsiy chatda onlayn nuqta, Saqlanganlar uchun ikonka */
export function ChatAvatar({ chat, size = 44, showOnline = true, dotRingClass }: ChatAvatarProps) {
  const other = chat.type === 'direct' ? getUser(chat.memberIds.find((id) => id !== ME_ID) ?? '') : undefined;
  return (
    <Avatar
      name={chat.name}
      src={chat.avatar}
      color={chat.color}
      size={size}
      online={showOnline && other?.online}
      dotRingClass={dotRingClass}
      icon={chat.type === 'saved' ? <Bookmark size={Math.round(size * 0.45)} fill="currentColor" /> : undefined}
      decorative
    />
  );
}
