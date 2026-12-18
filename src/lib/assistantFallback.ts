/**
 * AI xizmati ulanmagan bo'lsa (API kalit yo'q, internet yo'q yoki sayt statik hostingda) —
 * kalit so'zlar bo'yicha tayyor javoblar. Matnlar server/knowledge.ts bilan mos.
 */
interface FaqEntry {
  keys: string[];
  answer: string;
}

const FAQ: FaqEntry[] = [
  {
    keys: ['kanal', 'kanalga', 'channel', 'obuna'],
    answer:
      "**Kanal yaratish:**\n1. ☰ menyu → \"Yangi kanal\" (yoki ✎ → \"Yangi kanal\").\n2. Kanal nomi, tavsif, rasm va ixtiyoriy ommaviy havola (suhbat.uz/...) kiriting, \"Keyingi\".\n3. Obunachilarni belgilang (ixtiyoriy) va \"Yaratish\" bosing.\n\nKanalda faqat siz post yozasiz, obunachilar o'qiydi va reaksiya qoldiradi; postlar ostida 👁 ko'rishlar soni chiqadi. Obunachi qo'shish — kanal sarlavhasini bosing → \"Obunachi qo'shish\".",
  },
  {
    keys: ['guruh', 'guruhga', 'group', "a'zo", 'azo'],
    answer:
      "**Guruh yaratish:**\n1. ☰ menyu → \"Yangi guruh\" (yoki ✎ → \"Yangi guruh\").\n2. A'zolarni belgilang va \"Keyingi\" bosing.\n3. Guruh nomi va rasmini kiriting, \"Yaratish\".\n\nKeyin a'zo qo'shish uchun guruh sarlavhasini bosing → \"A'zo qo'shish\". Chiqish — sarlavha yoki ⋮ menyu → \"Guruhdan chiqish\".",
  },
  {
    keys: ['kontakt', 'odam', "qo'sh", 'dost', "do'st", 'contact'],
    answer:
      "**Kontakt (odam) qo'shish:**\n1. ☰ menyu → \"Kontakt qo'shish\" (yoki ✎ → \"Kontakt qo'shish\").\n2. Ism, familiya, mamlakat va telefon raqamni kiriting.\n3. \"Qo'shish\" bosing — u bilan chat darhol ochiladi.\n\nOdam avval Suhbat'da **shu raqam bilan ro'yxatdan o'tgan** bo'lishi kerak. Username bo'yicha topish: \"Qidirish\"ga @username yozing.\n\nBarcha kontaktlar ☰ → \"Kontaktlar\" bo'limida turadi; ularni guruh va kanallarga ham qo'shish mumkin.",
  },
  {
    keys: ['hikoya', 'story', 'storis', 'stories'],
    answer:
      "**Hikoya joylash:** hikoyalar qatoridagi \"Hikoyam\" avataridagi **+** tugmasini bosing → rasm tanlang → izoh yozing → \"Joylash\".\n\n**Ko'rish:** do'stingiz avatarini bosing. Chap/o'ng tomonni bosish — oldingi/keyingi, bosib turish — pauza, pastdagi maydondan javob yozish mumkin. O'z hikoyangizni ochib 🗑 bilan o'chirasiz.",
  },
  {
    keys: ['tahrir', 'edit', "o'zgartir", 'ozgartir'],
    answer:
      "**Xabarni tahrirlash:** o'z xabaringizni sichqonchaning o'ng tugmasi bilan bosing (telefonda — uzoq bosing) yoki xabar ustidagi \"⋯\" → \"Tahrirlash\". Matnni o'zgartirib Enter bosing. Xabarda \"tahrirlangan\" yozuvi paydo bo'ladi.\n\nProfilni o'zgartirish esa: ☰ → Sozlamalar → \"Profilni tahrirlash\".",
  },
  {
    keys: ["o'chir", 'ochir', 'delete', 'tozala'],
    answer:
      "**O'chirish:**\n• Xabar — o'ng tugma (yoki \"⋯\") → \"O'chirish\".\n• Butun suhbat xabarlari — ⋮ menyu → \"Suhbatni tozalash\".\n• Chatning o'zi — ⋮ → \"Chatni o'chirish\" / \"Guruhdan chiqish\" / \"Kanaldan chiqish\".\n• Hammasi — Sozlamalar → Ma'lumotlar va xotira → \"Barcha suhbatlarni tozalash\".",
  },
  {
    keys: ['javob', 'reply', 'iqtibos'],
    answer:
      "**Xabarga javob berish:** xabarni o'ng tugma bilan bosing (yoki \"⋯\") → \"Javob berish\". Yozish maydoni ustida iqtibos chiqadi, matnni yozib Enter bosing. Iqtibos bosilsa asl xabarga o'tadi.",
  },
  {
    keys: ['kod', 'sms', 'tasdiq', "ro'yxat", 'royxat', 'telefon', 'raqam', 'register', 'hudud', 'viloyat', 'email', 'parol', 'kirish', 'login'],
    answer:
      "**Ro'yxatdan o'tish:**\n1. Hudud (mamlakat) va O'zbekiston uchun viloyatni tanlang, telefon raqamni kiriting.\n2. Ism va (ixtiyoriy) profil rasmini qo'yib \"Davom etish\" bosing.\n3. Email va parol (kamida 6 belgi) kiriting → \"Ro'yxatdan o'tish\". Email tasdiqlash yoki SMS kod **kerak emas**.\n\nHisobingiz bo'lsa — pastdagi **\"Kirish\"** havolasi orqali email va parol bilan kiring.",
  },
  {
    keys: ['profil', 'username', 'bio', 'ism', 'avatar'],
    answer:
      "**Profilni o'zgartirish:** ☰ → \"Mening profilim\" (yoki Sozlamalar → \"Profilni tahrirlash\"). U yerda profil rasmini (bosib almashtiriladi), ism, familiya, @username (kamida 5 belgi: a–z, 0–9, _) va bio'ni o'zgartirib \"Saqlash\" bosasiz. Telefon raqam va hudud o'zgarmaydi.",
  },
  {
    keys: ['rasm', 'foto', 'surat', 'fayl', 'photo', 'yubor'],
    answer:
      "**Rasm yoki fayl yuborish:** yozish maydonidagi 📎 qisqich tugmasini bosing va fayl tanlang. Rasm yuborishdan oldin ko'rinadi — izoh qo'shib \"Yuborish\" bosing. Bir nechta rasmni birdaniga tanlash mumkin. Yuborilgan rasm bosilsa to'liq ekranda ochiladi.",
  },
  {
    keys: ['ovoz', 'voice', 'mikrofon', 'audio'],
    answer:
      "**Ovozli xabar:** yozish maydoni bo'sh bo'lganda o'ngdagi 🎤 tugmani bosing — yozish boshlanadi, yana bosganda yuboriladi, 🗑 — bekor qilish. (Hozircha haqiqiy ovoz yozilmaydi, faqat davomiylik yuboriladi.) Ovozli xabarni ▶ tugmasi bilan tinglaysiz.",
  },
  {
    keys: ['reaksiya', 'emoji', 'smayl', 'reaction'],
    answer:
      "**Reaksiya:** xabar ustiga sichqonchani olib boring — 😀 😍 👍 🔥 😂 paneli chiqadi. Xabar ostidagi reaksiya chipini bosib qo'shasiz yoki olib tashlaysiz (sizniki binafsha chegarada). Matnga emoji qo'shish — yozish maydonidagi 😊 tugmasi.",
  },
  {
    keys: ['saqlan', 'saved', 'zakladka', 'bookmark'],
    answer:
      "**Saqlangan xabarlar** — shaxsiy bulutli xotira: ☰ → \"Saqlangan xabarlar\". Istalgan xabarni o'ng tugma (yoki \"⋯\") → \"Saqlanganlarga\" orqali shu yerga yuborasiz. U yerga o'zingiz ham eslatma yozishingiz mumkin.",
  },
  {
    keys: ['bildirish', 'notification', 'ovozsiz', 'mute', 'jim'],
    answer:
      "**Bildirishnomalar:** ☰ → Sozlamalar → \"Bildirishnomalar va ovozlar\" — yoqish/o'chirish, ovoz va xabar matnini ko'rsatish. Bitta chatni jim qilish: ⋮ menyu → \"Ovozsiz qilish\" yoki chat sarlavhasi → \"Bildirishnomalar\" tugmasi.",
  },
  {
    keys: ['sozlama', 'shrift', 'font', 'enter', 'maxfiy', 'privacy', 'til'],
    answer:
      "**Sozlamalar** (☰ → Sozlamalar):\n• Profilni tahrirlash\n• Bildirishnomalar va ovozlar\n• Maxfiylik — so'nggi faollik, telefon, profil rasmini kim ko'rishi\n• Chat sozlamalari — xabar shrift o'lchami, Enter bilan yuborish\n• Ma'lumotlar va xotira — suhbatlarni tozalash, hisobni o'chirish\n• Til — hozircha o'zbekcha",
  },
  {
    keys: ['qada', 'pin', 'tepaga'],
    answer: "**Chatni qadash:** chatni oching → ⋮ menyu → \"Chatni qadash\". Qadalgan chat ro'yxat tepasida turadi va yonida 📌 belgisi chiqadi.",
  },
  {
    keys: ['qidir', 'search', 'izla', 'top'],
    answer:
      "**Qidirish:** chap yuqoridagi \"Qidirish\" maydoni chatlarni nomi bo'yicha filtrlaydi, 3 ta harfdan keyin esa \"Global qidiruv\"da @username bo'yicha odamlar va ommaviy kanallar chiqadi. Chat ichidan qidirish uchun sarlavhadagi 🔍 tugmasini bosing. \"Xabarlar ⌄\" orqali O'qilmaganlar / Guruhlar / Kanallar filtri bor.",
  },
  {
    keys: ['chiq', 'logout', 'hisob'],
    answer:
      "**Hisobdan chiqish:** ☰ → \"Chiqish\" (yoki Sozlamalar → \"Chiqish\"). Chatlaringiz serverda qoladi — email va parol bilan qayta kirsangiz hammasi joyida bo'ladi.",
  },
  {
    keys: ['xabar yoz', 'yangi chat', 'yozish', 'chat och'],
    answer:
      "**Yangi chat ochish:** ✎ tugmasi → \"Yangi xabar\" yoki ☰ → \"Kontaktlar\", so'ng odamni tanlang. Xabar yozib Enter bosing (Shift+Enter — yangi qator).",
  },
  {
    keys: ['saqlanadi', 'xavfsiz', 'server', "ma'lumot", 'malumot', 'qurilma'],
    answer:
      "Profil, chatlar, xabarlar va hikoyalar **Suhbat serverida** saqlanadi — boshqa qurilmadan email va parol bilan kirsangiz ham hammasi ko'rinadi. Telefon raqamingiz boshqalarga ko'rsatilmaydi; u faqat sizni raqam orqali topish uchun ishlatiladi.",
  },
];

