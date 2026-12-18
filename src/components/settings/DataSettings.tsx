import { useState } from 'react';
import { Cloud, Trash2, UserX } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import { t } from '../../locales';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { SettingsGroup, SettingsLayout, SettingsRow } from './SettingsLayout';

export function DataSettings({ onBack }: { onBack: () => void }) {
  const clearAllHistory = useChatStore((s) => s.clearAllHistory);
  const deleteAccount = useChatStore((s) => s.deleteAccount);
  const pushToast = useChatStore((s) => s.pushToast);
  const [dialog, setDialog] = useState<'clear' | 'delete' | null>(null);

  return (
    <SettingsLayout title={t.settings.data} onBack={onBack}>
      <SettingsGroup title={t.settings.storage}>
        <SettingsRow icon={<Cloud size={18} />} iconBg="#4FB3D9" label={t.settings.cloud} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow icon={<Trash2 size={18} />} label={t.settings.clearHistory} danger onClick={() => setDialog('clear')} />
        <SettingsRow icon={<UserX size={18} />} label={t.settings.deleteAccount} danger onClick={() => setDialog('delete')} />
      </SettingsGroup>

      {dialog === 'clear' && (
        <ConfirmDialog
          title={t.settings.clearHistory}
          text={t.settings.clearHistoryText}
          confirmLabel={t.settings.clearConfirm}
          onConfirm={clearAllHistory}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          title={t.settings.deleteAccount}
          text={t.settings.deleteAccountText}
          confirmLabel={t.settings.deleteConfirm}
          onConfirm={() =>
            void deleteAccount().then((err) => err && pushToast({ title: t.toast.error, text: err }))
          }
          onClose={() => setDialog(null)}
        />
      )}
    </SettingsLayout>
  );
}
