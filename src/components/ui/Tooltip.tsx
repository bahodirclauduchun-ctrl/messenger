import type { ReactNode } from 'react';

/** Hover va klaviatura fokusida ko'rinadigan tooltip. Tugmaning o'zida aria-label bo'lishi kerak. */
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="group/tip relative inline-flex">
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute top-full left-1/2 z-30 mt-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-elevated px-2.5 py-1.5 text-xs font-medium text-text opacity-0 shadow-lg shadow-black/30 transition duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-within/tip:translate-y-0 group-focus-within/tip:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}
