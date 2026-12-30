import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Download,
  FileDown,
  Filter,
  Layers,
  Library,
  LogIn,
  LogOut,
  Menu,
  ScrollText,
  Search,
  Share2,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { BookModal } from './components/BookModal';
import { PrintReport } from './components/PrintReport';
import { PWAInstallModal } from './components/PWAInstallModal';
import { ScholarModal } from './components/ScholarModal';
import { ShareModal } from './components/ShareModal';
import { SourcesDirectory } from './components/SourcesDirectory';
import { TermDetailModal } from './components/TermDetailModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import { SEED_BOOKS, SEED_DISCIPLINES, SEED_SCHOLARS, SEED_TERMS } from './data/seedData';
import {
  buildBookShareText,
  buildScholarShareText,
  buildTermShareText,
  normalizeArabic,
} from './lib/arabic';
import {
  checkIsAdminDoc,
  fetchBooks,
  fetchDisciplines,
  fetchScholars,
  fetchTerms,
  fetchUserBookmarks,
  fetchUserTermNotes,
  savePrivateUserProfile,
  toggleUserBookmark,
} from './lib/db';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  ActiveTab,
  Book,
  BOOK_TYPES,
  Bookmark as BookmarkRecord,
  CATEGORY_LIST,
  CATEGORY_MAP,
  Discipline,
  EARTHY_SAPPHIRE_BORDER,
  EARTHY_SAPPHIRE_GRADIENT,
  EARTHY_TEAL_BORDER,
  EARTHY_TEAL_GRADIENT,
  getEarthyHeaderBorder,
  getEarthyHeaderGradient,
  PrintMode,
  Scholar,
  TaxonomyCategory,
  Term,
  TermNote,
} from './types';

