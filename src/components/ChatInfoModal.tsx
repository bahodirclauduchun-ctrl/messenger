import { useState, type ReactNode } from 'react';
import { AtSign, Check, Info, Link2, LogOut, Phone, Trash2, UserPlus } from 'lucide-react';
import type { Chat } from '../types';
import { useChatStore } from '../store/useChatStore';
import { useMe } from '../hooks/useUser';
import { useAllUsers } from '../hooks/useAllUsers';
import { ME_ID, getUser } from '../data/users';
import { isChannelOwner, subscriberCount } from '../lib/chat';
import { t } from '../locales';
import { Avatar } from './Avatar';
import { ChatAvatar } from './ChatAvatar';
import { Toggle } from './ui/Field';
import { Button, Modal } from './ui/Modal';
import { ConfirmDialog } from './ui/ConfirmDialog';

/** Header bosilganda ochiladigan chat / guruh / kanal ma'lumotlari (Telegram uslubida) */
export function ChatInfoModal({ chat, onClose }: { chat: Chat; onClose: () => void }) {
  const toggleMute = useChatStore((s) => s.toggleMute);
  const leaveChat = useChatStore((s) => s.leaveChat);
  const addMembers = useChatStore((s) => s.addMembers);
  const pushToast = useChatStore((s) => s.pushToast);
  const me = useMe();
  const allUsers = useAllUsers();
  const [view, setView] = useState<'info' | 'add'>('info');
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);

  const isGroup = chat.type === 'group';
  const isChannel = chat.type === 'channel';
  const owner = isChannelOwner(chat);
  const canAdd = isGroup || owner;
  const members = chat.memberIds.map((id) => (id === ME_ID ? me : getUser(id)));
  const other = chat.type === 'direct' ? getUser(chat.memberIds.find((id) => id !== ME_ID) ?? '') : undefined;
  const onlineCount = members.filter((u) => u.id !== ME_ID && u.online).length;
  const candidates = allUsers.filter((u) => !chat.memberIds.includes(u.id));

  const subtitle =
    chat.type === 'saved'
      ? t.chat.savedSubtitle
      : isChannel
        ? t.chat.subscribers(subscriberCount(chat))
        : isGroup
          ? t.chat.members(chat.memberIds.length, onlineCount)
          : other?.online
            ? t.common.online
            : t.common.offline;

  const leaveLabel = isChannel ? (owner ? t.chat.menuDeleteChannel : t.chat.menuLeaveChannel) : isGroup ? t.chat.menuLeave : t.chat.menuDelete;
  const leaveText = isChannel
    ? owner
      ? t.chat.deleteChannelText(chat.name)
      : t.chat.leaveChannelText(chat.name)
    : isGroup
      ? t.chat.leaveText(chat.name)
      : t.chat.deleteText(chat.name);
  const leaves = (isGroup || isChannel) && !owner;

  const copyLink = () => {
    navigator.clipboard?.writeText(`https://suhbat.uz/${chat.link}`).catch(() => undefined);
    pushToast({ title: t.info.linkCopied, text: `suhbat.uz/${chat.link}` });
  };

  if (view === 'add') {
    return (
      <Modal
        title={isChannel ? t.info.addSubscriber : t.info.addMemberTitle}
        onClose={() => setView('info')}
        footer={
          candidates.length > 0 && (
            <>
              <Button variant="secondary" onClick={() => setView('info')}>
                {t.common.cancel}
              </Button>
              <Button
                disabled={selected.length === 0}
                onClick={() => {
                  addMembers(chat.id, selected);
                  setSelected([]);
                  setView('info');
                }}
              >
                {t.common.add}
                {selected.length > 0 && ` (${selected.length})`}
              </Button>
            </>
          )
        }
      >
        {candidates.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">{t.info.noOneToAdd}</p>
        ) : (
          <ul className="space-y-1">
            {candidates.map((u) => {
              const checked = selected.includes(u.id);
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => setSelected((s) => (checked ? s.filter((id) => id !== u.id) : [...s, u.id]))}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors duration-150 ${checked ? 'bg-accent/15' : 'hover:bg-field'}`}
                  >
                    <Avatar name={u.name} src={u.avatar} color={u.color} size={36} decorative />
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

  return (
    <Modal title={t.info.title} onClose={onClose}>
      <div className="flex flex-col items-center gap-3 pb-4 text-center">
        <ChatAvatar chat={chat} size={88} showOnline={false} />
        <div>
          <p className="text-lg font-semibold text-text">{chat.name}</p>
          <p className={`text-sm ${other?.online ? 'text-accent-soft' : 'text-muted'}`}>{subtitle}</p>
        </div>
      </div>

      <div className="space-y-0.5 pb-2">
        {other?.phone && <InfoRow icon={<Phone size={18} />} label={t.info.phone} value={other.phone} />}
        {other?.username && <InfoRow icon={<AtSign size={18} />} label={t.info.username} value={`@${other.username}`} />}
        {other?.bio && <InfoRow icon={<Info size={18} />} label={t.info.bio} value={other.bio} />}
        {chat.description && <InfoRow icon={<Info size={18} />} label={t.info.description} value={chat.description} />}
        {chat.link && (
          <button type="button" onClick={copyLink} className="w-full rounded-xl text-left transition-colors duration-150 hover:bg-field">
            <InfoRow icon={<Link2 size={18} />} label={t.info.link} value={`suhbat.uz/${chat.link}`} />
          </button>
        )}
      </div>

      {chat.type !== 'saved' && <Toggle label={t.info.notifications} checked={!chat.muted} onChange={() => toggleMute(chat.id)} />}

      {(isGroup || isChannel) && (
        <section className="mt-3">
          <div className="mb-1 flex items-center justify-between px-3">
            <h3 className="text-xs font-semibold tracking-wide text-accent-soft uppercase">
              {isChannel ? t.info.subscribersTitle(subscriberCount(chat)) : t.info.membersTitle(members.length)}
            </h3>
            {canAdd && (
              <button
                type="button"
                onClick={() => setView('add')}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-accent-soft transition-colors duration-150 hover:bg-field"
              >
                <UserPlus size={15} aria-hidden />
                {isChannel ? t.info.addSubscriber : t.info.addMember}
              </button>
            )}
          </div>
          <ul>
            {members.map((u) => (
              <li key={u.id} className="flex items-center gap-3 rounded-xl px-3 py-2">
                <Avatar name={u.name} src={u.avatar} color={u.color} size={38} online={u.id !== ME_ID && u.online} dotRingClass="ring-panel" decorative />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-text">{u.name}</span>
                  <span className={`block text-xs ${u.id === ME_ID || u.online ? 'text-accent-soft' : 'text-subtle'}`}>
                    {u.id === ME_ID || u.online ? t.common.online : t.common.offline}
                  </span>
                </span>
                {isChannel && chat.ownerId === u.id && <span className="text-xs text-subtle">{t.info.owner}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {chat.type !== 'saved' && (
        <button
          type="button"
          onClick={() => setConfirm(true)}
          className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-danger transition-colors duration-150 hover:bg-danger/10"
        >
          {leaves ? <LogOut size={18} /> : <Trash2 size={18} />}
          {leaveLabel}
        </button>
      )}

      {confirm && (
        <ConfirmDialog
          title={leaveLabel}
          text={leaveText}
          confirmLabel={leaves ? t.chat.leaveConfirm : t.chat.deleteConfirm}
          onConfirm={() => {
            leaveChat(chat.id);
            onClose();
          }}
          onClose={() => setConfirm(false)}
        />
      )}
    </Modal>
  );
}

function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 rounded-xl px-3 py-2.5">
      <span className="text-muted" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm break-words text-text">{value}</span>
        <span className="block text-xs text-subtle">{label}</span>
      </span>
    </div>
  );
}
