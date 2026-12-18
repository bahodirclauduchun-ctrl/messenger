import { useChatStore } from '../../store/useChatStore';
import { t } from '../../locales';
import { Toggle } from '../ui/Field';
import { SettingsGroup, SettingsLayout } from './SettingsLayout';

export function NotificationSettings({ onBack }: { onBack: () => void }) {
  const settings = useChatStore((s) => s.settings);
  const update = useChatStore((s) => s.updateSettings);
  return (
    <SettingsLayout title={t.settings.notifications} onBack={onBack}>
      <SettingsGroup>
        <Toggle label={t.settings.notificationsOn} hint={t.settings.notificationsHint} checked={settings.notifications} onChange={(v) => update({ notifications: v })} />
        <Toggle label={t.settings.sound} hint={t.settings.soundHint} checked={settings.sound} onChange={(v) => update({ sound: v })} />
        <Toggle label={t.settings.preview} hint={t.settings.previewHint} checked={settings.messagePreview} onChange={(v) => update({ messagePreview: v })} />
      </SettingsGroup>
    </SettingsLayout>
  );
}
