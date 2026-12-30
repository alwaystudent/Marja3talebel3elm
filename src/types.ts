export type TaxonomyCategory =
  | 'arkan'
  | 'wajibat'
  | 'shurut'
  | 'sunan'
  | 'taqsimat'
  | 'qawaid'
  | 'taarif'
  | 'mawani';

export type BookType =
  | 'متن'
  | 'شرح'
  | 'حاشية'
  | 'موسوعة'
  | 'منظومة'
  | 'مختصر'
  | 'تفسير'
  | 'حديث';

export interface BreakdownItem {
  title: string;
  detail: string;
  category: TaxonomyCategory;
}

export interface Discipline {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Term {
  id: string;
  title: string;
  disciplineId: string;
  category: TaxonomyCategory;
  linguisticDef: string;
  technicalDef: string;
  evidence: string;
  sourceCitation: string;
  scholarName: string;
  bookTitle: string;
  madhhabOrEra: string;
  breakdownTitle: string;
  breakdown: BreakdownItem[];
  tags: string[];
  featured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TermComment {
  id: string;
  termId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Scholar {
  id: string;
  name: string;
  kunya: string;
  era: string;
  years: string;
  school: string;
  specialty: string;
  biography: string;
  notableWorks: string[];
  quote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  disciplineId: string;
  bookType: BookType;
  century: string;
  volumes: string;
  editionNote: string;
  summary: string;
  keyTopics: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TermNote {
  userId: string;
  termId: string;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Bookmark {
  userId: string;
  termId: string;
  createdAt?: unknown;
}

export type ActiveTab = 'terms' | 'disciplines' | 'scholars' | 'books' | 'sources' | 'bookmarks' | 'admin';

export type PrintMode =
  | { type: 'none' }
  | { type: 'single-term'; term: Term; includeNote: boolean }
  | { type: 'terms-catalog'; terms: Term[]; title: string; subtitle: string; includeNotes: boolean }
  | { type: 'scholars-catalog'; scholars: Scholar[]; title: string }
  | { type: 'books-catalog'; books: Book[]; title: string };

/** Verbatim length and regex constraints synced with firebase-blueprint.json & firestore.rules */
export const LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 64,
  DISCIPLINE_NAME: 80,
  DISCIPLINE_SUBTITLE: 200,
  TERM_TITLE: 120,
  TERM_LINGUISTIC: 600,
  TERM_TECHNICAL: 1600,
  TERM_EVIDENCE: 1000,
  TERM_CITATION: 240,
  TERM_SCHOLAR: 120,
  TERM_BOOK: 160,
  TERM_ERA: 80,
  TERM_BREAKDOWN_TITLE: 120,
  TERM_BREAKDOWN_ITEMS: 25,
  TERM_BREAKDOWN_ITEM_TITLE: 140,
  TERM_BREAKDOWN_ITEM_DETAIL: 600,
  TERM_TAGS_MAX: 10,
  COMMENT_CONTENT: 1200,
  AUTHOR_NAME: 80,
  NOTE_CONTENT: 2000,
  SCHOLAR_NAME: 120,
  SCHOLAR_KUNYA: 100,
  SCHOLAR_ERA: 80,
  SCHOLAR_YEARS: 60,
  SCHOLAR_SCHOOL: 80,
  SCHOLAR_SPECIALTY: 120,
  SCHOLAR_BIO: 2000,
  SCHOLAR_WORKS_MAX: 15,
  SCHOLAR_QUOTE: 400,
  BOOK_TITLE: 160,
  BOOK_AUTHOR: 120,
  BOOK_CENTURY: 60,
  BOOK_VOLUMES: 40,
  BOOK_EDITION: 160,
  BOOK_SUMMARY: 1200,
  BOOK_TOPICS_MAX: 12,
} as const;

export const BOOK_TYPES: BookType[] = [
  'متن',
  'شرح',
  'حاشية',
  'موسوعة',
  'منظومة',
  'مختصر',
  'تفسير',
  'حديث',
];

export interface CategoryMeta {
  key: TaxonomyCategory;
  label: string;
  shortLabel: string;
  description: string;
  swatch: string;
  textClass: string;
  surfaceClass: string;
  borderClass: string;
  printBg: string;
  printText: string;
  printBorder: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    key: 'arkan',
    label: 'أركان',
    shortLabel: 'ركن',
    description: 'ما لا يتم الشيء إلا به وكان جزءاً من حقيقته وماهيته.',
    swatch: '#0F766E',
    textClass: 'text-[#0B5C55]',
    surfaceClass: 'bg-[#E2F4F2]',
    borderClass: 'border-[#9AD4CE]',
    printBg: '#E2F4F2',
    printText: '#0B5C55',
    printBorder: '#9AD4CE',
  },
  {
    key: 'wajibat',
    label: 'واجبات',
    shortLabel: 'واجب',
    description: 'ما يطلب فعله طلباً جازماً، ويثاب فاعله ويعاقب تاركه أو يجبره ببدل.',
    swatch: '#B45309',
    textClass: 'text-[#8F4006]',
    surfaceClass: 'bg-[#FDF0DD]',
    borderClass: 'border-[#EAC48A]',
    printBg: '#FDF0DD',
    printText: '#8F4006',
    printBorder: '#EAC48A',
  },
  {
    key: 'shurut',
    label: 'شروط',
    shortLabel: 'شرط',
    description: 'ما يلزم من عدمه العدم ولا يلزم من وجوده وجود ولا عدم لذاته.',
    swatch: '#1E56A0',
    textClass: 'text-[#16417B]',
    surfaceClass: 'bg-[#E5EFFB]',
    borderClass: 'border-[#9EC0EA]',
    printBg: '#E5EFFB',
    printText: '#16417B',
    printBorder: '#9EC0EA',
  },
  {
    key: 'sunan',
    label: 'سنن ومستحبات',
    shortLabel: 'سنة',
    description: 'ما يثاب على فعله امتثالاً ولا يعاقب على تركه، وبه يكمل العمل.',
    swatch: '#0E7490',
    textClass: 'text-[#0A5A70]',
    surfaceClass: 'bg-[#E1F3F7]',
    borderClass: 'border-[#93CFE0]',
    printBg: '#E1F3F7',
    printText: '#0A5A70',
    printBorder: '#93CFE0',
  },
  {
    key: 'taqsimat',
    label: 'تقسيمات وأنواع',
    shortLabel: 'تقسيم',
    description: 'التفريعات المنهجية التي تبين أقسام المسألة ومراتبها عند أهل الفن.',
    swatch: '#6B3FA0',
    textClass: 'text-[#522D7E]',
    surfaceClass: 'bg-[#F0E9F9]',
    borderClass: 'border-[#C7B0E5]',
    printBg: '#F0E9F9',
    printText: '#522D7E',
    printBorder: '#C7B0E5',
  },
  {
    key: 'qawaid',
    label: 'قواعد وضوابط',
    shortLabel: 'قاعدة',
    description: 'أحكام كلية يتعرف منها على أحكام جزئيات كثيرة في باب أو أبواب متعددة.',
    swatch: '#A8421B',
    textClass: 'text-[#843213]',
    surfaceClass: 'bg-[#FCEAE3]',
    borderClass: 'border-[#E7B5A1]',
    printBg: '#FCEAE3',
    printText: '#843213',
    printBorder: '#E7B5A1',
  },
  {
    key: 'taarif',
    label: 'مصطلحات وتعريفات',
    shortLabel: 'تعريف',
    description: 'الحدود الجامعة المانعة لبيان معاني الألفاظ لغةً واصطلاحاً.',
    swatch: '#134E5E',
    textClass: 'text-[#0D3C49]',
    surfaceClass: 'bg-[#E3EFF2]',
    borderClass: 'border-[#9CC3CD]',
    printBg: '#E3EFF2',
    printText: '#0D3C49',
    printBorder: '#9CC3CD',
  },
  {
    key: 'mawani',
    label: 'مبطلات وموانع',
    shortLabel: 'مانع / مبطل',
    description: 'ما يلزم من وجوده عدم الحكم أو بطلان العبادة وفسادها.',
    swatch: '#A11D33',
    textClass: 'text-[#7E1426]',
    surfaceClass: 'bg-[#FCE7EB]',
    borderClass: 'border-[#E7A6B2]',
    printBg: '#FCE7EB',
    printText: '#7E1426',
    printBorder: '#E7A6B2',
  },
];

export const CATEGORY_MAP: Record<TaxonomyCategory, CategoryMeta> = CATEGORY_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<TaxonomyCategory, CategoryMeta>,
);

/** Unified rich deep olive-green gradient smoothly blended with warm earthy tones. */
const OLIVE_EARTH_GRADIENT =
  'linear-gradient(120deg, #4E613D 0%, #616B48 52%, #75654B 100%)';
const OLIVE_EARTH_BORDER = '#465637';

/** Returns a serene olive-green gradient blended with warm earthy sand tones, subtly keeping visual harmony across all headers. */
export function getEarthyHeaderGradient(_baseHex: string): string {
  return OLIVE_EARTH_GRADIENT;
}

/** Returns a subtle olive-earthy hairline border matching the header gradient. */
export function getEarthyHeaderBorder(_baseHex: string): string {
  return OLIVE_EARTH_BORDER;
}

export const EARTHY_TEAL_GRADIENT = OLIVE_EARTH_GRADIENT;
export const EARTHY_TEAL_BORDER = OLIVE_EARTH_BORDER;
export const EARTHY_SAPPHIRE_GRADIENT = OLIVE_EARTH_GRADIENT;
export const EARTHY_SAPPHIRE_BORDER = OLIVE_EARTH_BORDER;
