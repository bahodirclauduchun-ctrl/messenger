import { useCallback, useEffect, useState } from 'react';
import { useChatStore } from './store/useChatStore';
import { useMediaQuery } from './hooks/useMediaQuery';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { EmptyState } from './components/EmptyState';
import { Lightbox } from './components/Lightbox';
import { Toaster } from './components/Toaster';
import { StoryViewer } from './components/stories/StoryViewer';
import { AuthScreen } from './components/auth/AuthScreen';
import { AssistantWidget } from './components/assistant/AssistantWidget';
import { t } from './locales';
import { supabase, supabaseConfigured } from './lib/supabase';
import { signOut } from './lib/auth';
import { DatabaseZap, Loader2 } from 'lucide-react';

export default function App() {
  const registered = useChatStore((s) => s.profile !== null);
  const status = useChatStore((s) => s.status);
  const fontSize = useChatStore((s) => s.settings.fontSize);
  const [sessionChecked, setSessionChecked] = useState(false);

  // Supabase sessiyasi bo'lsa — ma'lumotlarni yuklaymiz, bo'lmasa ro'yxatdan o'tish ekrani
  useEffect(() => {
    if (!supabaseConfigured) return;
    const store = useChatStore.getState;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const user = data.session?.user;
        if (user) await store().start(user);
        else store().logout();
      })
      .catch(() => {})
      .finally(() => setSessionChecked(true));

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') store().logout();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Xabar matni o'lchami sozlamasi CSS o'zgaruvchisi orqali qo'llanadi
  useEffect(() => {
    document.documentElement.style.setProperty('--msg-font', `${fontSize}px`);
  }, [fontSize]);

  const screen = !supabaseConfigured ? (
    <SyncProblem kind="config" />
  ) : status === 'no-schema' || status === 'error' ? (
    <SyncProblem kind={status} />
  ) : !sessionChecked || (status === 'loading' && !registered) ? (
    <Splash />
  ) : registered ? (
    <Messenger />
  ) : (
    <AuthScreen />
  );

  return (
    <>
      {screen}
      <Toaster onOpenChat={(id) => useChatStore.getState().selectChat(id)} />
      <AssistantWidget />
    </>
  );
}

function Splash() {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-app text-muted" aria-busy="true">
      <Loader2 size={28} className="animate-spin" aria-label={t.sync.loading} />
    </div>
  );
}

/** Jadvallar yaratilmagan yoki server javob bermayapti */
function SyncProblem({ kind }: { kind: 'no-schema' | 'error' | 'config' }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    const { data } = await supabase.auth.getSession();
    if (data.session) await useChatStore.getState().start(data.session.user);
    setBusy(false);
  };
  return (
    <main className="flex h-dvh w-full items-center justify-center bg-app px-6">
      <div className="max-w-md animate-pop-in text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-danger/15 text-danger">
          <DatabaseZap size={30} aria-hidden />
        </div>
        <h1 className="text-lg font-semibold text-text">
          {kind === 'config' ? t.sync.configTitle : kind === 'no-schema' ? t.sync.noSchemaTitle : t.sync.errorTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {kind === 'config' ? t.sync.configText : kind === 'no-schema' ? t.sync.noSchemaText : t.sync.errorText}
        </p>
        {kind !== 'config' && (
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void signOut().finally(() => useChatStore.getState().logout())}
              className="h-11 rounded-xl bg-field px-5 text-sm font-medium text-text transition-colors hover:bg-field-hover"
            >
              {t.menu.logout}
            </button>
            <button
              type="button"
              onClick={() => void retry()}
              disabled={busy}
              className="flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-70"
            >
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              {t.common.retry}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function Messenger() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const activeChat = useChatStore((s) => s.chats.find((c) => c.id === s.activeChatId) ?? null);
  // Mobil/planshet: bir vaqtda bitta ekran, avval chatlar ro'yxati
  const [mobileScreen, setMobileScreen] = useState<'list' | 'chat'>('list');

  useEffect(() => {
    if (!activeChat) setMobileScreen('list');
  }, [activeChat]);

  // Bildirishnoma xabarchasi orqali ochilgan chat mobilda ham ko'rinsin
  useEffect(
    () =>
      useChatStore.subscribe((s, prev) => {
        if (s.activeChatId && s.activeChatId !== prev.activeChatId) setMobileScreen('chat');
      }),
    [],
  );

  const onChatOpened = useCallback(() => setMobileScreen('chat'), []);

  const chatWindow = activeChat && (
    <ChatWindow key={activeChat.id} chat={activeChat} showBack={!isDesktop} onBack={() => setMobileScreen('list')} />
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-app">
      {isDesktop ? (
        <>
          <nav className="h-full w-[340px] shrink-0 xl:w-[380px]" aria-label={t.sidebar.navLabel}>
            <Sidebar onChatOpened={onChatOpened} />
          </nav>
          <main className="h-full min-w-0 flex-1">{chatWindow ?? <EmptyState />}</main>
        </>
      ) : mobileScreen === 'chat' && chatWindow ? (
        <main className="h-full w-full animate-fade-in">{chatWindow}</main>
      ) : (
        <nav className="h-full w-full animate-fade-in" aria-label={t.sidebar.navLabel}>
          <Sidebar onChatOpened={onChatOpened} />
        </nav>
      )}
      <Lightbox />
      <StoryViewer />
    </div>
  );
}
