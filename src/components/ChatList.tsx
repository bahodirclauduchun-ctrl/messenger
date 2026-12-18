import { useMemo, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { MessageSquareOff } from 'lucide-react';
import type { ChatFilter } from '../types';
import { useChatStore } from '../store/useChatStore';
import { t } from '../locales';
import { ChatListItem } from './ChatListItem';

interface ChatListProps {
  query: string;
  filter: ChatFilter;
  onSelect: (chatId: string) => void;
  /** Ro'yxat ostida (masalan, global qidiruv natijalari) */
  extra?: ReactNode;
}

export function ChatList({ query, filter, onSelect, extra }: ChatListProps) {
  const chats = useChatStore((s) => s.chats);
  const messages = useChatStore((s) => s.messages);
  const typing = useChatStore((s) => s.typing);
  const activeChatId = useChatStore((s) => s.activeChatId);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (
      chats
        // Hali xabar yozilmagan shaxsiy chat faqat ochiq turganda ko'rinadi
        .filter((c) => c.type !== 'direct' || (messages[c.id]?.length ?? 0) > 0 || c.id === activeChatId)
        .filter((c) => !q || c.name.toLowerCase().includes(q))
        .filter((c) =>
          filter === 'unread'
            ? c.unread > 0
            : filter === 'groups'
              ? c.type === 'group'
              : filter === 'channels'
                ? c.type === 'channel'
                : true,
        )
        .map((chat) => {
          const list = messages[chat.id];
          const last = list?.[list.length - 1];
          return { chat, last, sortKey: last?.createdAt ?? chat.createdAt };
        })
        .sort((a, b) => Number(!!b.chat.pinned) - Number(!!a.chat.pinned) || b.sortKey - a.sortKey)
    );
  }, [chats, messages, query, filter, activeChatId]);

  // Yuqoriga/pastga strelkalar bilan chatlar orasida harakatlanish
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('li > button') ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index === -1) return;
    e.preventDefault();
    const next = buttons[(index + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length];
    next?.focus();
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col overflow-y-auto">
        <div
          className={`flex flex-col items-center justify-center gap-2 px-6 text-center text-sm text-subtle ${extra ? 'py-6' : 'flex-1'}`}
        >
          <MessageSquareOff size={28} aria-hidden />
          {t.sidebar.noChats}
        </div>
        {extra}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <ul ref={listRef} onKeyDown={onKeyDown} aria-label={t.sidebar.chatListLabel} className="space-y-0.5 px-2 pb-3">
        {items.map(({ chat, last }) => (
          <li key={chat.id}>
            <ChatListItem
              chat={chat}
              lastMessage={last}
              typingUserId={typing[chat.id]}
              active={chat.id === activeChatId}
              onSelect={onSelect}
            />
          </li>
        ))}
      </ul>
      {extra}
    </div>
  );
}
