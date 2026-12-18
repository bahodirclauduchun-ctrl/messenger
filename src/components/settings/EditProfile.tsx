import { useState, type FormEvent } from 'react';
import { useChatStore } from '../../store/useChatStore';
import { formatFullPhone, getCountry } from '../../data/countries';
import { defaultAvatar } from '../../data/users';
import { t } from '../../locales';
import { AvatarPicker } from '../ui/AvatarPicker';
import { TextField } from '../ui/Field';
import { Flag } from '../ui/Flag';
import { SettingsLayout } from './SettingsLayout';

const USERNAME_RE = /^[a-z0-9_]{5,32}$/;

export function EditProfile({ onBack }: { onBack: () => void }) {
  const profile = useChatStore((s) => s.profile)!;
  const updateProfile = useChatStore((s) => s.updateProfile);
  const pushToast = useChatStore((s) => s.pushToast);
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const nameError = touched && !firstName.trim() ? t.auth.firstNameError : undefined;
  const usernameError = touched && username && !USERNAME_RE.test(username) ? t.settings.usernameError : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (busy || !firstName.trim() || (username && !USERNAME_RE.test(username))) return;
    setBusy(true);
    const error = await updateProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username,
      bio: bio.trim(),
      avatar: avatar || defaultAvatar(firstName),
    });
    setBusy(false);
    if (error) {
      pushToast({ title: t.toast.error, text: error });
      return;
    }
    pushToast({ title: t.settings.saved, text: t.settings.editProfile });
    onBack();
  };

  const country = getCountry(profile.country);

  return (
    <SettingsLayout title={t.settings.editProfile} onBack={onBack}>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4 px-2 pt-2">
        <div className="flex justify-center py-2">
          <AvatarPicker name={firstName} value={avatar} onChange={setAvatar} onRemove={() => setAvatar('')} />
        </div>
        <TextField label={t.auth.firstName} value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={40} error={nameError} />
        <TextField label={`${t.auth.lastName} (${t.common.optional})`} value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={40} />
        <TextField
          label={t.settings.username}
          value={username}
          prefix="@"
          className="pl-8"
          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
          maxLength={32}
          error={usernameError}
          hint={t.settings.usernameHint}
        />
        <div className="space-y-1.5">
          <label htmlFor="bio" className="flex justify-between text-xs font-medium text-muted">
            {t.settings.bio}
            <span className="text-subtle">{70 - bio.length}</span>
          </label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, 70))}
            rows={2}
            placeholder={t.settings.bioHint}
            className="w-full resize-none rounded-xl bg-field px-4 py-3 text-sm text-text placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          />
        </div>
        <div className="space-y-1 rounded-xl bg-field/50 px-4 py-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-muted">{t.settings.phone}</span>
            <span className="text-text">{formatFullPhone(profile.country, profile.phone)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted">{t.settings.region}</span>
            <span className="flex min-w-0 items-center gap-2 text-right text-text">
              <Flag code={country.code} className="shrink-0" />
              <span className="truncate">{[country.name, profile.region].filter(Boolean).join(', ')}</span>
            </span>
          </div>
        </div>
        <button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-accent text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover disabled:opacity-70">
          {t.common.save}
        </button>
      </form>
    </SettingsLayout>
  );
}
