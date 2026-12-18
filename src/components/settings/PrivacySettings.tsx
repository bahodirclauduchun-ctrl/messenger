import { useId } from 'react';
import type { LastSeenVisibility, Settings } from '../../types';
import { useChatStore } from '../../store/useChatStore';
import { t } from '../../locales';
import { SettingsGroup, SettingsLayout } from './SettingsLayout';

const OPTIONS: LastSeenVisibility[] = ['all', 'contacts', 'nobody'];

function RadioGroup({ title, value, onChange }: { title: string; value: LastSeenVisibility; onChange: (v: LastSeenVisibility) => void }) {
  const name = useId();
  return (
    <SettingsGroup title={title}>
      <div role="radiogroup" aria-label={`${title}: ${t.settings.whoCanSee}`}>
        {OPTIONS.map((o) => (
          <label key={o} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-150 hover:bg-field">
            <input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} className="peer sr-only" />
            <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-subtle transition-colors duration-150 peer-checked:border-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent-soft">
              <span className={`h-2.5 w-2.5 rounded-full bg-accent transition-transform duration-150 ${value === o ? 'scale-100' : 'scale-0'}`} />
            </span>
            <span className="text-sm text-text">{t.settings.visibility[o]}</span>
          </label>
        ))}
      </div>
    </SettingsGroup>
  );
}

export function PrivacySettings({ onBack }: { onBack: () => void }) {
  const settings = useChatStore((s) => s.settings);
  const update = useChatStore((s) => s.updateSettings);
  const set = (key: keyof Settings) => (v: LastSeenVisibility) => update({ [key]: v });
  return (
    <SettingsLayout title={t.settings.privacy} onBack={onBack}>
      <RadioGroup title={t.settings.lastSeen} value={settings.lastSeen} onChange={set('lastSeen')} />
      <RadioGroup title={t.settings.phoneVisibility} value={settings.phoneVisibility} onChange={set('phoneVisibility')} />
      <RadioGroup title={t.settings.photoVisibility} value={settings.profilePhotoVisibility} onChange={set('profilePhotoVisibility')} />
    </SettingsLayout>
  );
}
