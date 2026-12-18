# Suhbat — zamonaviy messenger

React 18 + Vite + TypeScript asosidagi, Telegram uslubidagi messenger veb-ilovasi. Dark mavzu, binafsha aksent,
butun ekranni egallaydigan 2 ustunli layout: **chatlar ro'yxati | suhbat oynasi**. Barcha matnlar o'zbek tilida.

## Ishga tushirish

Node.js 18+ kerak.

```bash
npm install
npm run dev
```

Brauzerda `http://localhost:5173` manzilini oching. Birinchi kirishda ro'yxatdan o'tish oynasi chiqadi.

### AI yordamchini haqiqiy AI bilan ulash (ixtiyoriy)

O'ng pastki burchakdagi dumaloq ✨ tugma — AI yordamchi. U Claude (`claude-opus-5-5`) orqali sayt haqidagi savollarga javob beradi.
Hisob ma'lumotlari bo'lmasa ham ishlaydi — u holda **oflayn rejimda** ichki savol-javob bazasidan javob beradi.

Haqiqiy AI'ni yoqish uchun quyidagilardan birini bajaring va `npm run dev` ni qayta ishga tushiring:

```bash
ant auth login                 # brauzer orqali Claude Console hisobiga kirish (kalit kerak emas)
# yoki
cp .env.example .env           # va .env ichiga ANTHROPIC_API_KEY=... yozing
```

API kalit faqat server tomonida (`server/assistant.ts`, Vite middleware) ishlatiladi va brauzerga hech qachon yuborilmaydi.
`/api/assistant` endpointi `npm run dev` va `npm run preview` da ishlaydi; saytni statik hostingga joylasangiz,
shu endpointni alohida serverda ishga tushirish kerak (aks holda yordamchi oflayn rejimda ishlayveradi).
Yordamchi biladigan ma'lumotlar `server/knowledge.ts` da — saytga yangi funksiya qo'shsangiz, shu yerga ham yozing.

| Buyruq              | Vazifasi                                |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Dev server (hot reload bilan)           |
| `npm run build`     | Tiplarni tekshirish va production build |
| `npm run preview`   | Build natijasini lokal ko'rish          |
| `npm run typecheck` | Faqat TypeScript tekshiruvi             |

## Ro'yxatdan o'tish (Supabase Auth)

