import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, LogOut, Megaphone, Settings, UserPlus, UserRound, Users, UsersRound } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { signOut } from '../lib/auth';
import { useMe } from '../hooks/useUser';
import { formatFullPhone } from '../data/countries';
import { t } from '../locales';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ui/ConfirmDialog';

export type MenuAction = 'profile' | 'addContact' | 'newGroup' | 'newChannel' | 'contacts' | 'saved' | 'settings';

interface MainMenuProps {
  onClose: () => void;
  onAction: (action: MenuAction) => void;
}

/** Telegram uslubidagi chap tomondan chiquvchi asosiy menyu */
export function MainMenu({ onClose, onAction }: MainMenuProps) {
  const profile = useChatStore((s) => s.profile);
  const logout = useChatStore((s) => s.logout);
  const me = useMe();
  const [confirm, setConfirm] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !confirm && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose, confirm]);

  const items: { action: MenuAction; label: string; icon: ReactNode }[] = [
    { action: 'profile', label: t.menu.myProfile, icon: <UserRound size={20} /> },
    { action: 'addContact', label: t.menu.addContact, icon: <UserPlus size={20} /> },
    { action: 'newGroup', label: t.menu.newGroup, icon: <UsersRound size={20} /> },
    { action: 'newChannel', label: t.menu.newChannel, icon: <Megaphone size={20} /> },
    { action: 'contacts', label: t.menu.contacts, icon: <Users size={20} /> },
    { action: 'saved', label: t.menu.saved, icon: <Bookmark size={20} /> },
    { action: 'settings', label: t.menu.settings, icon: <Settings size={20} /> },
  ];

  return createPortal(
    <div className="fixed inset-0 z-50" role="presentation">
      <div className="absolute inset-0 bg-black/50 animate-fade-in" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.menu.open}
        className="absolute inset-y-0 left-0 flex w-[300px] max-w-[85vw] flex-col bg-panel shadow-2xl shadow-black/50 animate-slide-in-left"
      >
        <button
          type="button"
          onClick={() => onAction('profile')}
          className="flex flex-col items-start gap-3 bg-linear-to-br from-accent/35 to-transparent px-5 pt-6 pb-5 text-left transition-colors duration-150 hover:from-accent/45"
        >
          <Avatar name={me.name} src={me.avatar} color={me.color} size={64} decorative />
          <span className="min-w-0">
            <span className="block truncate text-base font-semibold text-text">{me.name}</span>
            {profile && <span className="block text-sm text-muted">{formatFullPhone(profile.country, profile.phone)}</span>}
          </span>
        </button>

        <nav className="flex-1 overflow-y-auto p-2">
          {items.map((it) => (
            <button
              key={it.action}
              type="button"
              onClick={() => onAction(it.action)}
              className="flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left text-sm text-text transition-colors duration-150 hover:bg-field"
            >
              <span className="text-muted">{it.icon}</span>
              {it.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setConfirm(true)}
            className="mt-2 flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left text-sm text-danger transition-colors duration-150 hover:bg-danger/10"
          >
            <LogOut size={20} />
            {t.menu.logout}
          </button>
        </nav>
        <p className="px-5 pb-4 text-xs text-subtle">{t.menu.version}</p>
      </div>

      {confirm && (
        <ConfirmDialog
          title={t.menu.logoutTitle}
          text={t.menu.logoutText}
          confirmLabel={t.menu.logout}
          onConfirm={() => void signOut().finally(logout)}
          onClose={() => setConfirm(false)}
        />
      )}
    </div>,
    document.body,
  );
}
