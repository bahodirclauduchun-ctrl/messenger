import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { t } from '../../locales';
import { TextField } from '../ui/Field';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

interface AccountStepProps {
  submitLabel: string;
  /** Xato bo'lsa — matnini qaytaradi */
  onSubmit: (email: string, password: string) => Promise<string | null>;
  newPassword?: boolean;
}

/** Email + parol (ro'yxatdan o'tish oxirgi qadami va kirish formasi uchun) */
export function AccountStep({ submitLabel, onSubmit, newPassword = false }: AccountStepProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailValid = EMAIL_RE.test(email.trim());
  const passwordValid = password.length >= MIN_PASSWORD;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!emailValid || !passwordValid || loading) return;
    setLoading(true);
    setError(null);
    const err = await onSubmit(email.trim().toLowerCase(), password);
    // Muvaffaqiyatli bo'lsa komponent ekrandan chiqib ketadi
    if (err) {
      setError(err);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField
        label={t.auth.email}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoFocus
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="nom@example.com"
        maxLength={120}
        error={touched && !emailValid ? t.auth.emailError : undefined}
      />
      <div className="relative">
        <TextField
          label={t.auth.password}
          type={show ? 'text' : 'password'}
          autoComplete={newPassword ? 'new-password' : 'current-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          maxLength={72}
          className="pr-12"
          hint={newPassword ? t.auth.passwordHint : undefined}
          error={touched && !passwordValid ? t.auth.passwordError : undefined}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? t.auth.hidePassword : t.auth.showPassword}
          className="absolute top-[26px] right-1 flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-xs leading-relaxed text-danger">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover disabled:opacity-70"
      >
        {loading && <Loader2 size={18} className="animate-spin" aria-hidden />}
        {loading ? t.auth.loading : submitLabel}
      </button>
    </form>
  );
}
