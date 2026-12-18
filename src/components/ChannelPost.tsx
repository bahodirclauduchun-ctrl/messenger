import { memo, useState, type MouseEvent } from 'react';
import { Eye, MoreHorizontal } from 'lucide-react';
import type { Chat, Message } from '../types';
import { useChatStore } from '../store/useChatStore';
import { compactNumber } from '../lib/chat';
import { formatTime } from '../lib/time';
import { t } from '../locales';
import { ChatAvatar } from './ChatAvatar';
import { Img } from './ui/Img';
import { VoiceMessage } from './VoiceMessage';
import { ReactionChips } from './ReactionChips';
import { MessageContextMenu } from './MessageContextMenu';
import { QUICK_REACTIONS, renderRichText } from './MessageBubble';

interface ChannelPostProps {
  chat: Chat;
  message: Message;
  animate: boolean;
  highlighted?: boolean;
}

/** Kanal posti: muallif o'rniga kanal nomi, pastida ko'rishlar soni va vaqt */
export const ChannelPost = memo(function ChannelPost({ chat, message, animate, highlighted }: ChannelPostProps) {
  const toggleReaction = useChatStore((s) => s.toggleReaction);
  const openLightbox = useChatStore((s) => s.openLightbox);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const onToggle = (emoji: string) => toggleReaction(message.chatId, message.id, emoji);

  const openMenu = (e: MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };

  return (
    <article
      id={`msg-${message.id}`}
      aria-label={chat.name}
      className={`group/msg mt-4 flex gap-3 rounded-xl transition-colors duration-700 ${animate ? 'animate-message-in' : ''} ${highlighted ? 'bg-accent/15' : ''}`}
    >
      <div className="hidden w-9 shrink-0 sm:block">
        <ChatAvatar chat={chat} size={36} showOnline={false} />
      </div>
      <div className="flex min-w-0 max-w-[min(100%,560px)] flex-1 flex-col items-start">
        <div className="relative w-full" onContextMenu={openMenu}>
          <div className="overflow-hidden rounded-xl rounded-tl-md bg-field">
            {message.type === 'image' && message.imageUrl && (
              <button
                type="button"
                onClick={() => openLightbox(message.imageUrl!, t.chat.imageAlt(chat.name))}
                aria-label={t.chat.openImage}
                className="block w-full"
              >
                <Img src={message.imageUrl} alt={t.chat.imageAlt(chat.name)} className="max-h-[420px] w-full object-cover" />
              </button>
            )}
            <div className="px-3.5 pt-2 pb-1.5">
              <p className="mb-0.5 text-sm font-semibold text-accent-soft">{chat.name}</p>
              {message.type === 'voice' && (
                <div className="py-1">
                  <VoiceMessage id={message.id} duration={message.duration ?? 0} />
                </div>
              )}
              {message.text && (
                <p className="text-[length:var(--msg-font,14px)] leading-relaxed whitespace-pre-wrap break-words text-text">
                  {renderRichText(message.text, false)}
                </p>
              )}
              {message.type === 'file' && (
                <p className="text-sm text-muted">{t.preview.files(message.files?.length ?? 0)}</p>
              )}
              <div className="mt-1 flex items-center justify-end gap-1.5 text-[11px] text-subtle">
                {message.edited && <span>{t.chat.edited}</span>}
                <span className="inline-flex items-center gap-1" aria-label={t.chat.views(message.views ?? 0)}>
                  <Eye size={13} aria-hidden />
                  {compactNumber(message.views ?? 0)}
                </span>
                <span aria-hidden>·</span>
                <time dateTime={new Date(message.createdAt).toISOString()}>{formatTime(message.createdAt)}</time>
              </div>
            </div>
          </div>

          <div
            role="group"
            aria-label={t.reactions.quickLabel}
            className="pointer-events-none absolute top-2 right-2 z-10 flex gap-0.5 rounded-full bg-elevated p-1 opacity-0 shadow-lg shadow-black/30 transition-opacity duration-150 group-hover/msg:pointer-events-auto group-hover/msg:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100"
          >
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onToggle(emoji)}
                aria-label={t.reactions.add(emoji)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-base transition-transform duration-150 hover:scale-125 hover:bg-field-hover"
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setMenu({ x: r.left - 180, y: r.bottom + 4 });
              }}
              aria-label={t.messageMenu.open}
              aria-haspopup="menu"
              className="flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-field-hover hover:text-text"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>
        </div>
        <ReactionChips reactions={message.reactions} onToggle={onToggle} />
      </div>
      {menu && <MessageContextMenu message={message} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </article>
  );
});
