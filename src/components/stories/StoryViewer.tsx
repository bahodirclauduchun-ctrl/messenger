import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Pause, Play, SendHorizontal, Trash2, X } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import { useMe } from '../../hooks/useUser';
import { ME_ID, getUser } from '../../data/users';
import { groupStories } from '../../lib/stories';
import { relativeTime } from '../../lib/relativeTime';
import { t } from '../../locales';
import { Avatar } from '../Avatar';
import { Img } from '../ui/Img';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const STORY_MS = 5000;

export function StoryViewer() {
  const openUserId = useChatStore((s) => s.storyViewerUserId);
  if (!openUserId) return null;
  return <Viewer key={openUserId} startUserId={openUserId} />;
}

function Viewer({ startUserId }: { startUserId: string }) {
  const stories = useChatStore((s) => s.stories);
  const close = useChatStore((s) => s.closeStories);
  const markViewed = useChatStore((s) => s.markStoryViewed);
  const deleteStory = useChatStore((s) => s.deleteStory);
  const sendDirectMessage = useChatStore((s) => s.sendDirectMessage);
  const pushToast = useChatStore((s) => s.pushToast);
  const me = useMe();

  // Ochilgan paytdagi tartibni qotirib qo'yamiz (ko'rilganda qayta saralanmasin)
  const [order] = useState(() => {
    const groups = groupStories(useChatStore.getState().stories);
    return startUserId === ME_ID ? [ME_ID] : groups.filter((g) => g.userId !== ME_ID).map((g) => g.userId);
  });
  const groups = useMemo(() => {
    const all = groupStories(stories);
    return order.map((id) => all.find((g) => g.userId === id)).filter((g): g is NonNullable<typeof g> => !!g);
  }, [stories, order]);

  const [userIdx, setUserIdx] = useState(() => {
    const i = order.indexOf(startUserId);
    return i < 0 ? 0 : i;
  });
  const [storyIdx, setStoryIdx] = useState(() => {
    const g = groupStories(useChatStore.getState().stories).find((x) => x.userId === startUserId);
    const firstUnseen = g?.stories.findIndex((s) => !s.viewed) ?? -1;
    return firstUnseen > 0 ? firstUnseen : 0;
  });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [reply, setReply] = useState('');
  const [replyFocused, setReplyFocused] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const progressRef = useRef(0);

  const group = groups[userIdx];
  const story = group?.stories[Math.min(storyIdx, group.stories.length - 1)];
  const isMine = group?.userId === ME_ID;
  const user = group ? (isMine ? me : getUser(group.userId)) : null;
  const stopped = paused || holding || replyFocused || confirmDelete;

  const next = useCallback(() => {
    if (!group) return;
    progressRef.current = 0;
    setProgress(0);
    if (storyIdx < group.stories.length - 1) setStoryIdx((i) => i + 1);
    else if (userIdx < groups.length - 1) {
      setUserIdx((i) => i + 1);
      setStoryIdx(0);
    } else close();
  }, [group, storyIdx, userIdx, groups.length, close]);

  const prev = useCallback(() => {
    progressRef.current = 0;
    setProgress(0);
    if (storyIdx > 0) setStoryIdx((i) => i - 1);
    else if (userIdx > 0) {
      const prevGroup = groups[userIdx - 1];
      setUserIdx((i) => i - 1);
      setStoryIdx(prevGroup.stories.length - 1);
    }
  }, [storyIdx, userIdx, groups]);

  useEffect(() => {
    if (!group || !story) close();
  }, [group, story, close]);

  useEffect(() => {
    if (story) markViewed(story.id);
  }, [story, markViewed]);

  // Avtomatik o'tish taymeri
  useEffect(() => {
    if (stopped || !story) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      progressRef.current += (now - last) / STORY_MS;
      last = now;
      if (progressRef.current >= 1) {
        next();
        return;
      }
      setProgress(progressRef.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stopped, story, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (replyFocused || confirmDelete) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close, next, prev, replyFocused, confirmDelete]);

  if (!group || !story || !user) return null;

  const sendReply = (e: FormEvent) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text) return;
    sendDirectMessage(group.userId, `${t.stories.replyPrefix}${text}`);
    setReply('');
    (document.activeElement as HTMLElement | null)?.blur();
    pushToast({ title: t.stories.replySent, text: user.name });
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t.stories.viewer} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 animate-fade-in">
      <button
        type="button"
        onClick={close}
        aria-label={t.common.close}
        className="absolute top-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white"
      >
        <X size={24} />
      </button>

      <button
        type="button"
        onClick={prev}
        aria-label={t.stories.prev}
        disabled={userIdx === 0 && storyIdx === 0}
        className="mr-4 hidden h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 disabled:opacity-0 sm:flex"
      >
        <ChevronLeft size={24} />
      </button>

      <div className="relative flex h-full w-full flex-col overflow-hidden bg-black sm:h-[min(92vh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-2xl">
        <Img key={story.id} src={story.imageUrl} alt={story.caption ?? t.stories.of(user.name)} className="absolute inset-0 h-full w-full object-cover animate-fade-in" />

        {/* Yuqori qism: progress chiziqlari va muallif */}
        <div className="relative z-10 bg-linear-to-b from-black/60 to-transparent px-3 pt-3 pb-8">
          <div className="flex gap-1">
            {group.stories.map((s, i) => (
              <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <span
                  className="block h-full rounded-full bg-white"
                  style={{ width: `${i < storyIdx ? 100 : i === storyIdx ? progress * 100 : 0}%` }}
                />
              </span>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <Avatar name={user.name} src={user.avatar} color={user.color} size={36} decorative />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{isMine ? t.stories.my : user.name}</p>
              <p className="text-xs text-white/70">{relativeTime(story.createdAt)}</p>
            </div>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? t.stories.play : t.stories.pause}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors duration-150 hover:bg-white/15"
            >
              {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
            </button>
            {isMine && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={t.stories.delete}
                className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors duration-150 hover:bg-white/15"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Chap/o'ng yarmiga bosish — oldingi/keyingi; bosib turish — pauza */}
        <div
          className="relative z-0 flex flex-1"
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
        >
          <button type="button" tabIndex={-1} aria-hidden onClick={prev} className="h-full w-1/3 cursor-default" />
          <button type="button" tabIndex={-1} aria-hidden onClick={next} className="h-full w-2/3 cursor-default" />
        </div>

        <div className="relative z-10 bg-linear-to-t from-black/75 to-transparent px-3 pt-10 pb-3">
          {story.caption && <p className="mb-3 text-center text-sm leading-relaxed text-white">{story.caption}</p>}
          {!isMine && (
            <form onSubmit={sendReply} className="flex items-center gap-2">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onFocus={() => setReplyFocused(true)}
                onBlur={() => setReplyFocused(false)}
                onKeyDown={(e) => e.key === 'Escape' && (e.currentTarget.blur(), e.stopPropagation())}
                placeholder={t.stories.replyPlaceholder}
                aria-label={t.stories.replyPlaceholder}
                className="h-11 min-w-0 flex-1 rounded-full border border-white/30 bg-black/30 px-4 text-sm text-white placeholder:text-white/60 backdrop-blur-sm focus-visible:border-white/70 focus-visible:outline-none"
              />
              {reply.trim() && (
                <button type="submit" aria-label={t.input.send} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white animate-pop-in">
                  <SendHorizontal size={18} />
                </button>
              )}
            </form>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={next}
        aria-label={t.stories.next}
        className="ml-4 hidden h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 sm:flex"
      >
        <ChevronRight size={24} />
      </button>

      {confirmDelete && (
        <ConfirmDialog
          title={t.stories.deleteTitle}
          text={t.stories.deleteText}
          confirmLabel={t.chat.deleteConfirm}
          onConfirm={() => deleteStory(story.id)}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>,
    document.body,
  );
}
