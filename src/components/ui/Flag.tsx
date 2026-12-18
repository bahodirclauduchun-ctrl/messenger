import { useState } from 'react';

/** Windows bayroq emojilarini ko'rsatmagani uchun bayroq rasm sifatida olinadi */
export function Flag({ code, className = '' }: { code: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className={`text-[10px] font-semibold uppercase text-muted ${className}`}>{code}</span>;
  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt=""
      width={20}
      height={14}
      onError={() => setFailed(true)}
      className={`inline-block h-3.5 w-5 rounded-[3px] object-cover ${className}`}
    />
  );
}
