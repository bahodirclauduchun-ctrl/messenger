import { useState, type ImgHTMLAttributes } from 'react';
import { ImageOff } from 'lucide-react';

/** Yuklanmay qolsa chiroyli o'rinbosar ko'rsatadigan rasm */
export function Img({ className = '', alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-linear-to-br from-field to-elevated text-subtle ${className}`}
      >
        <ImageOff size={20} aria-hidden />
      </span>
    );
  }
  return <img alt={alt} loading="lazy" draggable={false} onError={() => setFailed(true)} className={className} {...props} />;
}
