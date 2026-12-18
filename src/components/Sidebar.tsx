import { useCallback, useRef, useState } from 'react';
import { Check, ChevronDown, Megaphone, Menu, MessageSquarePlus, SquarePen, UserPlus, UsersRound } from 'lucide-react';
import type { ChatFilter } from '../types';
import { useChatStore } from '../store/useChatStore';
import { useDismiss } from '../hooks/useDismiss';
import { t } from '../locales';
import { SearchInput } from './SearchInput';
import { GlobalSearch } from './GlobalSearch';
import { StoriesRow } from './StoriesRow';
import { ChatList } from './ChatList';
import { MainMenu, type MenuAction } from './MainMenu';
import { ContactsModal } from './ContactsModal';
import { NewGroupModal } from './NewGroupModal';
import { NewChannelModal } from './NewChannelModal';
import { AddContactModal } from './AddContactModal';
import { SettingsView, type SettingsPage } from './settings/SettingsView';
import { IconButton } from './ui/IconButton';
import { Tooltip } from './ui/Tooltip';

interface SidebarProps {
  /** Chat ochilganda (mobil rejimda suhbat ekraniga o'tish uchun) */
  onChatOpened: () => void;
}

const FILTERS: ChatFilter[] = ['all', 'unread', 'groups', 'channels'];
type ModalKind = 'contacts' | 'newGroup' | 'newChannel' | 'addContact';
type View = { kind: 'chats' } | { kind: 'settings'; page: SettingsPage };

export function Sidebar({ onChatOpened }: SidebarProps) {
  const [view, setView] = useState<View>({ kind: 'chats' });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const newRef = useRef<HTMLDivElement>(null);
  const selectChat = useChatStore((s) => s.selectChat);
  const openDirectChat = useChatStore((s) => s.openDirectChat);
  const openSavedChat = useChatStore((s) => s.openSavedChat);

  const closeFilter = useCallback(() => setFilterOpen(false), []);
  useDismiss(filterRef, filterOpen, closeFilter);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeNew = useCallback(() => setNewOpen(false), []);
  useDismiss(newRef, newOpen, closeNew);

  const openChatWith = (userId: string) => {
    openDirectChat(userId);
    setModal(null);
    onChatOpened();
  };

  const handleSelect = useCallback(
    (chatId: string) => {
      selectChat(chatId);
      onChatOpened();
    },
    [selectChat, onChatOpened],
  );

  const onMenuAction = (action: MenuAction) => {
    setMenuOpen(false);
    switch (action) {
      case 'profile':
        setView({ kind: 'settings', page: 'profile' });
        break;
      case 'settings':
        setView({ kind: 'settings', page: 'main' });
        break;
      case 'saved':
        openSavedChat();
        onChatOpened();
        break;
      default:
        setModal(action);
    }
  };

  if (view.kind === 'settings') {
    return <SettingsView initialPage={view.page} onClose={() => setView({ kind: 'chats' })} />;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 px-3 pt-3">
        <IconButton label={t.menu.open} onClick={() => setMenuOpen(true)} aria-haspopup="dialog" size="lg">
          <Menu size={22} />
        </IconButton>
        <div className="min-w-0 flex-1">
          <SearchInput value={query} onChange={setQuery} />
        </div>
      </div>

      {!query && <StoriesRow />}

      <div className={`flex items-center justify-between px-3 pb-2 ${query ? 'pt-3' : ''}`}>
        <div ref={filterRef} className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={filterOpen}
            aria-label={`${t.sidebar.filterLabel}: ${t.sidebar.filters[filter]}`}
            className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-sm font-medium text-muted transition-colors duration-150 hover:text-text"
          >
            {t.sidebar.messages}
            {filter !== 'all' && <span className="text-accent-soft">· {t.sidebar.filters[filter]}</span>}
            <ChevronDown size={16} className={`transition-transform duration-150 ${filterOpen ? 'rotate-180' : ''}`} />
          </button>
          {filterOpen && (
            <div
              role="menu"
              className="absolute top-full left-0 z-20 mt-1 w-48 rounded-xl bg-elevated p-1.5 shadow-xl shadow-black/30 animate-pop-in"
            >
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="menuitemradio"
                  aria-checked={filter === f}
                  autoFocus={filter === f}
                  onClick={() => {
                    setFilter(f);
                    setFilterOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-text transition-colors duration-150 hover:bg-field-hover"
                >
                  {t.sidebar.filters[f]}
                  {filter === f && <Check size={16} className="text-accent-soft" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <div ref={newRef} className="relative">
          <Tooltip text={t.sidebar.newChat}>
            <IconButton
              label={t.sidebar.newMenu}
              size="sm"
              aria-haspopup="menu"
              aria-expanded={newOpen}
              onClick={() => setNewOpen((o) => !o)}
            >
              <SquarePen size={17} />
            </IconButton>
          </Tooltip>
          {newOpen && (
            <div
              role="menu"
              className="absolute top-full right-0 z-20 mt-1 w-56 rounded-xl bg-elevated p-1.5 shadow-xl shadow-black/30 animate-pop-in"
            >
              {(
                [
                  ['contacts', t.sidebar.newMessage, <MessageSquarePlus size={17} key="m" />],
                  ['newGroup', t.menu.newGroup, <UsersRound size={17} key="g" />],
                  ['newChannel', t.menu.newChannel, <Megaphone size={17} key="c" />],
                  ['addContact', t.menu.addContact, <UserPlus size={17} key="a" />],
                ] as const
              ).map(([kind, label, icon], i) => (
                <button
                  key={kind}
                  type="button"
                  role="menuitem"
                  autoFocus={i === 0}
                  onClick={() => {
                    setNewOpen(false);
                    setModal(kind);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-text transition-colors duration-150 hover:bg-field-hover"
                >
                  <span className="text-muted">{icon}</span>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <ChatList
        query={query}
        filter={filter}
        onSelect={handleSelect}
        extra={
          query.trim() ? (
            <GlobalSearch
              query={query}
              onOpened={() => {
                setQuery('');
                onChatOpened();
              }}
            />
          ) : null
        }
      />

      {menuOpen && <MainMenu onClose={closeMenu} onAction={onMenuAction} />}
      {modal === 'contacts' && (
        <ContactsModal onClose={() => setModal(null)} onSelect={openChatWith} onAddContact={() => setModal('addContact')} />
      )}
      {modal === 'addContact' && <AddContactModal onClose={() => setModal(null)} onAdded={openChatWith} />}
      {modal === 'newChannel' && (
        <NewChannelModal
          onClose={() => setModal(null)}
          onCreated={() => {
            setModal(null);
            onChatOpened();
          }}
        />
      )}
      {modal === 'newGroup' && (
        <NewGroupModal
          onClose={() => setModal(null)}
          onCreated={() => {
            setModal(null);
            onChatOpened();
          }}
        />
      )}
    </div>
  );
}
