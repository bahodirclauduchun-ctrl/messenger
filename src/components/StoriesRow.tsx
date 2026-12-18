import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Plus } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { useMe } from '../hooks/useUser';
import { ME_ID, getUser } from '../data/users';
import { groupStories } from '../lib/stories';
import { compressImage } from '../lib/image';
import { t } from '../locales';
import { Avatar } from './Avatar';
import { AddStoryModal } from './stories/AddStoryModal';

export function StoriesRow() {
  const stories = useChatStore((s) => s.stories);
  // Onlayn holat va profil o'zgarganda qayta chizish uchun
  useChatStore((s) => s.usersVersion);
  const openStories = useChatStore((s) => s.openStories);
  const me = useMe();
  const groups = useMemo(() => groupStories(stories), [stories]);
  const mine = groups.find((g) => g.userId === ME_ID);
  const others = groups.filter((g) => g.userId !== ME_ID);
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file?.type.startsWith('image/')) return;
    try {
      setDraft(await compressImage(file, 1080, 0.8));
    } catch {
      /* rasm o'qilmadi */
    }
  };

  return (
    <>
      <div role="list" aria-label={t.stories.label} className="no-scrollbar flex gap-3 overflow-x-auto px-3 py-3">
        <div role="listitem" className="relative flex w-16 shrink-0 flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => (mine ? openStories(ME_ID) : fileRef.current?.click())}
            aria-label={mine ? t.stories.my : t.stories.add}
            className="group rounded-full"
          >
            <Avatar
              name={me.name}
              src={me.avatar}
              color={me.color}
              size={60}
              ring={mine ? 'seen' : false}
              decorative
              className="transition-transform duration-150 group-hover:scale-105"
            />
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label={t.stories.add}
            className="absolute top-[42px] right-0 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white ring-2 ring-app transition-transform duration-150 hover:scale-110"
          >
            <Plus size={13} strokeWidth={3} />
          </button>
          <span className="w-full truncate text-center text-xs text-muted">{t.stories.myShort}</span>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} tabIndex={-1} />
        </div>

        {others.map((g) => {
          const u = getUser(g.userId);
          return (
            <div role="listitem" key={g.userId} className="shrink-0">
              <button
                type="button"
                onClick={() => openStories(g.userId)}
                aria-label={`${t.stories.of(u.name)}${g.allViewed ? '' : `, ${t.stories.unseen}`}`}
                className="group flex w-16 flex-col items-center gap-1.5 rounded-xl"
              >
                <Avatar
                  name={u.name}
                  src={u.avatar}
                  color={u.color}
                  size={60}
                  ring={g.allViewed ? 'seen' : true}
                  online={u.online}
                  decorative
                  className="transition-transform duration-150 group-hover:scale-105"
                />
                <span className={`w-full truncate text-center text-xs transition-colors duration-150 group-hover:text-text ${g.allViewed ? 'text-subtle' : 'text-muted'}`}>
                  {u.firstName}
                </span>
              </button>
            </div>
          );
        })}
      </div>
      {draft && <AddStoryModal image={draft} onClose={() => setDraft(null)} />}
    </>
  );
}