const DEFAULT_ANSWER =
  "Bu savolga aniq javob topa olmadim 🤔. Men quyidagilar bo'yicha yordam bera olaman:\n• Kontakt qo'shish, guruh va kanal yaratish\n• Xabar yuborish, tahrirlash, javob berish, o'chirish\n• Hikoya joylash va ko'rish\n• Profil va sozlamalar\n• Ro'yxatdan o'tish va hisobga kirish\n\nSavolni boshqacharoq yozib ko'ring, masalan: \"Kanal qanday yarataman?\"";

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’ʻʼ`]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ');

export function fallbackAnswer(question: string): string {
  const q = normalize(question);
  if (/^(salom|assalom|hello|hi|qalay)/.test(q.trim())) {
    return "Salom! 😊 Suhbat bo'yicha qanday savolingiz bor? Masalan: guruh yoki kanal yaratish, kontakt qo'shish, hikoya joylash.";
  }
  if (/rahmat|raxmat|thanks/.test(q)) return 'Arzimaydi! Yana savol bo‘lsa, bemalol so‘rang 🙌';
  let best: FaqEntry | null = null;
  let bestScore = 0;
  for (const entry of FAQ) {
    const score = entry.keys.reduce((acc, k) => acc + (q.includes(k) ? k.length : 0), 0);
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }
  return best ? best.answer : DEFAULT_ANSWER;
}