1. **Hudud va telefon** — mamlakat (kod avtomatik qo'yiladi), O'zbekiston uchun viloyat, telefon raqam (`90 123 45 67` formatida).
2. **Profil** — ism, familiya va profil rasmi.
3. **Email va parol** — Supabase'da hisob yaratiladi (`auth.signUp`), email tasdiqlashsiz.

Mavjud hisobga "Kirish" orqali email va parol bilan kiriladi.

## Backend (Supabase)

**Bir martalik sozlash:** Supabase → **SQL Editor** → New query → [supabase/schema.sql](supabase/schema.sql) ni to'liq joylab **Run**. Fayl qayta ishga tushirilsa ham xavfsiz.

| Jadval | Nima saqlanadi |
|---|---|
| `profiles` | Ism, familiya, @username, bio, avatar, hudud (ro'yxatdan o'tganda trigger yaratadi) |
| `user_phones` | Telefon raqam — boshqalarga ko'rinmaydi, faqat `find_user_by_phone()` orqali qidiriladi |
| `contacts` | Kimni kontaktga qo'shgansiz |
| `chats` / `chat_members` | Shaxsiy chat, guruh, kanal, saqlanganlar; a'zolar, ovozsiz/qadalgan, o'qilgan vaqti |
| `messages` | Xabarlar, reaksiyalar (`jsonb`), kanal postlari ko'rishlar soni |
| `stories` / `story_views` | 24 soatlik hikoyalar va kim ko'rgani |
| Storage `media` | Avatar, chat rasmlari va hikoyalar |

Hamma jadvalda **Row Level Security** yoqilgan: foydalanuvchi faqat o'zi a'zo bo'lgan chatlarni va xabarlarni ko'radi. Chat yaratish, a'zo qo'shish, reaksiya va "o'qildi" kabi amallar `security definer` RPC funksiyalari orqali bajariladi. Yangi xabarlar, a'zolar va hikoyalar **Realtime** orqali darhol keladi; "onlayn" va "yozmoqda..." — Realtime Presence/Broadcast. Brauzerda faqat qurilma sozlamalari (shrift, bildirishnomalar) saqlanadi.

**Sozlash:** `.env` faylida `VITE_SUPABASE_URL` va `VITE_SUPABASE_PUBLISHABLE_KEY`. Supabase panelida **Authentication → Sign In / Providers → Email → "Confirm email"** o'chirilgan bo'lishi kerak, aks holda ro'yxatdan o'tishda shu haqda xato chiqadi.

## Imkoniyatlar

**Chatlar, kontaktlar, guruhlar, kanallar**
- Qidiruv, filtr (Barchasi / O'qilmaganlar / Guruhlar / Kanallar), chatni qadash, ovozsiz qilish
- ☰ menyu: Mening profilim, Kontakt qo'shish, Yangi guruh, Yangi kanal, Kontaktlar, Saqlangan xabarlar, Sozlamalar, Chiqish
- ✎ tugmasi: Yangi xabar / Yangi guruh / Yangi kanal / Kontakt qo'shish
- **Kontakt qo'shish:** ism, familiya, mamlakat va telefon raqam — kontakt ro'yxatga tushadi va u bilan chat ochiladi
- **Guruh:** a'zolarni tanlash → nom va rasm; keyin sarlavha orqali a'zo qo'shish
- **Kanal:** nom, tavsif, rasm, ommaviy havola (`suhbat.uz/...`) → obunachilar. Faqat egasi post yozadi, postlarda 👁 ko'rishlar soni;
  obuna bo'lingan kanalda yozish maydoni o'rnida "Ovozsiz qilish" tugmasi (namuna: «Texno Olam» kanali)
- Chat sarlavhasi bosilganda ma'lumot oynasi: telefon, username, bio, a'zolar, a'zo qo'shish, guruhdan chiqish

**Xabarlar**
- **Enter** — yuborish, **Shift+Enter** — yangi qator (sozlamalarda Ctrl+Enter'ga almashtirish mumkin)
- O'ng tugma (yoki xabar ustidagi "⋯") menyusi: javob berish, nusxa olish, tahrirlash, saqlanganlarga qo'shish, o'chirish
- Javob iqtibosi bosilsa asl xabarga o'tadi; tahrirlangan xabarda "tahrirlangan" belgisi
- Rasmni yuborishdan oldin ko'rish va izoh qo'shish, fayl biriktirish, emoji, ovozli xabar (simulyatsiya)
- Reaksiyalar, `@Ism` eslatmalari, rasmni to'liq ekranda ko'rish
- Xabar yuborilgach 1–2 soniyada a'zolardan avtomatik javob keladi ("... yozmoqda" bilan), boshqa chatga kelsa bildirishnoma chiqadi

**Hikoyalar**
- Yuqoridagi qatorda do'stlar hikoyalari (ko'rilmaganlar binafsha, ko'rilganlar kulrang halqada)
- Ko'ruvchi: avtomatik o'tish, ←/→, bosib turish — pauza, hikoyaga javob yozish
- "+" orqali rasm tanlab, izoh bilan o'z hikoyangizni joylash va o'chirish

**AI yordamchi** (✨ dumaloq tugma, har sahifada, ro'yxatdan o'tishda ham)
- Sayt haqidagi savollarga o'zbek tilida javob beradi, tayyor savol tugmalari bor
- Javob oqim (streaming) ko'rinishida yoziladi; ulanish bo'lmasa ichki bazadan javob beradi

**Sozlamalar**
- Profilni tahrirlash: rasm, ism, familiya, `@username`, bio
- Bildirishnomalar: yoqish/o'chirish, ovoz, xabar matnini ko'rsatish
- Maxfiylik: so'nggi faollik, telefon raqam, profil rasmi — Hamma / Kontaktlarim / Hech kim
- Chat sozlamalari: xabar shrift o'lchami (12–20px), Enter bilan yuborish
- Ma'lumotlar: egallangan joy, barcha suhbatlarni tozalash, demo ma'lumotlarni tiklash

## Tuzilma

```
src/
├── App.tsx                    # Ro'yxatdan o'tish tekshiruvi, layout, responsivlik
├── (../server/)               # assistant.ts — Claude API endpointi, knowledge.ts — yordamchi bilimlari
├── types.ts                   # User, Profile, Settings, Chat, Message, Story ...
├── locales/uz.ts              # BARCHA UI matnlari
├── data/                      # Mock ma'lumotlar: users, chats, messages, stories, media, countries
├── store/useChatStore.ts      # Zustand store + localStorage + avtomatik javoblar
├── hooks/                     # useMediaQuery, useDismiss, useUser
├── lib/                       # Vaqt, rasm siqish, to'lqin shakli, hikoyalar, ovoz
└── components/
    ├── auth/                  # AuthScreen, PhoneStep, CodeStep, ProfileStep
    ├── settings/              # SettingsView va bo'limlar
    ├── stories/               # StoryViewer, AddStoryModal
    ├── assistant/             # AssistantWidget — AI yordamchi
    ├── ui/                    # Modal, ConfirmDialog, Field, Toggle, AvatarPicker, Tooltip, Flag ...
    ├── Sidebar.tsx, MainMenu.tsx, StoriesRow.tsx, ChatList.tsx, ChatListItem.tsx
    ├── ChatWindow.tsx, ChatHeader.tsx, ChatInfoModal.tsx
    ├── MessageList.tsx, MessageBubble.tsx, MessageContextMenu.tsx, MessageInput.tsx
    ├── ImageMessage.tsx, VoiceMessage.tsx, ReactionChips.tsx, PhotoSendModal.tsx
    ├── ChannelPost.tsx, AddContactModal.tsx, NewChannelModal.tsx
    └── ContactsModal.tsx, NewGroupModal.tsx, Toaster.tsx, Lightbox.tsx, Avatar.tsx
```

## Responsivlik

| Ekran                     | Ko'rinish                                                |
| ------------------------- | -------------------------------------------------------- |
| Desktop/noutbuk (≥1024px) | Butun ekran: chatlar ro'yxati (340–380px) + suhbat oynasi |
| Planshet/mobil (<1024px)  | Bitta ekran: ro'yxat → suhbat ("←" bilan)                |

## Accessibility

- Ikonka tugmalarida o'zbekcha `aria-label`, rasmlarda `alt`
- Klaviatura: Tab, chatlar ro'yxatida ↑/↓, menyularda ↑/↓, Escape bilan yopish, hikoyalarda ←/→/Probel
- Ko'rinadigan fokus halqasi, dialoglarda fokus tuzog'i, `prefers-reduced-motion` qo'llab-quvvatlanadi

## Boshqa til qo'shish

`src/locales/uz.ts` ni nusxalab (masalan `ru.ts`) tarjima qiling va `src/locales/index.ts` da `export const t = ru;` deb almashtiring.
