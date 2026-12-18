import { useEffect, useState, type ReactNode } from 'react';
import { t } from '../locales';

interface AvatarProps {
  name: string;
  src?: string;
  size?: number;
  /** Rasm bo'lmasa bosh harf foni */
  color?: string;
  online?: boolean;
  /** Halqa: true — binafsha gradient (yangi hikoya), 'seen' — kulrang (ko'rilgan) */
  ring?: boolean | 'seen';
  /** Onlayn nuqta chegarasi rangi — fon bilan bir xil bo'lishi kerak */
  dotRingClass?: string;
  className?: string;
  /** true bo'lsa ekran o'quvchilardan yashiriladi (yonida ism yozilgan bo'lsa) */
  decorative?: boolean;
  /** Rasm o'rniga ikonka (masalan, Saqlangan xabarlar) */
  icon?: ReactNode;
}

export function Avatar({
  name,
  src,
  size = 44,
  color = '#7C6FE6',
  online,
  ring,
  dotRingClass = 'ring-app',
  className = '',
  decorative = false,
  icon,
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const initial = name.trim().charAt(0).toUpperCase();
  const label = t.a11y.avatarOf(name);

  const inner = icon ? (
    <span
      aria-hidden
      className="flex h-full w-full items-center justify-center rounded-full text-white"
      style={{ background: color }}
    >
      {icon}
    </span>
  ) : src && !failed ? (
      <img
        src={src}
        alt={decorative ? '' : label}
        width={size}
        height={size}
        loading="lazy"
        draggable={false}
        onError={() => setFailed(true)}
        className="h-full w-full rounded-full bg-field object-cover"
      />
    ) : (
      <span
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : label}
        aria-hidden={decorative || undefined}
        className="flex h-full w-full select-none items-center justify-center rounded-full font-semibold text-white"
        style={{ background: color, fontSize: Math.round(size * 0.42) }}
      >
        {initial}
      </span>
    );

  const dot = Math.max(8, Math.round(size * 0.24));

  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
      {ring ? (
        <span
          className="flex h-full w-full rounded-full p-[2px]"
          style={{
            background: ring === 'seen' ? '#4A4862' : 'linear-gradient(135deg, #7C6FE6 0%, #A99BFF 50%, #E58BD0 100%)',
          }}
        >
          <span className="flex h-full w-full rounded-full bg-app p-[2px]">{inner}</span>
        </span>
      ) : (
        inner
      )}
      {online && (
        <span
          className={`absolute bottom-0 right-0 block rounded-full bg-online ring-2 ${dotRingClass}`}
          style={{ width: dot, height: dot }}
          role="img"
          aria-label={t.a11y.online}
        />
      )}
    </span>
  );
}
