import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Check, Mic, Paperclip, Pencil, Reply, SendHorizontal, Smile, Trash2, X } from 'lucide-react';
import { previewText, useChatStore } from '../store/useChatStore';
import { useMe } from '../hooks/useUser';
import { ME_ID, getUser } from '../data/users';
import { compressImage } from '../lib/image';
import { formatDuration } from '../lib/time';
import { t } from '../locales';
import { EmojiPicker } from './EmojiPicker';
import { PhotoSendModal } from './PhotoSendModal';
import { IconButton } from './ui/IconButton';

interface MessageInputProps {
  chatId: string;
  placeholder?: string;
}

export function MessageInput({ chatId, placeholder = t.input.placeholder }: MessageInputProps) {
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [photos, setPhotos] = useState<string[] | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const sendMessage = useChatStore((s) => s.sendMessage);
  const notifyTyping = useChatStore((s) => s.notifyTyping);
  const editMessage = useChatStore((s) => s.editMessage);
  const setComposer = useChatStore((s) => s.setComposer);
  const enterToSend = useChatStore((s) => s.settings.enterToSend);
  const composer = useChatStore((s) => (s.composer?.chatId === chatId ? s.composer : null));
  const target = useChatStore((s) => (composer ? s.messages[chatId]?.find((m) => m.id === composer.messageId) : undefined));
  const me = useMe();

  const isEditing = composer?.kind === 'edit' && !!target;
  const replyTarget = composer?.kind === 'reply' ? target : undefined;
  const hasText = text.trim().length > 0;

  // Tahrirlash boshlanganda matnni inputga qo'yish
  useEffect(() => {
    if (composer?.kind === 'edit' && target) setText(target.text ?? '');
    if (composer) textareaRef.current?.focus();
    // faqat yangi amal boshlanganda
  }, [composer?.messageId, composer?.kind]);

  // Chatdan chiqilganda javob/tahrirlash holatini tozalash
  useEffect(() => () => setComposer(null), [setComposer]);

  useLayoutEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 140)}px`;
  }, [text]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const cancelComposer = () => {
    if (isEditing) setText('');
    setComposer(null);
  };

  const submitText = () => {
    const value = text.trim();
    if (!value) return;
    if (isEditing && target) {
      if (value !== target.text) editMessage(chatId, target.id, value);
    } else {
      sendMessage(chatId, { type: 'text', text: value, replyToId: replyTarget?.id });
    }
    setText('');
    setComposer(null);
    textareaRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && composer) {
      e.preventDefault();
      cancelComposer();
      return;
    }
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    const wantsSend = enterToSend ? !e.shiftKey && !e.ctrlKey : e.ctrlKey || e.metaKey;
    if (wantsSend) {
      e.preventDefault();
      submitText();
    }
  };

  const insertEmoji = (emoji: string) => {
    const ta = textareaRef.current;
    const start = ta?.selectionStart ?? text.length;
    const end = ta?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + emoji + text.slice(end));
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      ta?.focus();
      ta?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const others = files.filter((f) => !f.type.startsWith('image/'));
    const images: string[] = [];
    for (const f of files.filter((f) => f.type.startsWith('image/'))) {
      try {
        images.push(await compressImage(f));
      } catch {
        others.push(f);
      }
    }
    if (others.length) {
      sendMessage(chatId, { type: 'file', files: others.map((f) => ({ name: f.name, size: f.size })), replyToId: replyTarget?.id });
      setComposer(null);
    }
    if (images.length) setPhotos(images);
  };

  const sendPhotos = (images: string[], caption: string) => {
    images.forEach((imageUrl, i) =>
      sendMessage(chatId, {
        type: 'image',
        imageUrl,
        text: i === 0 && caption ? caption : undefined,
        replyToId: i === 0 ? replyTarget?.id : undefined,
      }),
    );
    setPhotos(null);
    setComposer(null);
  };

  const stopRecording = (send: boolean) => {
    if (send) {
      sendMessage(chatId, { type: 'voice', duration: Math.max(1, recSeconds), replyToId: replyTarget?.id });
      setComposer(null);
    }
    setRecording(false);
    setRecSeconds(0);
  };

  const onPrimary = () => {
    if (recording) stopRecording(true);
    else if (hasText) submitText();
    else {
      setRecSeconds(0);
      setRecording(true);
    }
  };

  const primaryActive = hasText || recording;
  const replySender = replyTarget ? (replyTarget.senderId === ME_ID ? me : getUser(replyTarget.senderId)) : null;

  return (
    <div className="px-4 pt-2 pb-4 sm:px-6 sm:pb-5">
      {(isEditing || replyTarget) && target && (
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-field/60 py-2 pr-2 pl-3 animate-fade-in">
          <span className="text-accent-soft" aria-hidden>
            {isEditing ? <Pencil size={18} /> : <Reply size={18} />}
          </span>
          <div className="min-w-0 flex-1 border-l-2 border-accent pl-3">
            <p className="truncate text-xs font-semibold text-accent-soft">
              {isEditing ? t.input.editing : t.input.replyTo(replySender?.firstName ?? '')}
            </p>
            <p className="truncate text-xs text-muted">{previewText(target)}</p>
          </div>
          <IconButton label={t.input.cancelAction} size="sm" onClick={cancelComposer}>
            <X size={16} />
          </IconButton>
        </div>
      )}

      <div className="flex items-end gap-3">
        {recording ? (
          <div className="flex h-12 flex-1 items-center gap-3 rounded-xl bg-field px-4 animate-fade-in" role="status">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" aria-hidden />
            <span className="text-sm text-text">{t.voice.recording}</span>
            <span className="text-sm tabular-nums text-muted">{formatDuration(recSeconds)}</span>
            <span className="flex-1" />
            <IconButton label={t.voice.cancelRecording} size="sm" onClick={() => stopRecording(false)} className="hover:text-danger">
              <Trash2 size={18} />
            </IconButton>
          </div>
        ) : (
          <div className="relative flex min-h-12 flex-1 items-end rounded-xl bg-field px-1.5 transition-shadow duration-150 focus-within:ring-2 focus-within:ring-accent/50">
            {!isEditing && (
              <IconButton label={t.input.attach} onClick={() => fileRef.current?.click()} className="mb-1.5 hover:bg-field-hover">
                <Paperclip size={19} />
              </IconButton>
            )}
            <input ref={fileRef} type="file" multiple hidden onChange={onFiles} tabIndex={-1} />
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (e.target.value) notifyTyping(chatId);
              }}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              aria-label={t.input.label}
              className={`max-h-[140px] min-w-0 flex-1 resize-none bg-transparent py-3 text-sm leading-6 text-text placeholder:text-subtle focus-visible:outline-none ${isEditing ? 'px-3' : 'px-1.5'}`}
            />
            <div className="relative mb-1.5">
              <IconButton
                label={t.input.emoji}
                aria-expanded={emojiOpen}
                aria-haspopup="dialog"
                onClick={() => setEmojiOpen((o) => !o)}
                className={`hover:bg-field-hover ${emojiOpen ? 'text-accent-soft' : ''}`}
              >
                <Smile size={19} />
              </IconButton>
              {emojiOpen && <EmojiPicker onSelect={insertEmoji} onClose={() => setEmojiOpen(false)} />}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onPrimary}
          aria-label={recording ? t.voice.sendRecording : isEditing ? t.input.saveEdit : hasText ? t.input.send : t.input.record}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors duration-150 ${
            primaryActive ? 'bg-accent text-white hover:bg-accent-hover' : 'bg-field text-muted hover:bg-field-hover hover:text-text'
          }`}
        >
          {isEditing && hasText ? (
            <Check size={20} key="save" className="animate-pop-in" />
          ) : primaryActive ? (
            <SendHorizontal size={20} key="send" className="animate-pop-in" />
          ) : (
            <Mic size={20} key="mic" className="animate-pop-in" />
          )}
        </button>
      </div>

      {photos && <PhotoSendModal images={photos} onClose={() => setPhotos(null)} onSend={sendPhotos} />}
    </div>
  );
}
