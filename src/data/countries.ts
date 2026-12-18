export interface Country {
  code: string;
  name: string;
  dialCode: string;
  /** Kod siz telefon raqam uzunligi */
  phoneLength: number;
  /** Raqam guruhlari, masalan [2,3,2,2] → "90 123 45 67" */
  groups: number[];
}

export const countries: Country[] = [
  { code: 'UZ', name: "O'zbekiston", dialCode: '+998', phoneLength: 9, groups: [2, 3, 2, 2] },
  { code: 'KZ', name: "Qozog'iston", dialCode: '+7', phoneLength: 10, groups: [3, 3, 2, 2] },
  { code: 'KG', name: "Qirg'iziston", dialCode: '+996', phoneLength: 9, groups: [3, 3, 3] },
  { code: 'TJ', name: 'Tojikiston', dialCode: '+992', phoneLength: 9, groups: [2, 3, 2, 2] },
  { code: 'TM', name: 'Turkmaniston', dialCode: '+993', phoneLength: 8, groups: [2, 2, 2, 2] },
  { code: 'RU', name: 'Rossiya', dialCode: '+7', phoneLength: 10, groups: [3, 3, 2, 2] },
  { code: 'TR', name: 'Turkiya', dialCode: '+90', phoneLength: 10, groups: [3, 3, 2, 2] },
  { code: 'KR', name: 'Janubiy Koreya', dialCode: '+82', phoneLength: 10, groups: [2, 4, 4] },
  { code: 'AE', name: 'BAA', dialCode: '+971', phoneLength: 9, groups: [2, 3, 4] },
  { code: 'DE', name: 'Germaniya', dialCode: '+49', phoneLength: 11, groups: [3, 4, 4] },
  { code: 'GB', name: 'Buyuk Britaniya', dialCode: '+44', phoneLength: 10, groups: [4, 3, 3] },
  { code: 'US', name: 'AQSh', dialCode: '+1', phoneLength: 10, groups: [3, 3, 4] },
];

export const uzRegions = [
  'Toshkent shahri',
  'Toshkent viloyati',
  "Andijon viloyati",
  "Buxoro viloyati",
  "Farg'ona viloyati",
  'Jizzax viloyati',
  'Xorazm viloyati',
  'Namangan viloyati',
  'Navoiy viloyati',
  'Qashqadaryo viloyati',
  "Qoraqalpog'iston Respublikasi",
  'Samarqand viloyati',
  'Sirdaryo viloyati',
  'Surxondaryo viloyati',
];

export const getCountry = (code: string): Country => countries.find((c) => c.code === code) ?? countries[0];

/** "901234567" → "90 123 45 67" */
export const formatPhoneDigits = (digits: string, groups: number[]): string => {
  const parts: string[] = [];
  let i = 0;
  for (const g of groups) {
    if (i >= digits.length) break;
    parts.push(digits.slice(i, i + g));
    i += g;
  }
  if (i < digits.length) parts.push(digits.slice(i));
  return parts.join(' ');
};

export const formatFullPhone = (countryCode: string, digits: string) => {
  const c = getCountry(countryCode);
  return `${c.dialCode} ${formatPhoneDigits(digits, c.groups)}`;
};
