import type { Chat } from '../types';
import { ME_ID } from '../data/users';

export const subscriberCount = (chat: Chat) => chat.memberIds.length + (chat.extraSubscribers ?? 0);
export const isChannelOwner = (chat: Chat) => chat.type === 'channel' && chat.ownerId === ME_ID;
/** Bu chatga men xabar yoza olamanmi (obuna bo'lingan kanalga — yo'q) */
export const canPost = (chat: Chat) => chat.type !== 'channel' || chat.ownerId === ME_ID;

/** 12480 → "12,5K" */
export const compactNumber = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace('.', ',')}M` : n >= 10_000 ? `${(n / 1000).toFixed(1).replace('.', ',')}K` : String(n);
