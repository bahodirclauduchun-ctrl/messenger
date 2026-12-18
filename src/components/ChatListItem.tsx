import { memo } from 'react';
import { BellOff, Check, CheckCheck, FileText, Image as ImageIcon, Megaphone, Mic, Pin } from 'lucide-react';
import type { Chat, Message } from '../types';
import { ME_ID, getUser } from '../data/users';
import { formatListTime } from '../lib/time';
import { t } from '../locales';
import { ChatAvatar } from './ChatAvatar';

interface ChatListItemProps {
  chat: Chat;
  lastMessage?: Message;
  typingUserId?: string;
  active: boolean;
  onSelect: (chatId: string) => void;
}

function Preview({ chat, message, typingUserId }: { chat: Chat; message?: Message; typingUserId?: string }) {
  if (typingUserId) {
    return <span className="truncate text-accent-soft">{t.chat.typing(getUser(typingUserId).firstName)}</span>;
  }
  if (!message) return <span className="truncate italic text-subtle">{t.preview.noMessages}</span>;

  const isMine = message.senderId === ME_ID;
  const prefix = chat.type === 'group' ? `${isMine ? t.common.me : getUser(message.senderId).firstName}:` : '';

  let body;
  switch (message.type) {
    case 'voice':
      body = (
        <span className="inline-flex min-w-0 items-center gap-1 text-accent-soft">
          <Mic size={14} className="shrink-0" aria-hidden />
          <span className="truncate">{t.preview.voice}</span>
        </span>
      );
      break;
    case 'image':
      body = (
        <span className="inline-flex min-w-0 items-center gap-1 text-accent-soft">
          <ImageIcon size={14} className="shrink-0" aria-hidden />
          <span className="truncate">{message.text || t.preview.photo}</span>
        </span>
      );
      break;
    case 'file':
      body = (
        <span className="inline-flex min-w-0 items-center gap-1 text-accent-soft">
          <FileText size={14} className="shrink-0" aria-hidden />
          <span className="truncate">{t.preview.files(message.files?.length ?? 0)}</span>
        </span>
      );
      break;
    default:
      body = <span className="truncate">{message.text}</span>;
  }

  return (
    <span className="flex min-w-0 items-center text-muted">
      {prefix && <span className="mr-1 shrink-0">{prefix}</span>}
      {body}
    </span>
  );
}

export const ChatListItem = memo(function ChatListItem({
  chat,
  lastMessage,
  typingUserId,
  active,
  onSelect,
}: ChatListItemProps) {
  const time = lastMessage ? formatListTime(lastMessage.createdAt) : '';
  const isMine = lastMessage?.senderId === ME_ID;

  return (
    <button
      type="button"
      onClick={() => onSelect(chat.id)}
      aria-current={active ? 'true' : undefined}
      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors duration-150 ${
        active ? 'bg-field' : 'hover:bg-field/50'
      }`}
    >
      <ChatAvatar chat={chat} size={48} dotRingClass={active ? 'ring-field' : 'ring-app'} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5">
            {chat.type === 'channel' && <Megaphone size={14} className="shrink-0 text-accent-soft" aria-label={t.chat.channelBadge} />}
            <span className="truncate text-sm font-semibold text-text">{chat.name}</span>
            {chat.muted && <BellOff size={13} className="shrink-0 text-subtle" aria-label={t.preview.muted} />}
          </span>
          {time && <time className="shrink-0 text-[11px] text-subtle">{time}</time>}
        </span>
        <span className="mt-0.5 flex items-center justify-between gap-2 text-[13px]">
          <Preview chat={chat} message={lastMessage} typingUserId={typingUserId} />
          {chat.unread > 0 ? (
            <span
              className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold text-white ${
                chat.muted ? 'bg-subtle' : 'bg-accent'
              }`}
              aria-label={t.preview.unread(chat.unread)}
            >
              {chat.unread}
            </span>
          ) : isMine && !typingUserId && chat.type !== 'saved' && chat.type !== 'channel' ? (
            lastMessage?.status === 'read' ? (
              <CheckCheck size={16} className="shrink-0 text-accent-soft" aria-label={t.preview.read} />
            ) : (
              <Check size={16} className="shrink-0 text-subtle" aria-label={t.preview.sent} />
            )
          ) : chat.pinned ? (
            <Pin size={14} className="shrink-0 rotate-45 text-subtle" aria-label={t.preview.pinned} />
          ) : null}
        </span>
      </span>
    </button>
  );
});
