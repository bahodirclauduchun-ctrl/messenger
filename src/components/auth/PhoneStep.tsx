import { useState, type FormEvent } from 'react';
import { countries, formatPhoneDigits, getCountry, uzRegions } from '../../data/countries';
import { t } from '../../locales';
import { SelectField } from '../ui/Field';
import { Flag } from '../ui/Flag';

export interface PhoneData {
  country: string;
  region: string;
  phone: string;
}

export function PhoneStep({ initial, onSubmit }: { initial: PhoneData; onSubmit: (data: PhoneData) => void }) {
  const [country, setCountry] = useState(initial.country);
  const [region, setRegion] = useState(initial.region);
  const [phone, setPhone] = useState(initial.phone);
  const [touched, setTouched] = useState(false);
  const c = getCountry(country);
  const needsRegion = country === 'UZ';
  const phoneValid = phone.length === c.phoneLength;
  const regionValid = !needsRegion || !!region;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (phoneValid && regionValid) onSubmit({ country, region: needsRegion ? region : '', phone });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <SelectField
        label={t.auth.country}
        value={country}
        onChange={(e) => {
          setCountry(e.target.value);
          setPhone((p) => p.slice(0, getCountry(e.target.value).phoneLength));
        }}
        autoComplete="country"
      >
        {countries.map((x) => (
          <option key={x.code} value={x.code}>
            {x.name} ({x.dialCode})
          </option>
        ))}
      </SelectField>

      {needsRegion && (
        <SelectField
          label={t.auth.region}
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          error={touched && !regionValid ? t.auth.regionError : undefined}
        >
          <option value="" disabled>
            {t.auth.regionPlaceholder}
          </option>
          {uzRegions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </SelectField>
      )}

      <div className="space-y-1.5">
        <label htmlFor="auth-phone" className="block text-xs font-medium text-muted">
          {t.auth.phone}
        </label>
        <div
          className={`flex h-12 items-center rounded-xl bg-field transition-shadow duration-150 focus-within:ring-2 focus-within:ring-accent/60 ${
            touched && !phoneValid ? 'ring-2 ring-danger/70' : ''
          }`}
        >
          <span className="flex h-full shrink-0 items-center gap-1.5 pr-2 pl-4 text-sm text-text" aria-hidden>
            <Flag code={c.code} />
            {c.dialCode}
          </span>
          <input
            id="auth-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            autoFocus
            value={formatPhoneDigits(phone, c.groups)}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, c.phoneLength))}
            placeholder={formatPhoneDigits('901234567890'.slice(0, c.phoneLength), c.groups)}
            aria-invalid={touched && !phoneValid}
            aria-describedby={touched && !phoneValid ? 'auth-phone-err' : undefined}
            className="h-full min-w-0 flex-1 rounded-r-xl bg-transparent pr-4 text-sm tracking-wide text-text placeholder:text-subtle focus-visible:outline-none"
          />
        </div>
        {touched && !phoneValid && (
          <p id="auth-phone-err" role="alert" className="text-xs text-danger">
            {t.auth.phoneError}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="mt-2 h-12 w-full rounded-xl bg-accent text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover"
      >
        {t.auth.continue}
      </button>
      <p className="text-center text-[11px] leading-relaxed text-subtle">{t.auth.terms}</p>
    </form>
  );
}
