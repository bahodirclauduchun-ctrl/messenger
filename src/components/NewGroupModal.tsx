import { useState } from 'react';
import { Check } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { useAllUsers } from '../hooks/useAllUsers';
import { t } from '../locales';
import { Avatar } from './Avatar';
import { AvatarPicker } from './ui/AvatarPicker';
import { TextField } from './ui/Field';
import { Button, Modal } from './ui/Modal';

/** 1-qadam: a'zolarni tanlash, 2-qadam: nom va rasm */
export function NewGroupModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const createGroup = useChatStore((s) => s.createGroup);
  const pushToast = useChatStore((s) => s.pushToast);
  const allUsers = useAllUsers();
  const [step, setStep] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const create = async () => {
    setTouched(true);
    if (!name.trim() || busy) return;
    setBusy(true);
    const error = await createGroup(name.trim(), selected, avatar || undefined);
    setBusy(false);
    if (error) {
      pushToast({ title: t.toast.error, text: error });
      return;
    }
    pushToast({ title: t.newGroup.title, text: t.newGroup.created(name.trim()) });
    onCreated();
  };

  return (
    <Modal
      title={step === 1 ? t.newGroup.selectMembers : t.newGroup.title}
      onClose={onClose}
      footer={
        step === 1 ? (
          <>
            <span className="mr-auto self-center text-xs text-muted">{t.newGroup.membersSelected(selected.length)}</span>
            <Button onClick={() => setStep(2)}>
              {t.common.next}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setStep(1)}>
              {t.common.back}
            </Button>
            <Button onClick={() => void create()} disabled={busy}>{t.common.create}</Button>
          </>
        )
      }
    >
      {step === 1 ? (
        <ul className="space-y-1">
          {allUsers.map((u) => {
              const checked = selected.includes(u.id);
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggle(u.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors duration-150 ${checked ? 'bg-accent/15' : 'hover:bg-field'}`}
                  >
                    <Avatar name={u.name} src={u.avatar} color={u.color} size={38} decorative />
                    <span className="flex-1 truncate text-sm font-medium text-text">{u.name}</span>
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full transition-colors duration-150 ${checked ? 'bg-accent text-white' : 'border-2 border-subtle'}`}>
                      {checked && <Check size={13} strokeWidth={3} />}
                    </span>
                  </button>
                </li>
              );
            })}
        </ul>
      ) : (
        <div className="space-y-4 pt-1">
          <div className="flex justify-center">
            <AvatarPicker name={name} value={avatar} onChange={setAvatar} onRemove={() => setAvatar('')} size={88} />
          </div>
          <TextField
            label={t.newGroup.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && create()}
            maxLength={60}
            autoFocus
            error={touched && !name.trim() ? t.newGroup.nameError : undefined}
          />
          <p className="text-xs text-muted">{t.newGroup.membersSelected(selected.length)}</p>
        </div>
      )}
    </Modal>
  );
}
