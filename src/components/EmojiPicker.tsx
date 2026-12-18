import { useEffect, useRef } from 'react';
import { useDismiss } from '../hooks/useDismiss';
import { t } from '../locales';

const EMOJIS = [
  '😀', '😁', '😂', '🤣', '😊', '😍', '🥰', '😘',
  '😎', '🤩', '🥳', '😇', '🤔', '🙄', '😴', '😅',
  '😢', '😭', '😡', '😱', '🤗', '🤝', '🙏', '👏',
  '👍', '👎', '👌', '✌️', '💪', '🙌', '👋', '❤️',
  '💜', '🔥', '✨', '🎉', '🎁', '☕', '🍕', '🌍',
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPicker({ onSelect, onClose }: EmojiPickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, true, onClose);

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={t.input.emojiPicker}
      className="absolute right-0 bottom-full z-20 mb-2 grid w-[296px] grid-cols-8 gap-0.5 rounded-2xl bg-elevated p-2 shadow-xl shadow-black/40 animate-pop-in"
    >
      {EMOJIS.map((e) => (
        <button
          key={e}
          type="button"
          onClick={() => onSelect(e)}
          aria-label={e}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-transform duration-150 hover:scale-110 hover:bg-field-hover"
        >
          {e}
        </button>
      ))}
    </div>
  );
}
