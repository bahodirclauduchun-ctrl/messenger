import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

interface FieldWrapProps {
  label: string;
  error?: string;
  hint?: string;
  children: (id: string, describedBy?: string) => ReactNode;
}

function FieldWrap({ label, error, hint, children }: FieldWrapProps) {
  const id = useId();
  const descId = `${id}-desc`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-muted">
        {label}
      </label>
      {children(id, error || hint ? descId : undefined)}
      {(error || hint) && (
        <p id={descId} className={`text-xs ${error ? 'text-danger' : 'text-subtle'}`} role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

const control =
  'h-12 w-full rounded-xl bg-field px-4 text-sm text-text placeholder:text-subtle transition-shadow duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60';

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string; prefix?: ReactNode };

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, prefix, className = '', ...props },
  ref,
) {
  return (
    <FieldWrap label={label} error={error} hint={hint}>
      {(id, describedBy) => (
        <div className="relative flex items-center">
          {prefix && <span className="pointer-events-none absolute left-4 text-sm text-muted">{prefix}</span>}
          <input
            ref={ref}
            id={id}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            className={`${control} ${error ? 'ring-2 ring-danger/70' : ''} ${className}`}
            {...props}
          />
        </div>
      )}
    </FieldWrap>
  );
});

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; hint?: string };

export function SelectField({ label, error, hint, children, ...props }: SelectFieldProps) {
  return (
    <FieldWrap label={label} error={error} hint={hint}>
      {(id, describedBy) => (
        <div className="relative">
          <select
            id={id}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            className={`${control} cursor-pointer appearance-none pr-10 ${error ? 'ring-2 ring-danger/70' : ''}`}
            {...props}
          >
            {children}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted" aria-hidden />
        </div>
      )}
    </FieldWrap>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left transition-colors duration-150 hover:bg-field"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-text">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-subtle">{hint}</span>}
      </span>
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-150 ${checked ? 'bg-accent' : 'bg-field-hover'}`}>
        <span
          className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white shadow transition-transform duration-150 ${checked ? 'translate-x-4' : ''}`}
        />
      </span>
    </button>
  );
}
