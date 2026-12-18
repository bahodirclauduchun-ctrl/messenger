import { Fragment, memo, useState, type MouseEvent, type ReactNode } from 'react';
import { FileText, MoreHorizontal } from 'lucide-react';
import type { Message } from '../types';
import { ME_ID, findUserByFirstName, getUser } from '../data/users';
import { previewText, useChatStore } from '../store/useChatStore';
import { useMe } from '../hooks/useUser';
import { formatFileSize, formatTime } from '../lib/time';
import { t } from '../locales';
import { Avatar } from './Avatar';
import { ImageMessage } from './ImageMessage';
import { VoiceMessage } from './VoiceMessage';
import { ReactionChips } from './ReactionChips';
import { MessageContextMenu } from './MessageContextMenu';

export const QUICK_REACTIONS = ['😀', '😍', '👍', '🔥', '😂'];
const MENTION_RE = /(@[\p{L}\p{M}'‘’ʻʼ]+)/gu;

/** Matndagi "@Ism" ni avatarli chipga aylantiradi */
export function renderRichText(text: string, isMine: boolean): ReactNode {
  return text.split(MENTION_RE).map((part, i) => {
    if (part.startsWith('@')) {
      const user = findUserByFirstName(part.slice(1));
      if (user) {
        return (
          <span
            key={i}
            className={`mx-0.5 inline-flex translate-y-[3px] items-center gap-1 rounded-full py-0.5 pr-2 pl-0.5 text-xs font-medium ${
              isMine ? 'bg-white/20 text-white' : 'bg-app/70 text-accent-soft'
            }`}
          >
            <Avatar name={user.name} src={user.avatar} color={user.color} size={16} decorative />@{user.firstName}
          </span>
        );
      }
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function ReplyQuote({ original, isMine, onJump }: { original: Message | null; isMine: boolean; onJump?: () => void }) {
  const me = useMe();
  const sender = original ? (original.senderId === ME_ID ? me : getUser(original.senderId)) : null;
  return (
    <button
      type="button"
      onClick={onJump}
      disabled={!original}
      className={`mb-1.5 flex w-full min-w-0 flex-col rounded-lg border-l-[3px] px-2.5 py-1 text-left text-xs transition-colors duration-150 ${
        isMine ? 'border-white/80 bg-white/15 hover:bg-white/25' : 'border-accent bg-accent/10 hover:bg-accent/20'
      }`}
    >
      <span className={`truncate font-semibold ${isMine ? 'text-white' : 'text-accent-soft'}`}>{sender?.name ?? ''}</span>
      <span className={`truncate ${isMine ? 'text-white/80' : 'text-muted'} ${original ? '' : 'italic'}`}>
        {original ? previewText(original) : t.chat.deletedMessage}
      </span>
    </button>
  );
}

interface MessageBubbleProps {
  message: Message;
  showHeader: boolean;
  animate: boolean;
  replyTo?: Message | null;
  highlighted?: boolean;
  onJumpTo?: (id: string) => void;
}

export const MessageBubble = memo(function MessageBubble({ message, showHeader, animate, replyTo, highlighted, onJumpTo }: MessageBubbleProps) {
  const isMine = message.senderId === ME_ID;
  const me = useMe();
  const sender = isMine ? me : getUser(message.senderId);
  const toggleReaction = useChatStore((s) => s.toggleReaction);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const onToggle = (emoji: string) => toggleReaction(message.chatId, message.id, emoji);

  const openMenu = (e: MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };
  const openMenuFromButton = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({ x: isMine ? r.left - 224 : r.right + 4, y: r.top });
  };

  const bubbleBase = `rounded-xl px-3.5 py-2 text-[length:var(--msg-font,14px)] leading-relaxed whitespace-pre-wrap break-words ${
    isMine ? 'rounded-tr-md bg-accent text-white' : 'rounded-tl-md bg-field text-text'
  }`;
  const quote = message.replyToId !== undefined && (
    <ReplyQuote original={replyTo ?? null} isMine={isMine} onJump={replyTo ? () => onJumpTo?.(replyTo.id) : undefined} />
  );
  const edited = message.edited && (
    <span className={`ml-2 inline-block text-[10px] ${isMine ? 'text-white/70' : 'text-subtle'}`}>{t.chat.edited}</span>
  );

  let content: ReactNode;
  switch (message.type) {
    case 'voice':
      content = (
        <div className="flex flex-col">
          {quote}
          <VoiceMessage id={message.id} duration={message.duration ?? 0} isMine={isMine} />
        </div>
      );
      break;
    case 'image':
      content = (
        <div className={`flex flex-col gap-1.5 ${isMine ? 'items-end' : 'items-start'}`}>
          {(message.text || quote) && (
            <div className={bubbleBase}>
              {quote}
              {message.text && renderRichText(message.text, isMine)}
              {edited}
            </div>
          )}
          {message.imageUrl && <ImageMessage src={message.imageUrl} alt={t.chat.imageAlt(sender.name)} />}
        </div>
      );
      break;
    case 'file':
      content = (
        <div className={`${bubbleBase} py-2.5`}>
          {quote}
          <ul className="space-y-2">
            {(message.files ?? []).map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isMine ? 'bg-white/20' : 'bg-accent/20 text-accent-soft'}`}>
                  <FileText size={18} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{f.name}</span>
                  <span className={`block text-[11px] ${isMine ? 'text-white/70' : 'text-subtle'}`}>{formatFileSize(f.size)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
      break;
    default:
      content = (
        <div className={bubbleBase}>
          {quote}
          {renderRichText(message.text ?? '', isMine)}
          {edited}
        </div>
      );
  }

  return (
    <div
      id={`msg-${message.id}`}
      className={`group/msg flex gap-3 rounded-xl transition-colors duration-700 ${isMine ? 'flex-row-reverse' : ''} ${showHeader ? 'mt-4' : 'mt-1'} ${
        animate ? 'animate-message-in' : ''
      } ${highlighted ? 'bg-accent/15' : ''}`}
    >
      <div className="w-9 shrink-0">{showHeader && <Avatar name={sender.name} src={sender.avatar} color={sender.color} size={36} decorative />}</div>

      <div className={`flex min-w-0 max-w-[min(75%,460px)] flex-col ${isMine ? 'items-end' : 'items-start'}`}>
        {showHeader && (
          <div className={`mb-1 flex items-baseline gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
            <span className="text-xs font-medium text-muted">{isMine ? t.common.me : sender.name}</span>
            <time dateTime={new Date(message.createdAt).toISOString()} className="text-[11px] text-subtle">
              {formatTime(message.createdAt)}
            </time>
          </div>
        )}

        <div className="relative" onContextMenu={openMenu}>
          {content}

          {/* Hover/fokusda chiqadigan tez reaksiya paneli */}
          <div
            role="group"
            aria-label={t.reactions.quickLabel}
            className={`pointer-events-none absolute z-10 flex gap-0.5 rounded-full bg-elevated p-1 opacity-0 shadow-lg shadow-black/30 transition-opacity duration-150 group-hover/msg:pointer-events-auto group-hover/msg:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100 ${
              isMine ? 'right-full mr-2' : 'left-full ml-2'
            } ${message.type === 'image' ? 'top-1' : 'top-1/2 -translate-y-1/2'}`}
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
              onClick={openMenuFromButton}
              aria-label={t.messageMenu.open}
              aria-haspopup="menu"
              className="flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-field-hover hover:text-text"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>
        </div>

        <ReactionChips reactions={message.reactions} onToggle={onToggle} align={isMine ? 'end' : 'start'} />
      </div>

      {menu && <MessageContextMenu message={message} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </div>
  );
});
