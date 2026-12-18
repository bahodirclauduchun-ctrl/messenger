import { useState } from 'react';
import { Check, Megaphone } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { useAllUsers } from '../hooks/useAllUsers';
import { t } from '../locales';
import { Avatar } from './Avatar';
import { AvatarPicker } from './ui/AvatarPicker';
import { TextField } from './ui/Field';
import { Button, Modal } from './ui/Modal';

const LINK_RE = /^[a-z0-9_]{5,32}$/;

/** 1-qadam: nom, tavsif, rasm, havola. 2-qadam: obunachilar (ixtiyoriy) */
export function NewChannelModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const createChannel = useChatStore((s) => s.createChannel);
  const pushToast = useChatStore((s) => s.pushToast);
  const allUsers = useAllUsers();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [avatar, setAvatar] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const nameOk = name.trim().length > 0;
  const linkOk = !link || LINK_RE.test(link);

  const next = () => {
    setTouched(true);
    if (nameOk && linkOk) setStep(2);
  };

  const create = async () => {
    if (busy) return;
    setBusy(true);
    const error = await createChannel({ name: name.trim(), description: description.trim(), link, avatar: avatar || undefined, memberIds: selected });
    setBusy(false);
    if (error) {
      pushToast({ title: t.toast.error, text: error });
      // Havola band bo'lsa — uni tuzatish uchun 1-qadamga qaytamiz
      if (error === t.newChannel.linkTaken) setStep(1);
      return;
    }
    pushToast({ title: t.newChannel.title, text: t.newChannel.created(name.trim()) });
    onCreated();
  };

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Modal
      title={step === 1 ? t.newChannel.title : t.newChannel.subscribersStep}
      onClose={onClose}
      footer={
        step === 1 ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button onClick={next}>{t.common.next}</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setStep(1)}>
              {t.common.back}
            </Button>
            <Button onClick={() => void create()} disabled={busy}>{selected.length ? `${t.common.create} (${selected.length})` : t.common.create}</Button>
          </>
        )
      }
    >
      {step === 1 ? (
        <div className="space-y-4 pt-1">
          <div className="flex items-center gap-4">
            <AvatarPicker name={name} value={avatar} onChange={setAvatar} size={72} />
            <p className="flex-1 text-xs leading-relaxed text-muted">
              <Megaphone size={14} className="mr-1 inline text-accent-soft" aria-hidden />
              {t.newChannel.about}
            </p>
          </div>
          <TextField
            label={t.newChannel.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            autoFocus
            error={touched && !nameOk ? t.newChannel.nameError : undefined}
          />
          <div className="space-y-1.5">
            <label htmlFor="ch-desc" className="flex justify-between text-xs font-medium text-muted">
              {`${t.newChannel.description} (${t.common.optional})`}
              <span className="text-subtle">{255 - description.length}</span>
            </label>
            <textarea
              id="ch-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 255))}
              placeholder={t.newChannel.descriptionHint}
              className="w-full resize-none rounded-xl bg-field px-4 py-3 text-sm text-text placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            />
          </div>
          <TextField
            label={t.newChannel.link}
            value={link}
            prefix="suhbat.uz/"
            className="pl-[5.6rem]"
            onChange={(e) => setLink(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            maxLength={32}
            hint={t.newChannel.linkHint}
            error={touched && !linkOk ? t.newChannel.linkError : undefined}
          />
        </div>
      ) : (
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
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full ${checked ? 'bg-accent text-white' : 'border-2 border-subtle'}`}>
                    {checked && <Check size={13} strokeWidth={3} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
