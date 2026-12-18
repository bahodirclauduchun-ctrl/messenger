import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useAllUsers } from '../hooks/useAllUsers';
import { t } from '../locales';
import { Avatar } from './Avatar';
import { Modal } from './ui/Modal';
import { SearchInput } from './SearchInput';

export function ContactsModal({
  onClose,
  onSelect,
  onAddContact,
  title = t.sidebar.contactsTitle,
}: {
  onClose: () => void;
  onSelect: (userId: string) => void;
  onAddContact?: () => void;
  title?: string;
}) {
  const [query, setQuery] = useState('');
  const allUsers = useAllUsers();
  const list = allUsers
    .filter((u) => u.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));

  return (
    <Modal title={title} onClose={onClose}>
      <div className="mb-3">
        <SearchInput value={query} onChange={setQuery} autoFocus />
      </div>
      {onAddContact && (
        <button
          type="button"
          onClick={onAddContact}
          className="mb-2 flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm font-medium text-accent-soft transition-colors duration-150 hover:bg-field"
        >
          <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-accent/15">
            <UserPlus size={19} aria-hidden />
          </span>
          {t.menu.addContact}
        </button>
      )}
      <ul className="space-y-1">
        {list.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              onClick={() => onSelect(u.id)}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors duration-150 hover:bg-field"
            >
              <Avatar name={u.name} src={u.avatar} color={u.color} size={42} online={u.online} dotRingClass="ring-panel" decorative />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-text">{u.name}</span>
                <span className={`block text-xs ${u.online ? 'text-accent-soft' : 'text-subtle'}`}>
                  {u.online ? t.common.online : t.common.offline}
                </span>
              </span>
            </button>
          </li>
        ))}
        {list.length === 0 && (
          <li className="px-4 py-6 text-center text-sm leading-relaxed text-subtle">{allUsers.length ? t.chat.noResults : t.contacts.empty}</li>
        )}
      </ul>
    </Modal>
  );
}
