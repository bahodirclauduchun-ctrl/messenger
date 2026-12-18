import type { Reaction } from '../types';
import { ME_ID } from '../data/users';
import { t } from '../locales';

interface ReactionChipsProps {
  reactions: Reaction[];
  onToggle: (emoji: string) => void;
  align?: 'start' | 'end';
}

export function ReactionChips({ reactions, onToggle, align = 'start' }: ReactionChipsProps) {
  if (reactions.length === 0) return null;
  return (
    <div className={`mt-1.5 flex flex-wrap gap-1.5 ${align === 'end' ? 'justify-end' : ''}`}>
      {reactions.map((r) => {
        const mine = r.userIds.includes(ME_ID);
        return (
          <button
            key={r.emoji}
            type="button"
            onClick={() => onToggle(r.emoji)}
            aria-pressed={mine}
            aria-label={t.reactions.chip(r.emoji, r.userIds.length, mine)}
            className={`inline-flex h-7 items-center gap-1 rounded-full border px-2 text-xs font-medium transition-colors duration-150 animate-pop-in ${
              mine
                ? 'border-accent bg-accent/20 text-text hover:bg-accent/30'
                : 'border-transparent bg-field text-muted hover:bg-field-hover hover:text-text'
            }`}
          >
            <span className="text-sm leading-none">{r.emoji}</span>
            <span>{r.userIds.length}</span>
          </button>
        );
      })}
    </div>
  );
}
