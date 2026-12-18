import { useRef, type ChangeEvent } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { compressImage } from '../../lib/image';
import { t } from '../../locales';
import { Avatar } from '../Avatar';

interface AvatarPickerProps {
  name: string;
  value: string;
  onChange: (dataUrl: string) => void;
  onRemove?: () => void;
  size?: number;
}

/** Bosilganda rasm tanlash oynasi ochiladi; rasm kichraytirilib data URL ko'rinishida qaytariladi */
export function AvatarPicker({ name, value, onChange, onRemove, size = 104 }: AvatarPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    try {
      onChange(await compressImage(file, 400, 0.85));
    } catch {
      /* rasm o'qilmadi */
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label={value ? t.avatarPicker.change : t.avatarPicker.choose}
        className="group relative rounded-full"
        style={{ width: size, height: size }}
      >
        {value ? (
          <Avatar name={name || '?'} src={value} size={size} decorative />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-full bg-accent text-white">
            <Camera size={Math.round(size * 0.32)} aria-hidden />
          </span>
        )}
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Camera size={Math.round(size * 0.28)} aria-hidden />
        </span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={onFile} tabIndex={-1} />
      {value && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted transition-colors duration-150 hover:text-danger"
        >
          <Trash2 size={13} aria-hidden />
          {t.avatarPicker.remove}
        </button>
      )}
    </div>
  );
}
