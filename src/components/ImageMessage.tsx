import { useChatStore } from '../store/useChatStore';
import { t } from '../locales';
import { Img } from './ui/Img';

interface ImageMessageProps {
  src: string;
  alt: string;
}

export function ImageMessage({ src, alt }: ImageMessageProps) {
  const openLightbox = useChatStore((s) => s.openLightbox);
  return (
    <button
      type="button"
      onClick={() => openLightbox(src, alt)}
      aria-label={`${t.chat.openImage}: ${alt}`}
      className="group/img block w-full max-w-[420px] overflow-hidden rounded-2xl bg-field"
    >
      <Img
        src={src}
        alt={alt}
        className="aspect-[4/3] h-auto w-full object-cover transition-transform duration-300 group-hover/img:scale-[1.03]"
      />
    </button>
  );
}
