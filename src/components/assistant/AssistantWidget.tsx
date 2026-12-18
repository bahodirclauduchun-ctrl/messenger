import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUp, RotateCcw, Sparkles, X } from 'lucide-react';
import { fallbackAnswer } from '../../lib/assistantFallback';
import { uid } from '../../lib/uid';
import { t } from '../../locales';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

/** **qalin** va ro'yxat qatorlarini sodda ko'rinishda chizadi */
function renderAnswer(text: string): ReactNode {
  const inline = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={i} className="font-semibold text-text">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );
  return text.split('\n').map((line, i) => {
    const list = line.match(/^\s*(\d+\.|[-•*])\s+(.*)$/);
    if (list) {
      return (
        <div key={i} className="flex gap-2 pl-1">
          <span className="shrink-0 text-accent-soft">{/\d/.test(list[1]) ? list[1] : '•'}</span>
          <span>{inline(list[2])}</span>
        </div>
      );
    }
    return line.trim() ? <p key={i}>{inline(line)}</p> : <div key={i} className="h-2" />;
  });
}

/** Saytning o'ng pastki burchagidagi dumaloq AI yordamchi */
export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items, open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const update = (id: string, content: string) =>
    setItems((list) => list.map((m) => (m.id === id ? { ...m, content } : m)));

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || loading) return;
    const userItem: ChatItem = { id: uid(), role: 'user', content: text };
    const answerId = uid();
    const history = [...items, userItem];
    setItems([...history, { id: answerId, role: 'assistant', content: '' }]);
    setInput('');
    setLoading(true);

    const answerOffline = () => {
      setOffline(true);
      update(answerId, fallbackAnswer(text));
    };

    if (offline) {
      // Oflayn rejimda ham "o'ylayotgandek" qisqa pauza
      window.setTimeout(() => {
        answerOffline();
        setLoading(false);
      }, 450);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
        signal: controller.signal,
      });
      const type = res.headers.get('content-type') ?? '';
      if (res.ok && type.startsWith('text/plain') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          update(answerId, acc);
        }
        if (!acc.trim()) update(answerId, t.assistant.error);
      } else if (res.ok && type.includes('json') && (await res.json()).refusal) {
        update(answerId, t.assistant.refusal);
      } else {
        // 503 (kalit yo'q), 404 (statik hosting) va h.k. — ichki bazadan javob
        answerOffline();
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') answerOffline();
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const reset = () => {
    abortRef.current?.abort();
    setItems([]);
    setLoading(false);
    inputRef.current?.focus();
  };

  const lastEmpty = loading && items[items.length - 1]?.content === '';

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label={t.assistant.title}
          className="fixed inset-x-3 top-16 bottom-40 z-[45] flex flex-col overflow-hidden rounded-2xl bg-panel shadow-2xl shadow-black/50 ring-1 ring-white/5 animate-pop-in sm:inset-x-auto sm:top-auto sm:right-5 sm:bottom-[10.5rem] sm:h-[min(560px,calc(100dvh-12rem))] sm:w-[380px]"
        >
          <header className="flex items-center gap-3 bg-linear-to-r from-accent/30 to-transparent px-4 py-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-accent to-[#E58BD0] text-white">
              <Sparkles size={20} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-text">{t.assistant.title}</h2>
              <p className="truncate text-xs text-muted">{offline ? t.assistant.offline : t.assistant.subtitle}</p>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={reset}
                aria-label={t.assistant.clear}
                title={t.assistant.clear}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors duration-150 hover:bg-field hover:text-text"
              >
                <RotateCcw size={17} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.assistant.close}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors duration-150 hover:bg-field hover:text-text"
            >
              <X size={18} />
            </button>
          </header>

          <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            <Bubble role="assistant">{renderAnswer(t.assistant.greeting)}</Bubble>
            {items.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {t.assistant.suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void ask(q)}
                    className="rounded-full border border-accent/40 px-3 py-1.5 text-xs text-accent-soft transition-colors duration-150 hover:bg-accent/15"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            {items.map((m) =>
              m.content || m.role === 'user' ? (
                <Bubble key={m.id} role={m.role}>
                  {m.role === 'assistant' ? renderAnswer(m.content) : m.content}
                </Bubble>
              ) : null,
            )}
            {lastEmpty && (
              <div className="flex items-center gap-2 text-xs text-muted" role="status">
                <span className="flex gap-1" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-accent-soft animate-typing" style={{ animationDelay: `${i * 160}ms` }} />
                  ))}
                </span>
                {t.assistant.thinking}
              </div>
            )}
          </div>

          <form onSubmit={submit} className="flex items-end gap-2 px-3 pt-1 pb-3">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void ask(input);
                }
              }}
              placeholder={t.assistant.placeholder}
              aria-label={t.assistant.placeholder}
              maxLength={1000}
              className="max-h-28 min-h-11 flex-1 resize-none rounded-xl bg-field px-3.5 py-3 text-sm text-text placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label={t.assistant.send}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-white transition-colors duration-150 hover:bg-accent-hover disabled:bg-field disabled:text-subtle"
            >
              <ArrowUp size={19} />
            </button>
          </form>
        </section>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? t.assistant.close : t.assistant.open}
        aria-expanded={open}
        title={t.assistant.title}
        className="group fixed right-5 bottom-24 z-[45] flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-accent to-[#E58BD0] text-white shadow-lg shadow-accent/40 transition-transform duration-150 hover:scale-105 active:scale-95"
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-accent/30 [animation-duration:2.5s]" aria-hidden />}
        {open ? <X size={24} /> : <Sparkles size={24} className="transition-transform duration-300 group-hover:rotate-12" />}
      </button>
    </>
  );
}

function Bubble({ role, children }: { role: 'user' | 'assistant'; children: ReactNode }) {
  return (
    <div className={`flex ${role === 'user' ? 'justify-end' : 'justify-start'} animate-message-in`}>
      <div
        className={`max-w-[88%] space-y-1 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words ${
          role === 'user' ? 'rounded-br-md bg-accent text-white whitespace-pre-wrap' : 'rounded-bl-md bg-field text-text/90'
        }`}
      >
        {children}
      </div>
    </div>
  );
}