const LOGO_IMG = '/src/assets/images/khizanat_manuscript_logo_1798582596234.jpg';
const HERO_IMG = '/src/assets/images/islamic_hero_manuscript_1798579890714.jpg';
const GEOMETRY_IMG = '/src/assets/images/islamic_geometry_banner_1798579890942.jpg';
const LIBRARY_IMG = '/src/assets/images/scholar_library_shelves_1798579892685.jpg';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('terms');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Light theme only (clear any previously saved dark mode preference)
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      window.localStorage.removeItem('khizanat_theme');
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  // Close mobile right-side sidebar on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Direct PWA install prompt
  const { canPromptNatively, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [showInstallModal, setShowInstallModal] = useState(false);

  const handleInstallApp = async () => {
    setMobileMenuOpen(false);
    if (canPromptNatively) {
      const outcome = await install();
      if (outcome === 'accepted') {
        showToast('تم تثبيت تطبيق خزانة المصطلحات بنجاح على جهازك.');
      } else if (outcome === 'unavailable') {
        setShowInstallModal(true);
      }
      return;
    }
    setShowInstallModal(true);
  };

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Catalog data (falls back smoothly to bundled scholarly seed until admin seeds Firestore)
  const [disciplines, setDisciplines] = useState<Discipline[]>(SEED_DISCIPLINES);
  const [terms, setTerms] = useState<Term[]>(SEED_TERMS);
  const [scholars, setScholars] = useState<Scholar[]>(SEED_SCHOLARS);
  const [books, setBooks] = useState<Book[]>(SEED_BOOKS);
  const [isUsingLocalPreview, setIsUsingLocalPreview] = useState(true);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Private user state
  const [userNotes, setUserNotes] = useState<Record<string, TermNote>>({});
  const [userBookmarks, setUserBookmarks] = useState<Record<string, BookmarkRecord>>({});

  // Search & advanced filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<TaxonomyCategory | 'all'>('all');
  const [onlyWithEvidence, setOnlyWithEvidence] = useState(false);
  const [sortBy, setSortBy] = useState<'title' | 'category' | 'discipline'>('title');
  const [selectedBookType, setSelectedBookType] = useState<string>('all');
  const [selectedSchool, setSelectedSchool] = useState<string>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Modals & sharing
  const [activeTerm, setActiveTerm] = useState<Term | null>(null);
  const [activeScholar, setActiveScholar] = useState<Scholar | null>(null);
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [sharePayload, setSharePayload] = useState<{
    title: string;
    text: string;
    termForImage?: Term;
    disciplineName?: string;
  } | null>(null);

  // Print / PDF state
  const [printMode, setPrintMode] = useState<PrintMode>({ type: 'none' });

  // Broken image fallback tracking
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Toast feedback
  const [toastMessage, setToastMessage] = useState('');
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Keyboard shortcut '/' focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setActiveTerm(null);
        setActiveScholar(null);
        setActiveBook(null);
        setSharePayload(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Load public catalog from Firestore
  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [dbDisc, dbTerms, dbScholars, dbBooks] = await Promise.all([
        fetchDisciplines(),
        fetchTerms(),
        fetchScholars(),
        fetchBooks(),
      ]);
      const hasData = dbDisc.length > 0 || dbTerms.length > 0 || dbScholars.length > 0 || dbBooks.length > 0;
      if (hasData) {
        const normalizedTerms = dbTerms.map((t) => {
          if (
            t.id === 'iman-arkan' &&
            t.breakdown.length === 5 &&
            t.breakdown.some((b) => b.title.includes('اليوم الآخر') && b.title.includes('القدر'))
          ) {
            return {
              ...t,
              breakdown: t.breakdown.flatMap((b) =>
                b.title.includes('اليوم الآخر') && b.title.includes('القدر')
                  ? [
                      {
                        title: 'الإيمان باليوم الآخر',
                        detail: 'التصديق بالبعث بعد الموت والحساب والميزان والصراط والجنة والنار.',
                        category: 'arkan' as TaxonomyCategory,
                      },
                      {
                        title: 'الإيمان بالقدر خيره وشره',
                        detail: 'التصديق الجازم بمراتب القدر الأربع: العلم، والكتابة، والمشيئة، والخلق.',
                        category: 'arkan' as TaxonomyCategory,
                      },
                    ]
                  : [b],
              ),
            };
          }
          return t;
        });
        setDisciplines(dbDisc);
        setTerms(normalizedTerms);
        setScholars(dbScholars);
        setBooks(dbBooks);
        setIsUsingLocalPreview(false);
      } else {
        setDisciplines(SEED_DISCIPLINES);
        setTerms(SEED_TERMS);
        setScholars(SEED_SCHOLARS);
        setBooks(SEED_BOOKS);
        setIsUsingLocalPreview(true);
      }
    } catch {
      // Keep bundled scholarly seed visible if network/permissions momentarily fail
      setIsUsingLocalPreview(true);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  // Auth listener & private user data fetch
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (current) => {
      setUser(current);
      setAuthReady(true);
      if (current) {
        const isBootstrappedAdmin =
          current.emailVerified && current.email === BOOTSTRAPPED_ADMIN_EMAIL;
        const adminDoc = await checkIsAdminDoc(current.uid);
        setIsAdmin(Boolean(isBootstrappedAdmin || adminDoc));
        if (current.emailVerified) {
          void savePrivateUserProfile({
            uid: current.uid,
            displayName: current.displayName,
            email: current.email,
          }).catch(() => {});
        }
        try {
          const [notesMap, bookmarksMap] = await Promise.all([
            fetchUserTermNotes(current.uid),
            fetchUserBookmarks(current.uid),
          ]);
          setUserNotes(notesMap);
          setUserBookmarks(bookmarksMap);
        } catch {
          setUserNotes({});
          setUserBookmarks({});
        }
      } else {
        setIsAdmin(false);
        setUserNotes({});
        setUserBookmarks({});
      }
    });
    return unsub;
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('تم تسجيل الدخول بنجاح.');
    } catch {
      showToast('لم يكتمل تسجيل الدخول.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      showToast('تم تسجيل الخروج.');
      if (activeTab === 'admin' || activeTab === 'bookmarks') {
        setActiveTab('terms');
      }
    } catch {
      showToast('تعذر تسجيل الخروج.');
    }
  };

  const handleToggleBookmark = async (termId: string) => {
    if (!user) {
      void handleSignIn();
      return;
    }
    const currentlySaved = Boolean(userBookmarks[termId]);
    try {
      await toggleUserBookmark(user.uid, termId, !currentlySaved);
      setUserBookmarks((prev) => {
        const copy = { ...prev };
        if (currentlySaved) {
          delete copy[termId];
        } else {
          copy[termId] = { userId: user.uid, termId, createdAt: new Date() };
        }
        return copy;
      });
      showToast(currentlySaved ? 'أزيل المصطلح من المحفوظات.' : 'حُفظ المصطلح في قائمتك للمراجعة.');
    } catch {
      showToast('تعذر تحديث قائمة المحفوظات.');
    }
  };

  // Trigger print-to-PDF cleanly after PrintReport renders
  const triggerPrint = useCallback((mode: PrintMode) => {
    setPrintMode(mode);
    window.setTimeout(() => {
      window.print();
    }, 180);
  }, []);

  const disciplinesById = useMemo(() => {
    return disciplines.reduce<Record<string, Discipline>>((acc, d) => {
      acc[d.id] = d;
      return acc;
    }, {});
  }, [disciplines]);

  const uniqueSchools = useMemo(() => {
    const set = new Set<string>();
    scholars.forEach((s) => {
      if (s.school.trim()) set.add(s.school.trim());
    });
    return Array.from(set);
  }, [scholars]);

  const normalizedQuery = useMemo(() => normalizeArabic(searchQuery), [searchQuery]);

  const filteredTerms = useMemo(() => {
    const result = terms.filter((t) => {
      if (activeTab === 'bookmarks' && !userBookmarks[t.id]) return false;
      if (selectedDiscipline !== 'all' && t.disciplineId !== selectedDiscipline) return false;
      if (selectedCategory !== 'all' && t.category !== selectedCategory) return false;
      if (onlyWithEvidence && !t.evidence.trim()) return false;
      if (!normalizedQuery) return true;
      const haystack = normalizeArabic(
        [
          t.title,
          t.linguisticDef,
          t.technicalDef,
          t.evidence,
          t.scholarName,
          t.bookTitle,
          t.madhhabOrEra,
          t.tags.join(' '),
          t.breakdown.map((b) => `${b.title} ${b.detail}`).join(' '),
          disciplinesById[t.disciplineId]?.name || '',
        ].join(' '),
      );
      return haystack.includes(normalizedQuery);
    });

    result.sort((a, b) => {
      if (sortBy === 'category') {
        const ai = CATEGORY_LIST.findIndex((c) => c.key === a.category);
        const bi = CATEGORY_LIST.findIndex((c) => c.key === b.category);
        return ai - bi || a.title.localeCompare(b.title, 'ar');
      }
      if (sortBy === 'discipline') {
        const an = disciplinesById[a.disciplineId]?.sortOrder ?? 99;
        const bn = disciplinesById[b.disciplineId]?.sortOrder ?? 99;
        return an - bn || a.title.localeCompare(b.title, 'ar');
      }
      return a.title.localeCompare(b.title, 'ar');
    });

    return result;
  }, [
    terms,
    activeTab,
    userBookmarks,
    selectedDiscipline,
    selectedCategory,
    onlyWithEvidence,
    normalizedQuery,
    sortBy,
    disciplinesById,
  ]);

  const filteredScholars = useMemo(() => {
    return scholars.filter((s) => {
      if (selectedSchool !== 'all' && s.school.trim() !== selectedSchool) return false;
      if (!normalizedQuery) return true;
      const hay = normalizeArabic(
        [s.name, s.kunya, s.school, s.era, s.specialty, s.biography, s.notableWorks.join(' ')].join(' '),
      );
      return hay.includes(normalizedQuery);
    });
  }, [scholars, selectedSchool, normalizedQuery]);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (selectedDiscipline !== 'all' && b.disciplineId !== selectedDiscipline) return false;
      if (selectedBookType !== 'all' && b.bookType !== selectedBookType) return false;
      if (!normalizedQuery) return true;
      const hay = normalizeArabic(
        [b.title, b.author, b.bookType, b.century, b.summary, b.keyTopics.join(' ')].join(' '),
      );
      return hay.includes(normalizedQuery);
    });
  }, [books, selectedDiscipline, selectedBookType, normalizedQuery]);

  const navItems: { key: ActiveTab; label: string; icon: typeof BookOpen }[] = [
    { key: 'terms', label: 'المصطلحات', icon: BookOpen },
    { key: 'disciplines', label: 'الفنون', icon: Layers },
    { key: 'scholars', label: 'التراجم', icon: Users },
    { key: 'books', label: 'الكتب', icon: Library },
    { key: 'sources', label: 'المصادر', icon: ScrollText },
    { key: 'admin', label: 'لوحة التحكم', icon: SlidersHorizontal },
  ];

  const handleNavSelect = (key: ActiveTab) => {
    setActiveTab(key);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedDiscipline !== 'all' ||
    selectedCategory !== 'all' ||
    onlyWithEvidence ||
    selectedBookType !== 'all' ||
    selectedSchool !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedDiscipline('all');
    setSelectedCategory('all');
    setOnlyWithEvidence(false);
    setSelectedBookType('all');
    setSelectedSchool('all');
  };

  return (
    <>
      <div className="no-print min-h-screen flex flex-col md:flex-row bg-[#F8F6F1] dark:bg-[#0C161F] text-[#102A3E] dark:text-[#F4F1EB] transition-colors">
        {/* Desktop Right-Side Sidebar (first child in RTL naturally anchors to the right edge) */}
        <aside
          aria-label="القائمة الجانبية"
          className="hidden md:flex md:flex-col md:w-64 lg:w-[272px] shrink-0 md:sticky md:top-0 md:h-screen bg-[#FFFFFF] dark:bg-[#0E1A24] border-l border-[#E3DFD6] dark:border-[#213647] z-30"
        >
          {/* Enlarged Manuscript Logo & Brand Wordmark */}
          <div className="px-5 pt-6 pb-5 border-b border-[#EFECE4] dark:border-[#1B2E3E]">
            <button
              type="button"
              onClick={() => handleNavSelect('terms')}
              className="w-full inline-flex items-center gap-3.5 text-right whitespace-nowrap shrink-0 focus-visible:outline-2 rounded-xl group"
            >
              {!brokenImages[LOGO_IMG] && (
                <span className="w-14 h-14 rounded-xl overflow-hidden bg-[#F8F6F1] border border-[#E3DFD6] dark:border-[#B0893D]/45 inline-flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
                  <img
                    src={LOGO_IMG}
                    alt="شعار مخطوطة خزانة المصطلحات"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({ ...prev, [LOGO_IMG]: true }))}
                    className="w-full h-full object-cover scale-[1.45]"
                  />
                </span>
              )}
              <span className="font-display text-[1.45rem] font-bold text-[#134E5E] dark:text-[#DEC080] truncate">
                خزانة المصطلحات
              </span>
            </button>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                className="mt-4 w-full min-h-[40px] flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#D8C79F] dark:border-[#B0893D]/45 bg-[#FBF6EC] dark:bg-[#192B3A] text-sm font-semibold text-[#134E5E] dark:text-[#DEC080] hover:bg-[#F4ECDA] dark:hover:bg-[#203647] transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>تثبيت</span>
              </button>
            )}
          </div>

          {/* Vertical Navigation Links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="flex-1 overflow-y-auto px-3 py-5 space-y-1"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavSelect(item.key)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-lg border text-sm text-right transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#FBF6EC] dark:bg-[#192B3A] border-[#E5DAC2] dark:border-[#B0893D]/35 text-[#134E5E] dark:text-[#DEC080] font-semibold'
                      : 'border-transparent text-[#4F6778] dark:text-[#B3C1CE] font-medium hover:bg-[#F5F2EC] dark:hover:bg-[#152533] hover:text-[#102A3E] dark:hover:text-[#F4F1EB]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

            <div className="my-3 border-t border-[#EFECE4] dark:border-[#1B2E3E]" />

            <button
              type="button"
              onClick={() => handleNavSelect('bookmarks')}
              className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-sm text-right transition-colors whitespace-nowrap ${
                activeTab === 'bookmarks'
                  ? 'bg-[#FBF6EC] dark:bg-[#192B3A] border-[#E5DAC2] dark:border-[#B0893D]/35 text-[#134E5E] dark:text-[#DEC080] font-semibold'
                  : 'border-transparent text-[#4F6778] dark:text-[#B3C1CE] font-medium hover:bg-[#F5F2EC] dark:hover:bg-[#152533] hover:text-[#102A3E] dark:hover:text-[#F4F1EB]'
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Bookmark className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">المحفوظات</span>
              </span>
              <span className="text-xs tabular-nums text-[#738491] dark:text-[#8EA2B2]">
                {Object.keys(userBookmarks).length}
              </span>
            </button>
          </nav>

          {/* Bottom Sidebar Controls */}
          <div className="px-3 py-4 border-t border-[#EFECE4] dark:border-[#1B2E3E] space-y-2">
            {authReady && user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[40px] flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#D0CABD] dark:border-[#2C4357] text-xs font-medium text-[#102A3E] dark:text-[#F4F1EB] hover:bg-[#F0EDE6] dark:hover:bg-[#172838] transition-colors whitespace-nowrap"
                title={`مسجل باسم ${user.displayName || user.email}`}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">خروج ({user.displayName?.split(' ')[0] || 'حسابي'})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg btn-primary text-xs font-medium transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>تسجيل الدخول</span>
              </button>
            )}
          </div>
        </aside>

        {/* Mobile Compact Top Bar (menu trigger placed on the right edge in RTL) */}
        <header className="md:hidden sticky top-0 z-40 h-16 bg-[#FFFFFF]/92 dark:bg-[#0C161F]/92 backdrop-blur-md border-b border-[#E3DFD6] dark:border-[#213647]">
          <div className="h-full px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg border border-[#DDD8CE] dark:border-[#243A4C] text-[#102A3E] dark:text-[#F4F1EB] shrink-0"
                aria-label="فتح القائمة الجانبية"
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleNavSelect('terms')}
                className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 rounded-xl min-w-0"
              >
                {!brokenImages[LOGO_IMG] && (
                  <span className="w-11 h-11 rounded-xl overflow-hidden bg-[#F8F6F1] border border-[#E3DFD6] dark:border-[#B0893D]/45 inline-flex items-center justify-center shrink-0">
                    <img
                      src={LOGO_IMG}
                      alt="شعار مخطوطة خزانة المصطلحات"
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [LOGO_IMG]: true }))}
                      className="w-full h-full object-cover scale-[1.45]"
                    />
                  </span>
                )}
                <span className="font-display text-[1.15rem] sm:text-[1.35rem] font-bold text-[#134E5E] dark:text-[#DEC080] truncate">
                  خزانة المصطلحات
                </span>
              </button>
            </div>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[#D8C79F] dark:border-[#B0893D]/45 bg-[#FBF6EC] dark:bg-[#192B3A] text-xs font-semibold text-[#134E5E] dark:text-[#DEC080] hover:bg-[#F4ECDA] dark:hover:bg-[#203647] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>تثبيت</span>
              </button>
            )}
          </div>
        </header>

        {/* Mobile Right-Anchored Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="القائمة الجانبية">
            <div
              className="fixed inset-0 bg-[#081118]/50 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="fixed inset-y-0 right-0 w-72 max-w-[85vw] flex flex-col bg-[#FFFFFF] dark:bg-[#0E1A24] border-l border-[#E3DFD6] dark:border-[#213647] shadow-2xl">
              <div className="px-4 py-4 border-b border-[#EFECE4] dark:border-[#1B2E3E] flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-3 min-w-0">
                  {!brokenImages[LOGO_IMG] && (
                    <span className="w-12 h-12 rounded-xl overflow-hidden bg-[#F8F6F1] border border-[#E3DFD6] dark:border-[#B0893D]/45 inline-flex items-center justify-center shrink-0">
                      <img
                        src={LOGO_IMG}
                        alt="شعار مخطوطة خزانة المصطلحات"
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenImages((prev) => ({ ...prev, [LOGO_IMG]: true }))}
                        className="w-full h-full object-cover scale-[1.45]"
                      />
                    </span>
                  )}
                  <span className="font-display text-[1.3rem] font-bold text-[#134E5E] dark:text-[#DEC080] truncate">
                    خزانة المصطلحات
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#DDD8CE] dark:border-[#243A4C] text-[#102A3E] dark:text-[#F4F1EB] shrink-0"
                  aria-label="إغلاق القائمة الجانبية"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {navItems.map((item) => {
                  const active = activeTab === item.key;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleNavSelect(item.key)}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-4 py-3 rounded-lg border text-sm text-right transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FBF6EC] dark:bg-[#192B3A] border-[#E5DAC2] dark:border-[#B0893D]/35 text-[#134E5E] dark:text-[#DEC080] font-semibold'
                          : 'border-transparent text-[#234156] dark:text-[#E0E6EC] font-medium hover:bg-[#F5F2EC] dark:hover:bg-[#152533]'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <div className="my-3 border-t border-[#EFECE4] dark:border-[#1B2E3E]" />
                <button
                  type="button"
                  onClick={() => handleNavSelect('bookmarks')}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm text-right transition-colors whitespace-nowrap ${
                    activeTab === 'bookmarks'
                      ? 'bg-[#FBF6EC] dark:bg-[#192B3A] border-[#E5DAC2] dark:border-[#B0893D]/35 text-[#134E5E] dark:text-[#DEC080] font-semibold'
                      : 'border-transparent text-[#234156] dark:text-[#E0E6EC] font-medium hover:bg-[#F5F2EC] dark:hover:bg-[#152533]'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Bookmark className="w-[18px] h-[18px] shrink-0" />
                    <span>المحفوظات للمراجعة</span>
                  </span>
                  <span className="text-xs tabular-nums text-[#738491] dark:text-[#8EA2B2]">
                    {Object.keys(userBookmarks).length}
                  </span>
                </button>
              </nav>

              <div className="p-4 border-t border-[#EFECE4] dark:border-[#1B2E3E] space-y-2">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      void handleSignOut();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full min-h-[44px] py-2.5 rounded-lg border border-[#D0CABD] dark:border-[#2C4357] text-sm font-medium text-[#102A3E] dark:text-[#F4F1EB] flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>تسجيل الخروج ({user.displayName || 'مستخدم'})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      void handleSignIn();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full min-h-[44px] py-2.5 rounded-lg btn-primary text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>تسجيل الدخول بحساب Google</span>
                  </button>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* Primary Content Column (sits to the left of the right-hand sidebar in RTL) */}
        <div className="flex-1 min-w-0 flex flex-col">

        {/* Editorial Hero Band (shown on primary terms discovery tab) */}
        {activeTab === 'terms' && (
          <section className="border-b border-[#E3DFD6] dark:border-[#213647] islamic-lattice">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                <p className="text-xs font-medium text-[#96722D] dark:text-[#DEC080]">
                  موسوعة منهجية ملوّنة حسب الفنون والتقسيمات الشرعية
                </p>
                <p className="type-body text-[#4F6778] dark:text-[#B3C1CE] leading-loose max-w-[60ch]">
                  مرجع علمي هادئ للعين يجمع الحدود اللغوية والاصطلاحية والأدلة وتراجم العلماء وفهرس الكتب في مساحة واحدة، مع تمييز لوني واضح يسهل الاستحضار والمراجعة وتدوين الفوائد الخاصة.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => searchInputRef.current?.focus()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg btn-primary font-medium text-sm font-medium  transition-colors whitespace-nowrap"
                  >
                    <Search className="w-4 h-4" />
                    البحث في المصطلحات
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerPrint({
                        type: 'terms-catalog',
                        terms: filteredTerms,
                        title: 'موسوعة المصطلحات والتقسيمات الشرعية',
                        subtitle:
                          selectedDiscipline === 'all'
                            ? `إجمالي ${filteredTerms.length} مصطلحاً`
                            : `${disciplinesById[selectedDiscipline]?.name || ''} · ${filteredTerms.length} مصطلحاً`,
                        includeNotes: Boolean(user),
                      })
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#102A3E]/30 dark:border-[#B0893D]/35 text-[#102A3E] dark:text-[#DEC080] text-sm font-medium hover:bg-[#FBF6EC] dark:hover:bg-[#1E3345] transition-colors whitespace-nowrap"
                  >
                    <FileDown className="w-4 h-4" />
                    تصدير القائمة PDF
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative h-64 sm:h-72 lg:h-full min-h-[260px] rounded-xl overflow-hidden border border-[#E3DFD6] dark:border-[#273D50] bg-[#E9E6DF] dark:bg-[#152635]">
                  {!brokenImages[HERO_IMG] ? (
                    <img
                      src={HERO_IMG}
                      alt="مخطوطة ورقية وأدوات تدوين تراثية على ضوء المشربية"
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [HERO_IMG]: true }))}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#E8E1D3] dark:bg-[#142433]">
                      <BookOpen className="w-10 h-10 text-[#102A3E] dark:text-[#B0893D] mb-3" />
                      <span className="font-display text-2xl text-[#102A3E] dark:text-[#F4F1EB]">
                        خزانة المصطلحات
                      </span>
                    </div>
                  )}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#0A141D]/55 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-4 right-5 left-5 flex items-center justify-between text-xs text-[#F8F6F1] tabular-nums">
                    <span>{terms.length} مصطلحاً مفهرساً</span>
                    <span>{disciplines.length} فنون شرعية</span>
                    <span>{books.length} كتاباً مرجعياً</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Secondary section header banners */}
        {activeTab === 'disciplines' && (
          <section className="relative border-b border-[#E3DFD6] dark:border-[#213647] overflow-hidden">
            {!brokenImages[GEOMETRY_IMG] && (
              <img
                src={GEOMETRY_IMG}
                alt="زخرفة هندسية إسلامية هادئة"
                referrerPolicy="no-referrer"
                onError={() => setBrokenImages((prev) => ({ ...prev, [GEOMETRY_IMG]: true }))}
                className="absolute inset-0 w-full h-full object-cover opacity-20 dark:opacity-15"
              />
            )}
            <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <p className="text-xs text-[#96722D] dark:text-[#DEC080] mb-1">الفهرسة الموضوعية</p>
              <h1 className="type-section text-[#102A3E] dark:text-[#F4F1EB]">
                الفنون والعلوم الشرعية
              </h1>
              <p className="text-sm text-[#4F6778] dark:text-[#B3C1CE] mt-2 max-w-[60ch] leading-relaxed">
                تصفّح المصطلحات والكتب مصنّفة بحسب كل فن شرعي لتسهيل الدراسة المنهجية المتدرجة.
              </p>
            </div>
          </section>
        )}

        {activeTab === 'books' && (
          <section className="border-b border-[#E3DFD6] dark:border-[#213647] bg-[#F3F0EA]/70 dark:bg-[#101E2A]">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-9 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 space-y-2">
                <p className="text-xs text-[#96722D] dark:text-[#DEC080]">مكتبة المراجع المعتمدة</p>
                <h1 className="type-section text-[#102A3E] dark:text-[#F4F1EB]">
                  فهرس عناوين الكتب
                </h1>
                <p className="text-sm text-[#4F6778] dark:text-[#B3C1CE] leading-relaxed max-w-[60ch]">
                  دليل مختصر لأمهات المتون والشروح والموسوعات في كل فن، مع بيان المؤلف ونوع المصنف وأبرز موضوعاته.
                </p>
              </div>
              <div className="md:col-span-4 h-36 rounded-xl overflow-hidden border border-[#DDD8CE] dark:border-[#243A4C]">
                {!brokenImages[LIBRARY_IMG] ? (
                  <img
                    src={LIBRARY_IMG}
                    alt="خزانة كتب تراثية هادئة"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({ ...prev, [LIBRARY_IMG]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#E8E1D3] dark:bg-[#152635]" />
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'sources' && (
          <section className="relative border-b border-[#E3DFD6] overflow-hidden">
            {!brokenImages[GEOMETRY_IMG] && (
              <img
                src={GEOMETRY_IMG}
                alt="زخرفة هندسية إسلامية هادئة"
                referrerPolicy="no-referrer"
                onError={() => setBrokenImages((prev) => ({ ...prev, [GEOMETRY_IMG]: true }))}
                className="absolute inset-0 w-full h-full object-cover opacity-15"
              />
            )}
            <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <p className="text-xs text-[#96722D] mb-1">التوثيق والأمانة العلمية</p>
              <h1 className="type-section text-[#102A3E]">
                المصادر والمراجع المعتمدة
              </h1>
              <p className="text-sm text-[#4F6778] mt-2 max-w-[66ch] leading-relaxed">
                ثبت دقيق لكتب ومواقع علماء ومشايخ أهل السنة والجماعة بفهم سلف الأمة من المتقدمين والمتأخرين.
              </p>
            </div>
          </section>
        )}

        {/* Main workspace container */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
          {/* Workspace utility toolbar (theme switch, search, advanced filters, bookmarks, PDF) */}
          {activeTab !== 'admin' && activeTab !== 'sources' && (
            <div className="bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-4 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                {/* Search input */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#5A6B78] dark:text-[#90A4B5] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالمصطلح، التعريف، الدليل، اسم العالم، أو الكتاب... (اختصار /)"
                    className="w-full h-11 pr-10 pl-4 rounded-lg border border-[#DDD8CE] dark:border-[#273D50] bg-[#F8F6F1]/70 dark:bg-[#0C161F] text-sm text-[#102A3E] dark:text-[#F4F1EB] placeholder:text-[#6D7E8B] focus:outline-none focus:border-[#102A3E]"
                  />
                </div>

                {/* Compact single-line utility buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((v) => !v)}
                    className={`h-11 inline-flex items-center gap-1.5 px-3.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      showAdvancedFilters || hasActiveFilters
                        ? 'border-[#102A3E] bg-[#FBF6EC] dark:bg-[#1E3345] text-[#102A3E] dark:text-[#DEC080]'
                        : 'border-[#DDD8CE] dark:border-[#273D50] text-[#203D52] dark:text-[#E0E6EC] hover:bg-[#F0EDE6] dark:hover:bg-[#1C2F41]'
                    }`}
                  >
                    <Filter className="w-3.5 h-3.5" />
                    بحث متقدم
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab(activeTab === 'bookmarks' ? 'terms' : 'bookmarks')}
                    className={`h-11 inline-flex items-center gap-1.5 px-3.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                      activeTab === 'bookmarks'
                        ? 'border-transparent btn-primary font-medium'
                        : 'border-[#DDD8CE] dark:border-[#273D50] text-[#203D52] dark:text-[#E0E6EC] hover:bg-[#F0EDE6] dark:hover:bg-[#1C2F41]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    المحفوظات ({Object.keys(userBookmarks).length})
                  </button>
                </div>
              </div>

              {/* Advanced search filters panel */}
              {showAdvancedFilters && (
                <div className="pt-4 border-t border-[#E9E6DF] dark:border-[#1F3344] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5A6B78] dark:text-[#9CB0C0] mb-1">
                      تصفية حسب الفن
                    </label>
                    <select
                      value={selectedDiscipline}
                      onChange={(e) => setSelectedDiscipline(e.target.value)}
                      className="w-full h-10 rounded-lg border border-[#DDD8CE] dark:border-[#273D50] bg-white dark:bg-[#0C161F] px-3 text-xs"
                    >
                      <option value="all">جميع الفنون</option>
                      {disciplines.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeTab === 'scholars' ? (
                    <div>
                      <label className="block text-[11px] font-medium text-[#5A6B78] dark:text-[#9CB0C0] mb-1">
                        المذهب / المدرسة
                      </label>
                      <select
                        value={selectedSchool}
                        onChange={(e) => setSelectedSchool(e.target.value)}
                        className="w-full h-10 rounded-lg border border-[#DDD8CE] dark:border-[#273D50] bg-white dark:bg-[#0C161F] px-3 text-xs"
                      >
                        <option value="all">الجميع</option>
                        {uniqueSchools.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : activeTab === 'books' ? (
                    <div>
                      <label className="block text-[11px] font-medium text-[#5A6B78] dark:text-[#9CB0C0] mb-1">
                        نوع الكتاب
                      </label>
                      <select
                        value={selectedBookType}
                        onChange={(e) => setSelectedBookType(e.target.value)}
                        className="w-full h-10 rounded-lg border border-[#DDD8CE] dark:border-[#273D50] bg-white dark:bg-[#0C161F] px-3 text-xs"
                      >
                        <option value="all">جميع الأنواع</option>
                        {BOOK_TYPES.map((bt) => (
                          <option key={bt} value={bt}>
                            {bt}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5A6B78] dark:text-[#9CB0C0] mb-1">
                          التصنيف اللوني
                        </label>
                        <select
                          value={selectedCategory}
                          onChange={(e) =>
                            setSelectedCategory(e.target.value as TaxonomyCategory | 'all')
                          }
                          className="w-full h-10 rounded-lg border border-[#DDD8CE] dark:border-[#273D50] bg-white dark:bg-[#0C161F] px-3 text-xs"
                        >
                          <option value="all">كل التصنيفات</option>
                          {CATEGORY_LIST.map((c) => (
                            <option key={c.key} value={c.key}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5A6B78] dark:text-[#9CB0C0] mb-1">
                          الترتيب
                        </label>
                        <select
                          value={sortBy}
                          onChange={(e) =>
                            setSortBy(e.target.value as 'title' | 'category' | 'discipline')
                          }
                          className="w-full h-10 rounded-lg border border-[#DDD8CE] dark:border-[#273D50] bg-white dark:bg-[#0C161F] px-3 text-xs"
                        >
                          <option value="title">الترتيب الأبجدي</option>
                          <option value="category">حسب الأركان والتقسيمات</option>
                          <option value="discipline">حسب الفنون</option>
                        </select>
                      </div>
                    </>
                  )}

                  <div className="flex items-end justify-between gap-2 pb-1">
                    {(activeTab === 'terms' || activeTab === 'bookmarks') && (
                      <label className="inline-flex items-center gap-2 text-xs text-[#324F63] dark:text-[#C5D0DA] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={onlyWithEvidence}
                          onChange={(e) => setOnlyWithEvidence(e.target.checked)}
                          className="accent-[#102A3E]"
                        />
                        بها دليل فقط
                      </label>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-xs font-medium text-[#993E4A] dark:text-[#E39EA7] hover:underline whitespace-nowrap"
                      >
                        مسح المرشحات
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Interactive Color-Coding Legend & Quick Filter Bar (for Terms / Bookmarks) */}
              {(activeTab === 'terms' || activeTab === 'bookmarks') && (
                <div className="pt-3 border-t border-[#E9E6DF] dark:border-[#213647] flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      selectedCategory === 'all'
                        ? 'bg-[#102A3E] text-white border-[#102A3E] dark:bg-[#F4F1EB] dark:text-[#0C161F] dark:border-[#F4F1EB]'
                        : 'border-[#DDD8CE] dark:border-[#273D50] text-[#4D6677] dark:text-[#B3C1CE] hover:bg-[#F0EDE6] dark:hover:bg-[#1C2F41]'
                    }`}
                  >
                    الكل ({terms.length})
                  </button>
                  {CATEGORY_LIST.map((cat) => {
                    const count = terms.filter((t) => t.category === cat.key).length;
                    const active = selectedCategory === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setSelectedCategory(active ? 'all' : cat.key)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap tabular-nums ${
                          active
                            ? `${cat.surfaceClass} ${cat.borderClass} ${cat.textClass}`
                            : 'border-[#E3DFD6] dark:border-[#243A4C] text-[#3C596C] dark:text-[#C5D0DA] hover:bg-[#F3F0E9] dark:hover:bg-[#172838]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                          style={{ backgroundColor: cat.swatch }}
                          aria-hidden="true"
                        />
                        {cat.label}
                        <span className="opacity-70">{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TERMS & BOOKMARKS VIEW */}
          {(activeTab === 'terms' || activeTab === 'bookmarks') && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="type-section text-[#102A3E] dark:text-[#F4F1EB] tabular-nums">
                  {activeTab === 'bookmarks'
                    ? `المصطلحات المحفوظة للمراجعة (${filteredTerms.length})`
                    : `نتائج الفهرس (${filteredTerms.length})`}
                </h2>
                {filteredTerms.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerPrint({
                        type: 'terms-catalog',
                        terms: filteredTerms,
                        title:
                          activeTab === 'bookmarks'
                            ? 'المصطلحات المحفوظة للمراجعة'
                            : 'تقرير المصطلحات والتقسيمات الشرعية',
                        subtitle: `عدد المصطلحات: ${filteredTerms.length}`,
                        includeNotes: Boolean(user),
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#102A3E] dark:text-[#DEC080] hover:underline whitespace-nowrap"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    تصدير النتائج PDF
                  </button>
                )}
              </div>

              {loadingCatalog ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-56 rounded-xl bg-[#F0EDE6]/70 dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredTerms.length === 0 ? (
                <div className="py-16 px-6 text-center bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated space-y-3">
                  <p className="font-display text-2xl text-[#102A3E] dark:text-[#F4F1EB]">
                    {activeTab === 'bookmarks' && !user
                      ? 'سجّل دخولك للوصول إلى محفوظاتك وملاحظاتك الخاصة'
                      : 'لا توجد مصطلحات مطابقة لخيارات البحث الحالية'}
                  </p>
                  <p className="text-sm text-[#5A6B78] dark:text-[#9CB0C0]">
                    {activeTab === 'bookmarks' && !user
                      ? 'تُحفظ المصطلحات المفضلة والملاحظات الشخصية بأمان في حسابك.'
                      : 'جرّب تقليص كلمات البحث أو مسح المرشحات لعرض كامل الفهرس.'}
                  </p>
                  {activeTab === 'bookmarks' && !user ? (
                    <button
                      type="button"
                      onClick={handleSignIn}
                      className="mt-2 px-5 py-2.5 rounded-lg btn-primary font-medium text-xs font-medium"
                    >
                      تسجيل الدخول بحساب Google
                    </button>
                  ) : (
                    hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-2 px-5 py-2.5 rounded-lg border border-[#102A3E]/35 text-[#102A3E] dark:text-[#DEC080] text-xs font-medium"
                      >
                        عرض جميع المصطلحات
                      </button>
                    )
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredTerms.map((term) => {
                    const cat = CATEGORY_MAP[term.category];
                    const discName = disciplinesById[term.disciplineId]?.name || 'عام';
                    const isSaved = Boolean(userBookmarks[term.id]);
                    const hasNote = Boolean(userNotes[term.id]?.note);
                    return (
                      <article
                        key={term.id}
                        className="group flex flex-col bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#243A4C] hover:border-[#102A3E]/45 dark:hover:border-[#B0893D]/45 rounded-xl overflow-hidden transition-colors"
                      >
                        {/* Rich olive-green & earthy gradient taxonomy header band */}
                        <div
                          style={{
                            background: getEarthyHeaderGradient(cat.swatch),
                            borderColor: getEarthyHeaderBorder(cat.swatch),
                          }}
                          className="px-5 py-2.5 border-b flex items-center justify-between gap-2 text-xs text-white"
                        >
                          <div className="inline-flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/45"
                              style={{ backgroundColor: '#E07A2F' }}
                              aria-hidden="true"
                            />
                            <span className="font-bold truncate text-[#F5E4BC]">
                              {cat.label}
                            </span>
                            <span className="text-white/55" aria-hidden="true">·</span>
                            <span className="text-white/90 truncate">
                              {discName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleToggleBookmark(term.id)}
                            className="p-1 rounded text-white/85 hover:text-white hover:bg-white/15 shrink-0 transition-colors"
                            aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ للمراجعة'}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-4 h-4 text-[#F5E4BC]" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        {/* Card content */}
                        <button
                          type="button"
                          onClick={() => setActiveTerm(term)}
                          className="flex-1 text-right p-5 flex flex-col justify-between gap-4 focus-visible:outline-2"
                        >
                          <div className="space-y-2.5">
                            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB] group-hover:text-[#134E5E] dark:group-hover:text-[#DEC080] transition-colors">
                              {term.title}
                            </h3>
                            <p className="text-sm text-[#486375] dark:text-[#BCC8D4] leading-relaxed line-clamp-3">
                              {term.technicalDef}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#F0EDE6] dark:border-[#213647] flex items-center justify-between gap-2 text-xs text-[#5F707E] dark:text-[#98ABBC]">
                            <span className="truncate tabular-nums">
                              {term.breakdown.length > 0
                                ? `${term.breakdown.length} عناصر تفصيلية`
                                : term.bookTitle || 'بطاقة مصطلح'}
                              {hasNote ? ' · لديك ملاحظة' : ''}
                            </span>
                            <span className="text-[#102A3E] dark:text-[#DEC080] font-medium whitespace-nowrap">
                              التفاصيل
                            </span>
                          </div>
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* DISCIPLINES VIEW */}
          {activeTab === 'disciplines' && (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {disciplines.map((d) => {
                const termCount = terms.filter((t) => t.disciplineId === d.id).length;
                const bookCount = books.filter((b) => b.disciplineId === d.id).length;
                const sampleCats = Array.from(
                  new Set(terms.filter((t) => t.disciplineId === d.id).map((t) => t.category)),
                ).slice(0, 4);

                return (
                  <article
                    key={d.id}
                    className="bg-[#FFFFFF] border border-[#E3DFD6] rounded-2xl card-elevated overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      style={{
                        background: getEarthyHeaderGradient(d.accentColor),
                        borderColor: getEarthyHeaderBorder(d.accentColor),
                      }}
                      className="px-6 py-4 flex items-center justify-between gap-3 border-b text-white"
                    >
                      <div className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 ring-1 ring-white/45"
                          style={{ backgroundColor: '#E07A2F' }}
                          aria-hidden="true"
                        />
                        <h2 className="type-card-title text-white truncate">
                          {d.name}
                        </h2>
                      </div>
                      <span className="text-xs text-[#F5E4BC] whitespace-nowrap tabular-nums shrink-0">
                        {termCount} مصطلحاً · {bookCount} كتباً
                      </span>
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                      <p className="text-sm text-[#52697A] leading-relaxed">
                        {d.subtitle}
                      </p>

                    <div className="space-y-4">
                      {sampleCats.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A6B78] dark:text-[#9CB0C0]">
                          {sampleCats.map((ck, i) => (
                            <span key={ck} className="inline-flex items-center gap-1.5">
                              {i > 0 && <span aria-hidden="true">·</span>}
                              <span
                                className="w-2 h-2 rounded-[2px]"
                                style={{ backgroundColor: CATEGORY_MAP[ck].swatch }}
                                aria-hidden="true"
                              />
                              {CATEGORY_MAP[ck].label}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-2 pt-2 border-t border-[#F0EDE6] dark:border-[#213647]">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDiscipline(d.id);
                            setSelectedCategory('all');
                            setActiveTab('terms');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="flex-1 py-2 rounded-lg btn-primary font-medium text-xs font-medium  transition-colors"
                        >
                          تصفح المصطلحات
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDiscipline(d.id);
                            setActiveTab('books');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="flex-1 py-2 rounded-lg border border-[#DDD8CE] dark:border-[#273D50] text-xs font-medium text-[#102A3E] dark:text-[#F4F1EB] hover:bg-[#F0EDE6] dark:hover:bg-[#1C2F41] transition-colors"
                        >
                          كتب الفن
                        </button>
                      </div>
                    </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* SCHOLARS (TARAJIM) VIEW */}
          {activeTab === 'scholars' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="type-modal-title text-[#102A3E] dark:text-[#F4F1EB]">
                    تراجم الأئمة والعلماء ({filteredScholars.length})
                  </h1>
                  <p className="text-sm text-[#5A6B78] dark:text-[#9CB0C0] mt-1">
                    لمحات موجزة عن أبرز أعلام الفقه والأصول والحديث وعلوم القرآن ومؤلفاتهم الجامعة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerPrint({
                      type: 'scholars-catalog',
                      scholars: filteredScholars,
                      title: 'فهرس تراجم العلماء والأئمة',
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#102A3E] dark:text-[#DEC080] hover:underline whitespace-nowrap"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  تصدير التراجم PDF
                </button>
              </div>

              {filteredScholars.length === 0 ? (
                <div className="py-14 text-center bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated text-sm text-[#5A6B78] dark:text-[#9CB0C0]">
                  لا توجد تراجم مطابقة لبحثك.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredScholars.map((s) => (
                    <article
                      key={s.id}
                      className="bg-[#FFFFFF] border border-[#E3DFD6] hover:border-[#134E5E]/50 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
                    >
                      <div
                        style={{ background: EARTHY_TEAL_GRADIENT, borderColor: EARTHY_TEAL_BORDER }}
                        className="px-6 py-2.5 border-b flex items-center justify-between gap-3 text-xs text-white"
                      >
                        <span className="font-semibold text-[#F5E4BC] truncate">
                          {s.school || 'عالم شرعي'}
                        </span>
                        {s.years && (
                          <span className="text-white/90 whitespace-nowrap tabular-nums shrink-0">
                            {s.years}
                          </span>
                        )}
                      </div>

                      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveScholar(s)}
                          className="text-right type-card-title text-[#102A3E] hover:text-[#134E5E] transition-colors"
                        >
                          {s.name}
                        </button>
                        {s.kunya && (
                          <p className="text-xs text-[#5A6B78]">{s.kunya}</p>
                        )}
                        <p className="text-sm text-[#466173] leading-relaxed line-clamp-3">
                          {s.biography}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#F0EDE6] flex items-center justify-between gap-3 text-xs">
                        <span className="text-[#5E6F7D] dark:text-[#98ABBC] truncate">
                          {s.specialty}
                        </span>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setSharePayload({
                                title: s.name,
                                text: buildScholarShareText(s),
                              })
                            }
                            className="text-[#5A6B78] dark:text-[#9CB0C0] hover:text-[#102A3E] dark:hover:text-[#DEC080]"
                            aria-label={`مشاركة ترجمة ${s.name}`}
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveScholar(s)}
                            className="font-medium text-[#102A3E] dark:text-[#DEC080] hover:underline"
                          >
                            قراءة الترجمة
                          </button>
                        </div>
                      </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* BOOKS INDEX VIEW */}
          {activeTab === 'books' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#5A6B78] dark:text-[#9CB0C0] tabular-nums">
                  إجمالي الكتب المعروضة: {filteredBooks.length}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    triggerPrint({
                      type: 'books-catalog',
                      books: filteredBooks,
                      title: 'فهرس عناوين الكتب والمراجع الشرعية',
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#102A3E] dark:text-[#DEC080] hover:underline whitespace-nowrap"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  تصدير فهرس الكتب PDF
                </button>
              </div>

              {filteredBooks.length === 0 ? (
                <div className="py-14 text-center bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated text-sm text-[#5A6B78] dark:text-[#9CB0C0]">
                  لا توجد كتب مطابقة لمعايير البحث.
                </div>
              ) : (
                <div className="bg-[#FFFFFF] border border-[#E3DFD6] rounded-2xl card-elevated overflow-hidden">
                  <div
                    style={{
                      background: EARTHY_SAPPHIRE_GRADIENT,
                      borderColor: EARTHY_SAPPHIRE_BORDER,
                    }}
                    className="px-5 sm:px-6 py-3 flex items-center justify-between gap-3 border-b text-white"
                  >
                    <span className="text-sm font-semibold text-white">
                      فهرس الكتب والمراجع
                    </span>
                    <span className="text-xs font-medium text-[#F5E4BC] tabular-nums whitespace-nowrap">
                      {filteredBooks.length} كتاباً
                    </span>
                  </div>
                  <div className="divide-y divide-[#E9E6DF]">
                  {filteredBooks.map((book, idx) => {
                    const discName = disciplinesById[book.disciplineId]?.name || 'عام';
                    return (
                      <article
                        key={book.id}
                        className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8F6F1]/70 dark:hover:bg-[#172838]/70 transition-colors"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="text-xs text-[#8C6928] dark:text-[#DEC080] tabular-nums">
                            {String(idx + 1).padStart(2, '0')} · {discName} · {book.bookType}
                            {book.century ? ` · ${book.century}` : ''}
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveBook(book)}
                            className="text-right type-card-title text-[#102A3E] dark:text-[#F4F1EB] hover:text-[#134E5E] dark:hover:text-[#DEC080] transition-colors"
                          >
                            {book.title}
                          </button>
                          <p className="text-xs text-[#5A6B78] dark:text-[#9CB0C0]">
                            {book.author}
                            {book.volumes ? ` · ${book.volumes}` : ''}
                            {book.editionNote ? ` · ${book.editionNote}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setSharePayload({
                                title: book.title,
                                text: buildBookShareText(book, discName),
                              })
                            }
                            className="p-2 rounded-lg text-[#5A6B78] dark:text-[#9CB0C0] hover:bg-[#F0EDE6] dark:hover:bg-[#213647]"
                            aria-label={`مشاركة ${book.title}`}
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveBook(book)}
                            className="px-4 py-2 rounded-lg border border-[#102A3E]/30 dark:border-[#B0893D]/35 text-xs font-medium text-[#102A3E] dark:text-[#DEC080] hover:bg-[#FBF6EC] dark:hover:bg-[#1E3345] whitespace-nowrap"
                          >
                            بطاقة الكتاب
                          </button>
                        </div>
                      </article>
                    );
                  })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* SOURCES & REFERENCES VIEW */}
          {activeTab === 'sources' && (
            <SourcesDirectory disciplines={disciplines} disciplinesById={disciplinesById} />
          )}

          {/* ADMIN DASHBOARD VIEW */}
          {activeTab === 'admin' && (
            <AdminDashboard
              user={user}
              isAdmin={isAdmin}
              isUsingLocalPreview={isUsingLocalPreview}
              disciplines={disciplines}
              terms={terms}
              scholars={scholars}
              books={books}
              onSignIn={handleSignIn}
              onRefreshAll={loadCatalog}
              onExportTermsPdf={() =>
                triggerPrint({
                  type: 'terms-catalog',
                  terms,
                  title: 'الموسوعة الكاملة للمصطلحات والتقسيمات الشرعية',
                  subtitle: `إجمالي ${terms.length} مصطلحاً`,
                  includeNotes: false,
                })
              }
              onExportScholarsPdf={() =>
                triggerPrint({
                  type: 'scholars-catalog',
                  scholars,
                  title: 'فهرس تراجم العلماء والأئمة',
                })
              }
              onExportBooksPdf={() =>
                triggerPrint({
                  type: 'books-catalog',
                  books,
                  title: 'فهرس عناوين الكتب والمراجع',
                })
              }
              onToast={showToast}
            />
          )}
        </main>

        {/* Quiet scholarly footer */}
        <footer className="border-t border-[#E3DFD6] dark:border-[#213647] py-8 mt-8">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5E6F7D] dark:text-[#93A7B8]">
            <div className="inline-flex items-center gap-3">
              {!brokenImages[LOGO_IMG] && (
                <span className="w-12 h-12 rounded-xl overflow-hidden bg-[#F8F6F1] border border-[#E3DFD6] dark:border-[#B0893D]/45 inline-flex items-center justify-center shrink-0">
                  <img
                    src={LOGO_IMG}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.45]"
                  />
                </span>
              )}
              <span className="font-display text-lg text-[#102A3E] dark:text-[#DEC080]">
                خزانة المصطلحات
              </span>
            </div>
            <div>موسوعة المصطلحات والتقسيمات الشرعية والفنون وتراجم العلماء وفهرس الكتب</div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('sources');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#102A3E]"
              >
                المصادر والمراجع
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#102A3E]"
              >
                لوحة التحكم
              </button>
            </div>
          </div>
        </footer>
        </div>

        {/* Modals */}
        {activeTerm && (
          <TermDetailModal
            term={activeTerm}
            disciplineName={disciplinesById[activeTerm.disciplineId]?.name || 'عام'}
            user={user}
            isAdmin={isAdmin}
            isBookmarked={Boolean(userBookmarks[activeTerm.id])}
            existingNote={userNotes[activeTerm.id]}
            isUsingLocalPreview={isUsingLocalPreview}
            onClose={() => setActiveTerm(null)}
            onSignIn={handleSignIn}
            onToggleBookmark={handleToggleBookmark}
            onShare={(t) => {
              const disc = disciplinesById[t.disciplineId]?.name || 'عام';
              setSharePayload({
                title: t.title,
                text: buildTermShareText(t, disc),
                termForImage: t,
                disciplineName: disc,
              });
            }}
            onExportPdf={(t, includeNote) =>
              triggerPrint({ type: 'single-term', term: t, includeNote })
            }
            onOpenSources={() => {
              setActiveTerm(null);
              handleNavSelect('sources');
            }}
            onNoteSaved={(termId, saved) => {
              setUserNotes((prev) => {
                const copy = { ...prev };
                if (saved) copy[termId] = saved;
                else delete copy[termId];
                return copy;
              });
            }}
            onToast={showToast}
          />
        )}

        {activeScholar && (
          <ScholarModal
            scholar={activeScholar}
            onClose={() => setActiveScholar(null)}
            onShare={(s) =>
              setSharePayload({
                title: s.name,
                text: buildScholarShareText(s),
              })
            }
          />
        )}

        {activeBook && (
          <BookModal
            book={activeBook}
            disciplineName={disciplinesById[activeBook.disciplineId]?.name || 'عام'}
            onClose={() => setActiveBook(null)}
            onShare={(b) =>
              setSharePayload({
                title: b.title,
                text: buildBookShareText(b, disciplinesById[b.disciplineId]?.name || 'عام'),
              })
            }
          />
        )}

        {sharePayload && (
          <ShareModal
            title={sharePayload.title}
            shareText={sharePayload.text}
            termForImage={sharePayload.termForImage}
            disciplineName={sharePayload.disciplineName}
            onClose={() => setSharePayload(null)}
          />
        )}

        {showInstallModal && (
          <PWAInstallModal
            isIOS={isIOS}
            isAndroid={isAndroid}
            isInIframe={isInIframe}
            onClose={() => setShowInstallModal(false)}
            onToast={showToast}
          />
        )}

        {/* Toast confirmation */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-lg bg-[#102A3E] dark:bg-[#F4F1EB] text-[#FFFFFF] dark:text-[#0C161F] text-xs font-medium shadow-lg whitespace-nowrap"
          >
            {toastMessage}
          </div>
        )}
      </div>

      {/* Dedicated RTL print-to-PDF layout rendered exclusively for printing / Save as PDF */}
      <PrintReport
        mode={printMode}
        disciplinesById={disciplinesById}
        userNotes={userNotes}
      />
    </>
  );
}
