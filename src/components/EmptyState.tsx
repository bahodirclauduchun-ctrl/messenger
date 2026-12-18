import { MessageCircle } from 'lucide-react';
import { t } from '../locales';

export function EmptyState() {
  return (
    <section className="flex h-full flex-col items-center justify-center gap-4 bg-panel px-6 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-accent/15 text-accent-soft">
        <MessageCircle size={36} aria-hidden />
      </div>
      <h2 className="text-base font-semibold text-text">{t.chat.emptyTitle}</h2>
      <p className="max-w-xs text-sm text-muted">{t.chat.emptyText}</p>
    </section>
  );
}
