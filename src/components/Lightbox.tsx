import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { t } from '../locales';

export function Lightbox() {
  const lightbox = useChatStore((s) => s.lightbox);
  const close = useChatStore((s) => s.closeLightbox);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!lightbox) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        e.preventDefault();
        if (e.key === 'Escape') close();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [lightbox, close]);

  if (!lightbox) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.lightbox.label}
      onClick={close}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm animate-fade-in sm:p-10"
    >
      <button
        ref={closeRef}
        type="button"
        onClick={close}
        aria-label={t.lightbox.close}
        className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-colors duration-150 hover:bg-white/20"
      >
        <X size={22} />
      </button>
      <img
        src={lightbox.src}
        alt={lightbox.alt}
        onClick={(e) => e.stopPropagation()}
        className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl animate-pop-in"
      />
    </div>,
    document.body,
  );
}
