import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, MessagesSquare, SearchX } from 'lucide-react';
import type { Chat, Message } from '../types';
import { useChatMessages, useChatStore } from '../store/useChatStore';
import { getUser } from '../data/users';
import { formatDayLabel, sameDay } from '../lib/time';
import { t } from '../locales';
import { MessageBubble } from './MessageBubble';
import { ChannelPost } from './ChannelPost';
import { canPost } from '../lib/chat';
import { Avatar } from './Avatar';

const GROUP_GAP = 5 * 60 * 1000;

function DaySeparator({ ts }: { ts: number }) {
  return (
    <div className="my-4 flex justify-center" role="separator" aria-label={formatDayLabel(ts)}>
      <span className="rounded-full bg-field px-3 py-1 text-[11px] font-medium text-muted">{formatDayLabel(ts)}</span>
    </div>
  );
}

function TypingIndicator({ userId }: { userId: string }) {
  const user = getUser(userId);
  return (
    <div className="mt-4 flex items-end gap-3 animate-message-in" aria-live="polite">
      <Avatar name={user.name} src={user.avatar} color={user.color} size={36} decorative />
      <div className="flex flex-col items-start gap-1">
        <span className="text-xs text-subtle">{t.chat.typing(user.firstName)}</span>
        <div className="flex h-9 items-center gap-1 rounded-xl rounded-tl-md bg-field px-4" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-1.5 w-1.5 rounded-full bg-accent-soft animate-typing" style={{ animationDelay: `${i * 160}ms` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

interface MessageListProps {
  chat: Chat;
  query: string;
}

export function MessageList({ chat, query }: MessageListProps) {
  const messages = useChatMessages(chat.id);
  const typingUserId = useChatStore((s) => s.typing[chat.id]);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Faqat chat ochilgandan keyin kelgan xabarlar animatsiya bilan chiqadi
  const openedAt = useMemo(() => Date.now(), [chat.id]);

  const [highlightId, setHighlightId] = useState<string | null>(null);
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  // Javob iqtibosi bosilganda asl xabarga o'tish va qisqa yoritish
  const jumpTo = useCallback((id: string) => {
    document.getElementById(`msg-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightId(id);
    window.setTimeout(() => setHighlightId((h) => (h === id ? null : h)), 1400);
  }, []);

  const visible: Message[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? messages.filter((m) => m.text?.toLowerCase().includes(q)) : messages;
  }, [messages, query]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.id]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, typingUserId]);

  // Rasm yuklanib balandlik o'zgarsa ham pastda qolish
  const onImageLoad = () => {
    const el = scrollRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 400) el.scrollTop = el.scrollHeight;
  };

  return (
    <div
      ref={scrollRef}
      onLoadCapture={onImageLoad}
      role="log"
      aria-label={t.chat.messagesLabel}
      className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pt-2 pb-4 sm:px-6"
    >
      {visible.length === 0 && !typingUserId ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm text-subtle">
          {query ? (
            <SearchX size={32} aria-hidden />
          ) : chat.type === 'saved' ? (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 text-accent-soft">
              <Bookmark size={28} aria-hidden />
            </span>
          ) : (
            <MessagesSquare size={32} aria-hidden />
          )}
          <span className="max-w-xs">
            {query
              ? t.chat.noResults
              : chat.type === 'saved'
                ? t.chat.emptySaved
                : chat.type === 'channel' && canPost(chat)
                  ? t.chat.emptyChannel
                  : t.chat.emptyChat}
          </span>
        </div>
      ) : (
        visible.map((m, i) => {
          const prev = visible[i - 1];
          const newDay = !prev || !sameDay(prev.createdAt, m.createdAt);
          const showHeader = newDay || prev.senderId !== m.senderId || m.createdAt - prev.createdAt > GROUP_GAP;
          return (
            <Fragment key={m.id}>
              {newDay && <DaySeparator ts={m.createdAt} />}
              {chat.type === 'channel' ? (
                <ChannelPost chat={chat} message={m} animate={m.createdAt > openedAt} highlighted={highlightId === m.id} />
              ) : (
              <MessageBubble
                message={m}
                showHeader={showHeader}
                animate={m.createdAt > openedAt}
                replyTo={m.replyToId ? byId.get(m.replyToId) ?? null : undefined}
                highlighted={highlightId === m.id}
                onJumpTo={jumpTo}
              />
              )}
            </Fragment>
          );
        })
      )}
      {typingUserId && !query && <TypingIndicator userId={typingUserId} />}
    </div>
  );
}
