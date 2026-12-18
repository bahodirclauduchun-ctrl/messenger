import { useState, type FormEvent } from 'react';
import { useChatStore } from '../store/useChatStore';
import { countries, formatPhoneDigits, getCountry } from '../data/countries';
import { t } from '../locales';
import { SelectField, TextField } from './ui/Field';
import { Flag } from './ui/Flag';
import { Button, Modal } from './ui/Modal';

/** Ism va telefon raqam orqali yangi kontakt (odam) qo'shish */
export function AddContactModal({ onClose, onAdded }: { onClose: () => void; onAdded: (userId: string) => void }) {
  const addContact = useChatStore((s) => s.addContact);
  const pushToast = useChatStore((s) => s.pushToast);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [country, setCountry] = useState('UZ');
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const c = getCountry(country);
  const nameOk = firstName.trim().length > 0;
  const phoneOk = phone.length === c.phoneLength;

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    if (!nameOk || !phoneOk || busy) return;
    setBusy(true);
    setError(null);
    // Telefon raqam bo'yicha Suhbat'da ro'yxatdan o'tgan odam qidiriladi
    const res = await addContact({ firstName: firstName.trim(), lastName: lastName.trim(), country, phone });
    setBusy(false);
    if ('error' in res) {
      setError(res.error);
      return;
    }
    pushToast({ title: t.contacts.addTitle, text: t.contacts.added(firstName.trim()) });
    onAdded(res.id);
  };

  return (
    <Modal
      title={t.contacts.addTitle}
      onClose={onClose}
      width={400}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? t.auth.loading : t.common.add}
          </Button>
        </>
      }
    >
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4 pt-1">
        <p className="text-xs leading-relaxed text-subtle">{t.contacts.hint}</p>
        <TextField
          label={t.contacts.firstName}
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          maxLength={40}
          autoFocus
          error={touched && !nameOk ? t.auth.firstNameError : undefined}
        />
        <TextField label={`${t.contacts.lastName} (${t.common.optional})`} value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={40} />
        <SelectField
          label={t.contacts.country}
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            setPhone((p) => p.slice(0, getCountry(e.target.value).phoneLength));
          }}
        >
          {countries.map((x) => (
            <option key={x.code} value={x.code}>
              {x.name} ({x.dialCode})
            </option>
          ))}
        </SelectField>
        <div className="space-y-1.5">
          <label htmlFor="contact-phone" className="block text-xs font-medium text-muted">
            {t.contacts.phone}
          </label>
          <div
            className={`flex h-12 items-center rounded-xl bg-field transition-shadow duration-150 focus-within:ring-2 focus-within:ring-accent/60 ${
              touched && !phoneOk ? 'ring-2 ring-danger/70' : ''
            }`}
          >
            <span className="flex h-full shrink-0 items-center gap-1.5 pr-2 pl-4 text-sm text-text" aria-hidden>
              <Flag code={c.code} />
              {c.dialCode}
            </span>
            <input
              id="contact-phone"
              type="tel"
              inputMode="numeric"
              value={formatPhoneDigits(phone, c.groups)}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, c.phoneLength))}
              placeholder={formatPhoneDigits('901234567890'.slice(0, c.phoneLength), c.groups)}
              aria-invalid={touched && !phoneOk}
              className="h-full min-w-0 flex-1 rounded-r-xl bg-transparent pr-4 text-sm tracking-wide text-text placeholder:text-subtle focus-visible:outline-none"
            />
          </div>
          {touched && !phoneOk && (
            <p role="alert" className="text-xs text-danger">
              {t.auth.phoneError}
            </p>
          )}
        </div>
        <button type="submit" hidden />
        {error && (
          <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-xs leading-relaxed text-danger">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
