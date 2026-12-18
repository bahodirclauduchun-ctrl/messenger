import { useState } from 'react';
import { X } from 'lucide-react';
import { t } from '../locales';
import { Button, Modal } from './ui/Modal';

interface PhotoSendModalProps {
  images: string[];
  onClose: () => void;
  onSend: (images: string[], caption: string) => void;
}

/** Rasmni yuborishdan oldin ko'rish va izoh qo'shish */
export function PhotoSendModal({ images: initial, onClose, onSend }: PhotoSendModalProps) {
  const [images, setImages] = useState(initial);
  const [caption, setCaption] = useState('');
  const send = () => images.length && onSend(images, caption.trim());

  return (
    <Modal
      title={t.input.sendPhotos(images.length)}
      onClose={onClose}
      width={460}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button onClick={send} disabled={!images.length}>
            {t.input.send}
          </Button>
        </>
      }
    >
      <div className={`grid gap-2 ${images.length > 1 ? 'grid-cols-2' : ''}`}>
        {images.map((src, i) => (
          <div key={i} className="group relative overflow-hidden rounded-xl bg-field">
            <img src={src} alt="" className={`w-full object-cover ${images.length > 1 ? 'aspect-square' : 'max-h-[50vh]'}`} />
            <button
              type="button"
              onClick={() => setImages((list) => list.filter((_, k) => k !== i))}
              aria-label={t.input.removePhoto}
              className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors duration-150 hover:bg-black/75"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
      <input
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && send()}
        placeholder={t.input.captionPlaceholder}
        aria-label={t.input.captionPlaceholder}
        autoFocus
        className="mt-4 h-11 w-full rounded-xl bg-field px-4 text-sm text-text placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      />
    </Modal>
  );
}
