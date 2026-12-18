import { X } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { t } from '../locales';
import { Avatar } from './Avatar';

/** Ekran burchagidagi bildirishnoma xabarchalari */
export function Toaster({ onOpenChat }: { onOpenChat: (chatId: string) => void }) {
  const toasts = useChatStore((s) => s.toasts);
  const dismiss = useChatStore((s) => s.dismissToast);

  return (
    <div aria-live="polite" className="pointer-events-none fixed top-20 right-4 z-[80] flex w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-elevated p-3 shadow-2xl shadow-black/40 animate-slide-in">
          <button
            type="button"
            disabled={!toast.chatId}
            onClick={() => {
              if (toast.chatId) onOpenChat(toast.chatId);
              dismiss(toast.id);
            }}
            aria-label={toast.chatId ? `${t.toast.open}: ${toast.title}` : undefined}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            {toast.chatId && <Avatar name={toast.title} src={toast.avatar} color={toast.color} size={40} decorative />}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-text">{toast.title}</span>
              <span className="block truncate text-xs text-muted">{toast.text}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label={t.toast.dismiss}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-field-hover hover:text-text"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
