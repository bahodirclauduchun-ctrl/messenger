import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Bell, BellOff, Info, LogOut, MoreVertical, Pin, PinOff, Search, Trash2, Eraser } from 'lucide-react';
import type { Chat } from '../types';
import { useChatStore } from '../store/useChatStore';
import { useDismiss } from '../hooks/useDismiss';
import { ME_ID, getUser } from '../data/users';
import { t } from '../locales';
import { ChatAvatar } from './ChatAvatar';
import { ChatInfoModal } from './ChatInfoModal';
import { isChannelOwner, subscriberCount } from '../lib/chat';
import { IconButton } from './ui/IconButton';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface ChatHeaderProps {
  chat: Chat;
  showBack: boolean;
  onBack: () => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
}

type Dialog = 'info' | 'clear' | 'leave' | null;

export function ChatHeader({ chat, showBack, onBack, searchOpen, onToggleSearch }: ChatHeaderProps) {
  const typingUserId = useChatStore((s) => s.typing[chat.id]);
  const toggleMute = useChatStore((s) => s.toggleMute);
  const togglePin = useChatStore((s) => s.togglePin);
  const clearChat = useChatStore((s) => s.clearChat);
  const leaveChat = useChatStore((s) => s.leaveChat);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuRef, menuOpen, closeMenu);

  const members = chat.memberIds.filter((id) => id !== ME_ID).map(getUser);
  const onlineCount = members.filter((u) => u.online).length;
  const other = chat.type === 'direct' ? members[0] : undefined;
  const isGroup = chat.type === 'group';
  const isSaved = chat.type === 'saved';
  const isChannel = chat.type === 'channel';
  const owner = isChannelOwner(chat);
  const leaveLabel = isChannel ? (owner ? t.chat.menuDeleteChannel : t.chat.menuLeaveChannel) : isGroup ? t.chat.menuLeave : t.chat.menuDelete;
  const leaveText = isChannel
    ? owner
      ? t.chat.deleteChannelText(chat.name)
      : t.chat.leaveChannelText(chat.name)
    : isGroup
      ? t.chat.leaveText(chat.name)
      : t.chat.deleteText(chat.name);

  const subtitle = typingUserId
    ? t.chat.typing(getUser(typingUserId).firstName)
    : isSaved
      ? t.chat.savedSubtitle
      : isChannel
        ? t.chat.subscribers(subscriberCount(chat))
        : isGroup
        ? t.chat.members(chat.memberIds.length, onlineCount)
        : other?.online
          ? t.common.online
          : t.common.offline;

  const act = (fn: () => void) => () => {
    closeMenu();
    fn();
  };

  return (
    <header className="flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-5">
      {showBack && (
        <IconButton label={t.chat.back} onClick={onBack}>
          <ArrowLeft size={20} />
        </IconButton>
      )}

      <button
        type="button"
        onClick={() => setDialog('info')}
        aria-label={`${chat.name}. ${t.chat.openInfo}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-1.5 py-1 text-left transition-colors duration-150 hover:bg-field/50"
      >
        <ChatAvatar chat={chat} size={42} dotRingClass="ring-panel" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-text">{chat.name}</span>
          <span
            className={`block truncate text-xs ${typingUserId || other?.online ? 'text-accent-soft' : 'text-muted'}`}
            aria-live="polite"
          >
            {subtitle}
          </span>
        </span>
      </button>

      <IconButton label={t.chat.search} aria-pressed={searchOpen} onClick={onToggleSearch} className={searchOpen ? 'bg-field text-text' : ''}>
        <Search size={19} />
      </IconButton>

      <div ref={menuRef} className="relative">
        <IconButton label={t.chat.more} aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
          <MoreVertical size={19} />
        </IconButton>
        {menuOpen && (
          <div role="menu" className="absolute top-full right-0 z-20 mt-1 w-60 rounded-xl bg-elevated p-1.5 shadow-xl shadow-black/30 animate-pop-in">
            <MenuItem icon={<Info size={16} />} label={t.chat.menuInfo} autoFocus onClick={act(() => setDialog('info'))} />
            {!isSaved && (
              <MenuItem
                icon={chat.muted ? <Bell size={16} /> : <BellOff size={16} />}
                label={chat.muted ? t.chat.menuUnmute : t.chat.menuMute}
                onClick={act(() => toggleMute(chat.id))}
              />
            )}
            <MenuItem
              icon={chat.pinned ? <PinOff size={16} /> : <Pin size={16} />}
              label={chat.pinned ? t.chat.menuUnpin : t.chat.menuPin}
              onClick={act(() => togglePin(chat.id))}
            />
            {(!isChannel || owner) && <MenuItem icon={<Eraser size={16} />} label={t.chat.menuClear} onClick={act(() => setDialog('clear'))} />}
            {!isSaved && (
              <MenuItem
                icon={(isGroup || isChannel) && !owner ? <LogOut size={16} /> : <Trash2 size={16} />}
                label={leaveLabel}
                danger
                onClick={act(() => setDialog('leave'))}
              />
            )}
          </div>
        )}
      </div>

      {dialog === 'info' && <ChatInfoModal chat={chat} onClose={() => setDialog(null)} />}
      {dialog === 'clear' && (
        <ConfirmDialog
          title={t.chat.clearTitle}
          text={t.chat.clearText}
          confirmLabel={t.chat.clearConfirm}
          onConfirm={() => clearChat(chat.id)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'leave' && (
        <ConfirmDialog
          title={leaveLabel}
          text={leaveText}
          confirmLabel={(isGroup || isChannel) && !owner ? t.chat.leaveConfirm : t.chat.deleteConfirm}
          onConfirm={() => leaveChat(chat.id)}
          onClose={() => setDialog(null)}
        />
      )}
    </header>
  );
}

function MenuItem({ icon, label, onClick, danger, autoFocus }: { icon: ReactNode; label: string; onClick: () => void; danger?: boolean; autoFocus?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      autoFocus={autoFocus}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-field-hover ${danger ? 'text-danger' : 'text-text'}`}
    >
      {icon}
      {label}
    </button>
  );
}
