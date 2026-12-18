import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { t } from '../../locales';
import { IconButton } from '../ui/IconButton';

export function SettingsLayout({ title, onBack, children, action }: { title: string; onBack: () => void; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col animate-slide-in-left">
      <div className="flex items-center gap-2 px-3 pt-3 pb-2">
        <IconButton label={t.common.back} onClick={onBack}>
          <ArrowLeft size={20} />
        </IconButton>
        <h2 className="flex-1 truncate text-base font-semibold text-text">{title}</h2>
        {action}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">{children}</div>
    </div>
  );
}

export function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      {title && <h3 className="mb-1 px-3 text-xs font-semibold tracking-wide text-accent-soft uppercase">{title}</h3>}
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}

export function SettingsRow({
  icon,
  label,
  value,
  onClick,
  danger,
  iconBg = '#7C6FE6',
}: {
  icon: ReactNode;
  label: string;
  value?: string;
  onClick?: () => void;
  danger?: boolean;
  iconBg?: string;
}) {
  const content = (
    <>
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
        style={{ background: danger ? '#E5484D' : iconBg }}
        aria-hidden
      >
        {icon}
      </span>
      <span className={`min-w-0 flex-1 truncate text-sm ${danger ? 'text-danger' : 'text-text'}`}>{label}</span>
      {value && <span className="shrink-0 text-sm text-muted">{value}</span>}
    </>
  );
  const cls = 'flex w-full items-center gap-3.5 rounded-xl px-3 py-2.5 text-left';
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition-colors duration-150 hover:bg-field`}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}
