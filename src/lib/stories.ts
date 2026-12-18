import type { Story } from '../types';
import { ME_ID } from '../data/users';

/** Hikoya 24 soat ko'rinadi */
export const STORY_TTL = 24 * 60 * 60 * 1000;

export interface StoryGroup {
  userId: string;
  stories: Story[];
  allViewed: boolean;
}

/** Faol hikoyalarni foydalanuvchi bo'yicha guruhlaydi: avval ko'rilmaganlar, keyin ko'rilganlar */
export function groupStories(stories: Story[], now = Date.now()): StoryGroup[] {
  const map = new Map<string, Story[]>();
  for (const s of stories) {
    if (now - s.createdAt > STORY_TTL) continue;
    const list = map.get(s.userId) ?? [];
    list.push(s);
    map.set(s.userId, list);
  }
  const groups = [...map.entries()].map(([userId, list]) => {
    const sorted = list.sort((a, b) => a.createdAt - b.createdAt);
    return { userId, stories: sorted, allViewed: sorted.every((s) => s.viewed) };
  });
  return groups
    .filter((g) => g.userId !== ME_ID)
    .sort((a, b) => Number(a.allViewed) - Number(b.allViewed) || b.stories.at(-1)!.createdAt - a.stories.at(-1)!.createdAt)
    .concat(groups.filter((g) => g.userId === ME_ID));
}
