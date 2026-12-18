import { useChatStore } from '../../store/useChatStore';
import { t } from '../../locales';
import { Toggle } from '../ui/Field';
import { SettingsGroup, SettingsLayout } from './SettingsLayout';

export function ChatSettings({ onBack }: { onBack: () => void }) {
  const settings = useChatStore((s) => s.settings);
  const update = useChatStore((s) => s.updateSettings);
  return (
    <SettingsLayout title={t.settings.chat} onBack={onBack}>
      <SettingsGroup title={t.settings.fontSize}>
        <div className="space-y-4 px-3 py-2">
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">A</span>
            <input
              type="range"
              min={12}
              max={20}
              step={1}
              value={settings.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) })}
              aria-label={t.settings.fontSize}
              aria-valuetext={`${settings.fontSize}px`}
              className="h-1.5 flex-1 cursor-pointer accent-accent"
            />
            <span className="text-lg text-muted">A</span>
            <span className="w-10 text-right text-sm tabular-nums text-text">{settings.fontSize}</span>
          </div>
          <div className="space-y-2 rounded-2xl bg-app p-4">
            <div className="w-fit max-w-[85%] rounded-xl rounded-tl-md bg-field px-3.5 py-2 text-text" style={{ fontSize: settings.fontSize }}>
              {t.settings.fontPreview}
            </div>
            <div className="ml-auto w-fit max-w-[85%] rounded-xl rounded-tr-md bg-accent px-3.5 py-2 text-white" style={{ fontSize: settings.fontSize }}>
              Zo‘r! 👍
            </div>
          </div>
        </div>
      </SettingsGroup>
      <SettingsGroup>
        <Toggle label={t.settings.enterToSend} hint={t.settings.enterToSendHint} checked={settings.enterToSend} onChange={(v) => update({ enterToSend: v })} />
      </SettingsGroup>
    </SettingsLayout>
  );
}
