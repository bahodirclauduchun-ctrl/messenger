import { useState } from 'react';
import { Bell, BellOff, X } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { canPost } from '../lib/chat';
import type { Chat } from '../types';
import { t } from '../locales';
import { ChatHeader } from './ChatHeader';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { SearchInput } from './SearchInput';
import { IconButton } from './ui/IconButton';

interface ChatWindowProps {
  chat: Chat;
  showBack: boolean;
  onBack: () => void;
}

export function ChatWindow({ chat, showBack, onBack }: ChatWindowProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery('');
  };

  return (
    <section aria-label={chat.name} className="flex h-full min-h-0 flex-col bg-panel">
      <ChatHeader
        chat={chat}
        showBack={showBack}
        onBack={onBack}
        searchOpen={searchOpen}
        onToggleSearch={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
      />
      {searchOpen && (
        <div className="flex items-center gap-2 px-4 pb-2 animate-fade-in sm:px-6">
          <div className="flex-1">
            <SearchInput value={query} onChange={setQuery} placeholder={t.chat.searchPlaceholder} label={t.chat.search} autoFocus />
          </div>
          <IconButton label={t.chat.closeSearch} onClick={closeSearch}>
            <X size={18} />
          </IconButton>
        </div>
      )}
      <MessageList chat={chat} query={query} />
      {canPost(chat) ? (
        <MessageInput chatId={chat.id} placeholder={chat.type === 'channel' ? t.chat.channelPlaceholder : undefined} />
      ) : (
        <SubscriberFooter chat={chat} />
      )}
    </section>
  );
}

/** Obuna bo'lingan kanalda yozish maydoni o'rniga — ovozni boshqarish tugmasi */
function SubscriberFooter({ chat }: { chat: Chat }) {
  const toggleMute = useChatStore((s) => s.toggleMute);
  return (
    <div className="px-4 pt-2 pb-4 sm:px-6 sm:pb-5">
      <button
        type="button"
        onClick={() => toggleMute(chat.id)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-field text-sm font-semibold text-accent-soft transition-colors duration-150 hover:bg-field-hover"
      >
        {chat.muted ? <Bell size={18} aria-hidden /> : <BellOff size={18} aria-hidden />}
        {chat.muted ? t.chat.menuUnmute : t.chat.menuMute}
      </button>
    </div>
  );
}
