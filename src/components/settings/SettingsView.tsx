import { useState } from 'react';
import { SettingsMain } from './SettingsMain';
import { EditProfile } from './EditProfile';
import { NotificationSettings } from './NotificationSettings';
import { PrivacySettings } from './PrivacySettings';
import { ChatSettings } from './ChatSettings';
import { DataSettings } from './DataSettings';

export type SettingsPage = 'main' | 'profile' | 'notifications' | 'privacy' | 'chat' | 'data';

/** Chap ustunda ochiladigan Sozlamalar bo'limi (Telegram uslubida) */
export function SettingsView({ initialPage = 'main', onClose }: { initialPage?: SettingsPage; onClose: () => void }) {
  const [page, setPage] = useState<SettingsPage>(initialPage);
  // Profilga to'g'ridan-to'g'ri kirilgan bo'lsa, orqaga — chatlar ro'yxatiga
  const back = () => (page === 'main' || page === initialPage ? onClose() : setPage('main'));

  switch (page) {
    case 'profile':
      return <EditProfile onBack={back} />;
    case 'notifications':
      return <NotificationSettings onBack={back} />;
    case 'privacy':
      return <PrivacySettings onBack={back} />;
    case 'chat':
      return <ChatSettings onBack={back} />;
    case 'data':
      return <DataSettings onBack={back} />;
    default:
      return <SettingsMain onBack={onClose} onOpen={setPage} />;
  }
}
