import { useState, type FormEvent } from 'react';
import { t } from '../../locales';
import { AvatarPicker } from '../ui/AvatarPicker';
import { TextField } from '../ui/Field';

export interface ProfileData {
  firstName: string;
  lastName: string;
  avatar: string;
}

interface ProfileStepProps {
  initial: ProfileData;
  submitLabel: string;
  onSubmit: (data: ProfileData) => void;
}

export function ProfileStep({ initial, submitLabel, onSubmit }: ProfileStepProps) {
  const [firstName, setFirstName] = useState(initial.firstName);
  const [lastName, setLastName] = useState(initial.lastName);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [touched, setTouched] = useState(false);
  const valid = firstName.trim().length > 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (valid) onSubmit({ firstName: firstName.trim(), lastName: lastName.trim(), avatar });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex justify-center pb-1">
        <AvatarPicker name={firstName} value={avatar} onChange={setAvatar} onRemove={() => setAvatar('')} />
      </div>
      <TextField
        label={t.auth.firstName}
        value={firstName}
        onChange={(e) => setFirstName(e.target.value)}
        autoComplete="given-name"
        autoFocus
        maxLength={40}
        error={touched && !valid ? t.auth.firstNameError : undefined}
      />
      <TextField
        label={`${t.auth.lastName} (${t.common.optional})`}
        value={lastName}
        onChange={(e) => setLastName(e.target.value)}
        autoComplete="family-name"
        maxLength={40}
      />
      <button
        type="submit"
        className="mt-2 h-12 w-full rounded-xl bg-accent text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover"
      >
        {submitLabel}
      </button>
    </form>
  );
}
