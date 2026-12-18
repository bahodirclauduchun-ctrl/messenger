import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, Copy, Pencil, Reply, Trash2 } from 'lucide-react';
import type { Message } from '../types';
import { useChatStore } from '../store/useChatStore';
import { useDismiss } from '../hooks/useDismiss';
import { ME_ID } from '../data/users';
import { t } from '../locales';
import { QUICK_REACTIONS } from './MessageBubble';
import { canPost } from '../lib/chat';

interface MessageContextMenuProps {
  message: Message;
  x: number;
  y: number;
  onClose: () => void;
}

/** O'ng tugma / uzoq bosish / "⋯" orqali ochiladigan xabar menyusi */
export function MessageContextMenu({ message, x, y, onClose }: MessageContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const setComposer = useChatStore((s) => s.setComposer);
  const deleteMessage = useChatStore((s) => s.deleteMessage);
  const saveToSaved = useChatStore((s) => s.saveToSaved);
  const toggleReaction = useChatStore((s) => s.toggleReaction);
  const pushToast = useChatStore((s) => s.pushToast);
  const chat = useChatStore((s) => s.chats.find((c) => c.id === message.chatId));
  // Obuna bo'lingan kanalda faqat o'qish: javob, tahrir va o'chirish yo'q
  const writable = chat ? canPost(chat) : true;
  useDismiss(ref, true, onClose);

  // Ekrandan chiqib ketmasligi uchun joylashuvni moslash
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    setPos({
      left: Math.min(Math.max(8, x), window.innerWidth - width - 8),
      top: Math.min(Math.max(8, y), window.innerHeight - height - 8),
    });
    el.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
  }, [x, y]);

  const isMine = message.senderId === ME_ID;
  const canEdit = isMine && writable && !!message.text && (message.type === 'text' || chat?.type === 'channel');
  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };

  const items = [
    writable && chat?.type !== 'channel' && { key: 'reply', label: t.messageMenu.reply, icon: <Reply size={17} />, onClick: () => setComposer({ chatId: message.chatId, messageId: message.id, kind: 'reply' }) },
    message.text && {
      key: 'copy',
      label: t.messageMenu.copy,
      icon: <Copy size={17} />,
      onClick: () => {
        navigator.clipboard?.writeText(message.text ?? '').catch(() => undefined);
        pushToast({ title: t.messageMenu.copied, text: message.text!.slice(0, 60) });
      },
    },
    canEdit && { key: 'edit', label: t.messageMenu.edit, icon: <Pencil size={17} />, onClick: () => setComposer({ chatId: message.chatId, messageId: message.id, kind: 'edit' }) },
    chat?.type !== 'saved' && {
      key: 'save',
      label: t.messageMenu.save,
      icon: <Bookmark size={17} />,
      onClick: () => {
        saveToSaved(message.chatId, message.id);
        pushToast({ title: t.menu.saved, text: t.messageMenu.savedToast });
      },
    },
    writable && { key: 'delete', label: t.messageMenu.delete, icon: <Trash2 size={17} />, onClick: () => deleteMessage(message.chatId, message.id), danger: true },
  ].filter(Boolean) as { key: string; label: string; icon: ReactNode; onClick: () => void; danger?: boolean }[];

  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label={t.messageMenu.label}
      style={{ left: pos.left, top: pos.top }}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const list = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
        const i = list.indexOf(document.activeElement as HTMLButtonElement);
        list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
      }}
      className="fixed z-[65] w-56 rounded-xl bg-elevated p-1.5 shadow-2xl shadow-black/50 animate-pop-in"
    >
      <div className="mb-1 flex justify-between rounded-lg bg-field/60 px-1 py-1">
        {QUICK_REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={run(() => toggleReaction(message.chatId, message.id, emoji))}
            aria-label={t.reactions.add(emoji)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-lg transition-transform duration-150 hover:scale-125"
          >
            {emoji}
          </button>
        ))}
      </div>
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          role="menuitem"
          onClick={run(it.onClick)}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-field-hover ${it.danger ? 'text-danger' : 'text-text'}`}
        >
          {it.icon}
          {it.label}
        </button>
      ))}
    </div>,
    document.body,
  );
}
