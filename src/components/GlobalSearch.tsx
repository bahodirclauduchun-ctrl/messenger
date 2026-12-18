import { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { colorFor, defaultAvatar, getMyUid } from '../data/users';
import { useChatStore } from '../store/useChatStore';
import { t } from '../locales';
import { Avatar } from './Avatar';

interface Result {
  kind: 'user' | 'channel';
  id: string;
  title: string;
  subtitle: string;
  avatar: string;
}

/** Username bo'yicha odamlar va ommaviy kanallarni Supabase'dan qidirish */
export function GlobalSearch({ query, onOpened }: { query: string; onOpened: () => void }) {
  const chats = useChatStore((s) => s.chats);
  const openDirectChat = useChatStore((s) => s.openDirectChat);
  const joinChannel = useChatStore((s) => s.joinChannel);
  const selectChat = useChatStore((s) => s.selectChat);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const q = query
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .replace(/[%_,()*\\]/g, '');

  useEffect(() => {
    if (q.length < 3) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      const [users, channels] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, first_name, last_name, username, avatar_url')
          .ilike('username', `${q}%`)
          .neq('id', getMyUid() ?? '')
          .limit(8),
        supabase
          .from('chats')
          .select('id, title, link, avatar_url')
          .eq('type', 'channel')
          .not('link', 'is', null)
          .or(`link.ilike.${q}%,title.ilike.%${q}%`)
          .limit(8),
      ]);
      if (cancelled) return;
      setLoading(false);
      setResults([
        ...(users.data ?? []).map((u) => ({
          kind: 'user' as const,
          id: u.id as string,
          title: [u.first_name, u.last_name].filter(Boolean).join(' ') || `@${u.username}`,
          subtitle: `@${u.username}`,
          avatar: (u.avatar_url as string) || defaultAvatar(u.id as string),
        })),
        ...(channels.data ?? []).map((c) => ({
          kind: 'channel' as const,
          id: c.id as string,
          title: c.title as string,
          subtitle: `suhbat.uz/${c.link}`,
          avatar: c.avatar_url as string,
        })),
      ]);
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q]);

  // Ro'yxatda allaqachon bor chatlarni takrorlamaymiz
  const mine = new Set(chats.map((c) => c.id));
  const list = results.filter((r) => (r.kind === 'channel' ? !mine.has(r.id) : true));

  if (q.length < 3 || (!loading && list.length === 0)) return null;

  const open = async (r: Result) => {
    if (r.kind === 'user') await openDirectChat(r.id);
    else if (mine.has(r.id)) selectChat(r.id);
    else await joinChannel(r.id);
    onOpened();
  };

  return (
    <section aria-label={t.sidebar.globalSearch} className="px-2 pt-2 pb-3">
      <h3 className="px-3 pb-1.5 text-xs font-semibold tracking-wide text-subtle uppercase">{t.sidebar.globalSearch}</h3>
      {loading && list.length === 0 ? (
        <p className="px-3 py-2 text-sm text-subtle">{t.sidebar.searching}</p>
      ) : (
        <ul className="space-y-0.5">
          {list.map((r) => (
            <li key={`${r.kind}-${r.id}`}>
              <button
                type="button"
                onClick={() => void open(r)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-150 hover:bg-field"
              >
                <Avatar name={r.title} src={r.avatar || undefined} color={colorFor(r.id)} size={44} decorative />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-text">
                    {r.kind === 'channel' && <Megaphone size={14} className="shrink-0 text-muted" aria-hidden />}
                    <span className="truncate">{r.title}</span>
                  </span>
                  <span className="block truncate text-xs text-muted">{r.subtitle}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
