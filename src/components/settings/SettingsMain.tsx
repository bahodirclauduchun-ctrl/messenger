import { useState } from 'react';
import { Bell, Database, Globe, Lock, LogOut, MessageSquare, UserPen } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import { signOut } from '../../lib/auth';
import { useMe } from '../../hooks/useUser';
import { formatFullPhone } from '../../data/countries';
import { t } from '../../locales';
import { Avatar } from '../Avatar';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { SettingsGroup, SettingsLayout, SettingsRow } from './SettingsLayout';
import type { SettingsPage } from './SettingsView';

export function SettingsMain({ onBack, onOpen }: { onBack: () => void; onOpen: (page: SettingsPage) => void }) {
  const profile = useChatStore((s) => s.profile);
  const logout = useChatStore((s) => s.logout);
  const me = useMe();
  const [confirm, setConfirm] = useState(false);

  return (
    <SettingsLayout title={t.settings.title} onBack={onBack}>
      <button
        type="button"
        onClick={() => onOpen('profile')}
        className="flex w-full flex-col items-center gap-3 rounded-2xl px-3 pt-4 pb-5 text-center transition-colors duration-150 hover:bg-field/50"
      >
        <Avatar name={me.name} src={me.avatar} color={me.color} size={96} decorative />
        <span>
          <span className="block text-lg font-semibold text-text">{me.name}</span>
          {profile && <span className="block text-sm text-muted">{formatFullPhone(profile.country, profile.phone)}</span>}
          {profile?.username && <span className="block text-sm text-accent-soft">@{profile.username}</span>}
        </span>
      </button>

      <SettingsGroup>
        <SettingsRow icon={<UserPen size={18} />} label={t.settings.editProfile} onClick={() => onOpen('profile')} />
        <SettingsRow icon={<Bell size={18} />} iconBg="#E5484D" label={t.settings.notifications} onClick={() => onOpen('notifications')} />
        <SettingsRow icon={<Lock size={18} />} iconBg="#3DBE8B" label={t.settings.privacy} onClick={() => onOpen('privacy')} />
        <SettingsRow icon={<MessageSquare size={18} />} iconBg="#4FB3D9" label={t.settings.chat} onClick={() => onOpen('chat')} />
        <SettingsRow icon={<Database size={18} />} iconBg="#E5A15A" label={t.settings.data} onClick={() => onOpen('data')} />
        <SettingsRow icon={<Globe size={18} />} iconBg="#9C7CE6" label={t.settings.language} value={t.settings.languageValue} />
      </SettingsGroup>

      <SettingsGroup>
        <SettingsRow icon={<LogOut size={18} />} label={t.menu.logout} danger onClick={() => setConfirm(true)} />
      </SettingsGroup>

      <p className="mt-6 text-center text-xs text-subtle">{t.menu.version}</p>

      {confirm && (
        <ConfirmDialog
          title={t.menu.logoutTitle}
          text={t.menu.logoutText}
          confirmLabel={t.menu.logout}
          onConfirm={() => void signOut().finally(logout)}
          onClose={() => setConfirm(false)}
        />
      )}
    </SettingsLayout>
  );
}
