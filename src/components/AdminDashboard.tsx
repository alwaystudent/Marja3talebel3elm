import { User } from 'firebase/auth';
import {
  Database,
  Download,
  Edit3,
  FileDown,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { downloadTextFile, makeSafeId, sanitizeId } from '../lib/arabic';
import {
  removeBook,
  removeDiscipline,
  removeScholar,
  removeTerm,
  saveBook,
  saveDiscipline,
  saveScholar,
  saveTerm,
  seedInitialLibraryToFirestore,
} from '../lib/db';
import {
  Book,
  BOOK_TYPES,
  BookType,
  BreakdownItem,
  CATEGORY_LIST,
  CATEGORY_MAP,
  Discipline,
  EARTHY_TEAL_BORDER,
  EARTHY_TEAL_GRADIENT,
  getEarthyHeaderBorder,
  getEarthyHeaderGradient,
  LIMITS,
  Scholar,
  TaxonomyCategory,
  Term,
} from '../types';

interface AdminDashboardProps {
  user: User | null;
  isAdmin: boolean;
  isUsingLocalPreview: boolean;
  disciplines: Discipline[];
  terms: Term[];
  scholars: Scholar[];
  books: Book[];
  onSignIn: () => void;
  onRefreshAll: () => Promise<void>;
  onExportTermsPdf: () => void;
  onExportScholarsPdf: () => void;
  onExportBooksPdf: () => void;
  onToast: (msg: string) => void;
}

type AdminSection = 'terms' | 'disciplines' | 'scholars' | 'books' | 'backup';

const MUTED_DISCIPLINE_COLORS = [
  '#0F766E',
  '#1E56A0',
  '#6B3FA0',
  '#B45309',
  '#0E7490',
  '#A8421B',
  '#134E5E',
  '#A11D33',
];

export function AdminDashboard({
  user,
  isAdmin,
  isUsingLocalPreview,
  disciplines,
  terms,
  scholars,
  books,
  onSignIn,
  onRefreshAll,
  onExportTermsPdf,
  onExportScholarsPdf,
  onExportBooksPdf,
  onToast,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('terms');
  const [busy, setBusy] = useState(false);

  // Confirm delete inline state (avoid window.confirm)
  const [pendingDelete, setPendingDelete] = useState<{ kind: AdminSection; id: string; label: string } | null>(null);

  // Editing modals state
  const [termForm, setTermForm] = useState<(Omit<Term, 'createdAt' | 'updatedAt'> & { isNew: boolean; tagsText: string }) | null>(null);
  const [discForm, setDiscForm] = useState<(Omit<Discipline, 'createdAt' | 'updatedAt'> & { isNew: boolean }) | null>(null);
  const [scholarForm, setScholarForm] = useState<(Omit<Scholar, 'createdAt' | 'updatedAt'> & { isNew: boolean; worksText: string }) | null>(null);
  const [bookForm, setBookForm] = useState<(Omit<Book, 'createdAt' | 'updatedAt'> & { isNew: boolean; topicsText: string }) | null>(null);

  const disciplinesById = disciplines.reduce<Record<string, Discipline>>((acc, d) => {
    acc[d.id] = d;
    return acc;
  }, {});

  if (!user) {
    return (
      <section className="max-w-xl mx-auto py-16 text-center space-y-5">
        <h2 className="type-section text-[#102A3E] dark:text-[#F4F1EB]">
          لوحة التحكم وإدارة المحتوى
        </h2>
        <p className="text-sm text-[#5A6B78] dark:text-[#A2B2C1] leading-loose">
          سجّل دخولك بحساب المشرف لإضافة المصطلحات والتقسيمات والفنون والتراجم وفهرس الكتب وتعديلها وتصدير النسخ الاحتياطية.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 rounded-lg btn-primary font-medium text-sm font-medium  transition-colors whitespace-nowrap"
        >
          تسجيل الدخول بحساب Google
        </button>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h2 className="type-section text-[#102A3E] dark:text-[#F4F1EB]">
          صلاحيات التعديل مخصصة للمشرف
        </h2>
        <p className="text-sm text-[#5A6B78] dark:text-[#A2B2C1] leading-loose">
          يمكنك حالياً تصفح جميع المصطلحات والتراجم والكتب، وحفظ المفضلة، وكتابة ملاحظاتك الشخصية وتعليقاتك على كل مصطلح.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onExportTermsPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg btn-primary font-medium text-xs font-medium "
          >
            <FileDown className="w-4 h-4" />
            تصدير المصطلحات PDF
          </button>
          <button
            type="button"
            onClick={onExportBooksPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D7D2C7] dark:border-[#2F475C] text-xs font-medium text-[#102A3E] dark:text-[#F4F1EB]"
          >
            <FileDown className="w-4 h-4" />
            تصدير فهرس الكتب PDF
          </button>
        </div>
      </section>
    );
  }

  const handleSeedFirestore = async () => {
    setBusy(true);
    try {
      await seedInitialLibraryToFirestore();
      await onRefreshAll();
      onToast('تم اعتماد البيانات التأسيسية في قاعدة البيانات بنجاح.');
    } catch {
      onToast('تعذر رفع البيانات التأسيسية. تأكد من صلاحية المشرف وتوثيق البريد الإلكتروني.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      if (pendingDelete.kind === 'terms') await removeTerm(pendingDelete.id);
      if (pendingDelete.kind === 'disciplines') await removeDiscipline(pendingDelete.id);
      if (pendingDelete.kind === 'scholars') await removeScholar(pendingDelete.id);
      if (pendingDelete.kind === 'books') await removeBook(pendingDelete.id);
      await onRefreshAll();
      onToast(`تم حذف «${pendingDelete.label}».`);
    } catch {
      onToast('تعذر تنفيذ الحذف.');
    } finally {
      setPendingDelete(null);
      setBusy(false);
    }
  };

  const handleSubmitTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termForm || !termForm.title.trim() || !termForm.technicalDef.trim()) return;
    if (isUsingLocalPreview) {
      onToast('يرجى تفعيل البيانات في قاعدة البيانات أولاً من تبويب «النسخ الاحتياطي والإحصاءات».');
      return;
    }
    setBusy(true);
    try {
      const safeId = termForm.isNew ? sanitizeId(termForm.id, 'term') : termForm.id;
      const tags = termForm.tagsText
        .split(/[،,]/)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, LIMITS.TERM_TAGS_MAX);
      await saveTerm(
        {
          id: safeId,
          title: termForm.title,
          disciplineId: termForm.disciplineId,
          category: termForm.category,
          linguisticDef: termForm.linguisticDef,
          technicalDef: termForm.technicalDef,
          evidence: termForm.evidence,
          sourceCitation: termForm.sourceCitation,
          scholarName: termForm.scholarName,
          bookTitle: termForm.bookTitle,
          madhhabOrEra: termForm.madhhabOrEra,
          breakdownTitle: termForm.breakdownTitle,
          breakdown: termForm.breakdown,
          tags,
          featured: termForm.featured,
        },
        termForm.isNew,
      );
      setTermForm(null);
      await onRefreshAll();
      onToast(termForm.isNew ? 'تمت إضافة المصطلح بنجاح.' : 'تم تحديث المصطلح بنجاح.');
    } catch {
      onToast('تعذر حفظ المصطلح. تأكد من وجود الفن المرتبط به وصحة البيانات.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitDisc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discForm || !discForm.name.trim()) return;
    setBusy(true);
    try {
      const safeId = discForm.isNew ? sanitizeId(discForm.id, 'disc') : discForm.id;
      await saveDiscipline(
        {
          id: safeId,
          name: discForm.name,
          subtitle: discForm.subtitle,
          accentColor: discForm.accentColor,
          sortOrder: discForm.sortOrder,
        },
        discForm.isNew,
      );
      setDiscForm(null);
      await onRefreshAll();
      onToast(discForm.isNew ? 'تمت إضافة الفن بنجاح.' : 'تم تحديث الفن بنجاح.');
    } catch {
      onToast('تعذر حفظ الفن.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitScholar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scholarForm || !scholarForm.name.trim() || !scholarForm.biography.trim()) return;
    setBusy(true);
    try {
      const safeId = scholarForm.isNew ? sanitizeId(scholarForm.id, 'scholar') : scholarForm.id;
      const notableWorks = scholarForm.worksText
        .split('\n')
        .map((w) => w.trim())
        .filter(Boolean)
        .slice(0, LIMITS.SCHOLAR_WORKS_MAX);
      await saveScholar(
        {
          id: safeId,
          name: scholarForm.name,
          kunya: scholarForm.kunya,
          era: scholarForm.era,
          years: scholarForm.years,
          school: scholarForm.school,
          specialty: scholarForm.specialty,
          biography: scholarForm.biography,
          notableWorks,
          quote: scholarForm.quote,
        },
        scholarForm.isNew,
      );
      setScholarForm(null);
      await onRefreshAll();
      onToast(scholarForm.isNew ? 'تمت إضافة الترجمة بنجاح.' : 'تم تحديث الترجمة بنجاح.');
    } catch {
      onToast('تعذر حفظ الترجمة.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm || !bookForm.title.trim() || !bookForm.author.trim()) return;
    if (isUsingLocalPreview) {
      onToast('يرجى تفعيل البيانات في قاعدة البيانات أولاً من تبويب «النسخ الاحتياطي والإحصاءات».');
      return;
    }
    setBusy(true);
    try {
      const safeId = bookForm.isNew ? sanitizeId(bookForm.id, 'book') : bookForm.id;
      const keyTopics = bookForm.topicsText
        .split(/[،,]/)
        .map((w) => w.trim())
        .filter(Boolean)
        .slice(0, LIMITS.BOOK_TOPICS_MAX);
      await saveBook(
        {
          id: safeId,
          title: bookForm.title,
          author: bookForm.author,
          disciplineId: bookForm.disciplineId,
          bookType: bookForm.bookType,
          century: bookForm.century,
          volumes: bookForm.volumes,
          editionNote: bookForm.editionNote,
          summary: bookForm.summary,
          keyTopics,
        },
        bookForm.isNew,
      );
      setBookForm(null);
      await onRefreshAll();
      onToast(bookForm.isNew ? 'تمت إضافة الكتاب بنجاح.' : 'تم تحديث الكتاب بنجاح.');
    } catch {
      onToast('تعذر حفظ بيانات الكتاب.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disciplines,
      terms,
      scholars,
      books,
    };
    downloadTextFile(`khizanat-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
    onToast('تم تنزيل النسخة الاحتياطية بصيغة JSON.');
  };

  const tabs: { key: AdminSection; label: string; count?: number }[] = [
    { key: 'terms', label: 'المصطلحات والتقسيمات', count: terms.length },
    { key: 'disciplines', label: 'الفنون والعلوم', count: disciplines.length },
    { key: 'scholars', label: 'التراجم', count: scholars.length },
    { key: 'books', label: 'فهرس الكتب', count: books.length },
    { key: 'backup', label: 'النسخ الاحتياطي والتقارير' },
  ];

  const openNewTerm = () => {
    setTermForm({
      isNew: true,
      id: makeSafeId('term'),
      title: '',
      disciplineId: disciplines[0]?.id || 'fiqh',
      category: 'arkan',
      linguisticDef: '',
      technicalDef: '',
      evidence: '',
      sourceCitation: '',
      scholarName: '',
      bookTitle: '',
      madhhabOrEra: '',
      breakdownTitle: 'الأركان والعناصر',
      breakdown: [{ title: '', detail: '', category: 'arkan' }],
      tags: [],
      tagsText: '',
      featured: false,
    });
  };

  const openNewDiscipline = () => {
    setDiscForm({
      isNew: true,
      id: makeSafeId('disc'),
      name: '',
      subtitle: '',
      accentColor: MUTED_DISCIPLINE_COLORS[disciplines.length % MUTED_DISCIPLINE_COLORS.length],
      sortOrder: disciplines.length + 1,
    });
  };

  const openNewScholar = () => {
    setScholarForm({
      isNew: true,
      id: makeSafeId('scholar'),
      name: '',
      kunya: '',
      era: '',
      years: '',
      school: '',
      specialty: '',
      biography: '',
      notableWorks: [],
      worksText: '',
      quote: '',
    });
  };

  const openNewBook = () => {
    setBookForm({
      isNew: true,
      id: makeSafeId('book'),
      title: '',
      author: '',
      disciplineId: disciplines[0]?.id || 'fiqh',
      bookType: 'متن',
      century: '',
      volumes: '',
      editionNote: '',
      summary: '',
      keyTopics: [],
      topicsText: '',
    });
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E3DFD6] dark:border-[#243A4C]">
        <div>
          <h2 className="type-modal-title text-[#102A3E] dark:text-[#F4F1EB]">
            لوحة التحكم الشاملة
          </h2>
          <p className="text-sm text-[#5A6B78] dark:text-[#9CB0C0] mt-1">
            إدارة المصطلحات الشرعية والفنون وتراجم العلماء وفهرس الكتب والنسخ الاحتياطي وتصدير التقارير.
          </p>
        </div>
        {isUsingLocalPreview && (
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedFirestore}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg btn-primary font-medium text-sm font-medium  transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            {busy ? 'جاري التفعيل...' : 'اعتماد البيانات التأسيسية في قاعدة البيانات'}
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-5">
          <div className="text-xs text-[#5A6B78] dark:text-[#98ABBC]">المصطلحات والتقسيمات</div>
          <div className="type-section text-[#134E5E] dark:text-[#DEC080] tabular-nums mt-1">
            {terms.length}
          </div>
        </div>
        <div className="bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-5">
          <div className="text-xs text-[#5A6B78] dark:text-[#98ABBC]">الفنون الشرعية</div>
          <div className="type-section text-[#26588C] dark:text-[#8FBBE6] tabular-nums mt-1">
            {disciplines.length}
          </div>
        </div>
        <div className="bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-5">
          <div className="text-xs text-[#5A6B78] dark:text-[#98ABBC]">تراجم العلماء</div>
          <div className="type-section text-[#6A4B8C] dark:text-[#C1A8DE] tabular-nums mt-1">
            {scholars.length}
          </div>
        </div>
        <div className="bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-5">
          <div className="text-xs text-[#5A6B78] dark:text-[#98ABBC]">عناوين الكتب</div>
          <div className="type-section text-[#A67321] dark:text-[#E5BE75] tabular-nums mt-1">
            {books.length}
          </div>
        </div>
      </div>

      {/* Section segmented tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F0EDE6] dark:bg-[#101E2A] rounded-lg w-full md:w-fit overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSection(t.key)}
            className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              section === t.key
                ? 'bg-[#FFFFFF] dark:bg-[#213647] text-[#102A3E] dark:text-[#F4F1EB] shadow-sm'
                : 'text-[#5A6B78] dark:text-[#9CB0C0] hover:text-[#102A3E] dark:hover:text-[#F4F1EB]'
            }`}
          >
            {t.label}
            {typeof t.count === 'number' ? ` (${t.count})` : ''}
          </button>
        ))}
      </div>

      {/* Confirm delete inline bar */}
      {pendingDelete && (
        <div className="p-4 rounded-xl border border-[#E9CCD0] dark:border-[#4A2B33] bg-[#FAF0F1] dark:bg-[#2B1A1F] flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#7F313B] dark:text-[#E9B3BA]">
            هل تريد حذف «{pendingDelete.label}» نهائياً؟
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmDelete}
              className="px-4 py-1.5 rounded-lg bg-[#993E4A] text-white text-xs font-medium"
            >
              تأكيد الحذف
            </button>
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="px-4 py-1.5 rounded-lg border border-[#D9ACB2] dark:border-[#613640] text-xs font-medium text-[#7F313B] dark:text-[#E9B3BA]"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* TERMS MANAGEMENT */}
      {section === 'terms' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              إدارة المصطلحات والتقسيمات
            </h3>
            <button
              type="button"
              onClick={openNewTerm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg btn-primary font-medium text-xs font-medium  transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              إضافة مصطلح جديد
            </button>
          </div>

          <div className="overflow-x-auto bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated">
            <table className="w-full text-sm text-right">
              <thead
                style={{ background: EARTHY_TEAL_GRADIENT, borderColor: EARTHY_TEAL_BORDER }}
                className="text-xs font-semibold text-white border-b"
              >
                <tr>
                  <th className="py-3 px-4 font-medium">المصطلح</th>
                  <th className="py-3 px-4 font-medium">الفن</th>
                  <th className="py-3 px-4 font-medium">التصنيف اللوني</th>
                  <th className="py-3 px-4 font-medium">العناصر</th>
                  <th className="py-3 px-4 font-medium text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E6DF] dark:divide-[#1F3344]">
                {terms.map((t) => {
                  const cat = CATEGORY_MAP[t.category];
                  return (
                    <tr key={t.id} className="hover:bg-[#F8F6F1]/70 dark:hover:bg-[#1A2C3D]/60">
                      <td className="py-3 px-4 font-medium text-[#102A3E] dark:text-[#F4F1EB]">
                        {t.title}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5A6B78] dark:text-[#A2B2C1]">
                        {disciplinesById[t.disciplineId]?.name || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{ backgroundColor: cat.swatch }}
                            aria-hidden="true"
                          />
                          <span className={cat.textClass}>{cat.label}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums text-[#5A6B78] dark:text-[#A2B2C1]">
                        {t.breakdown.length}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setTermForm({
                                ...t,
                                isNew: false,
                                tagsText: t.tags.join('، '),
                              })
                            }
                            className="p-2 rounded-lg text-[#5A6B78] hover:text-[#102A3E] hover:bg-[#F0EDE6] dark:text-[#A2B2C1] dark:hover:bg-[#243A4D]"
                            aria-label={`تعديل ${t.title}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete({ kind: 'terms', id: t.id, label: t.title })}
                            className="p-2 rounded-lg text-[#993E4A] dark:text-[#E39EA7] hover:bg-[#FAF0F1] dark:hover:bg-[#2B1A1F]"
                            aria-label={`حذف ${t.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DISCIPLINES MANAGEMENT */}
      {section === 'disciplines' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              إدارة الفنون والعلوم الشرعية
            </h3>
            <button
              type="button"
              onClick={openNewDiscipline}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg btn-primary font-medium text-xs font-medium  whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              إضافة فن جديد
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {disciplines.map((d) => (
              <div
                key={d.id}
                className="bg-[#FFFFFF] border border-[#E3DFD6] rounded-2xl card-elevated overflow-hidden flex flex-col"
              >
                <div
                  style={{
                    background: getEarthyHeaderGradient(d.accentColor),
                    borderColor: getEarthyHeaderBorder(d.accentColor),
                  }}
                  className="px-5 py-3 flex items-center justify-between gap-3 border-b text-white"
                >
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/45"
                      style={{ backgroundColor: '#E07A2F' }}
                      aria-hidden="true"
                    />
                    <h4 className="type-card-title text-white truncate">
                      {d.name}
                    </h4>
                  </div>
                  <span className="text-[11px] text-[#F5E4BC] tabular-nums shrink-0">
                    #{d.sortOrder}
                  </span>
                </div>
                <div className="p-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#5A6B78] leading-relaxed">
                    {d.subtitle}
                  </p>
                  <p className="text-[11px] text-[#6E7F8C] tabular-nums mt-2">
                    الترتيب: {d.sortOrder} · المعرف: {d.id}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDiscForm({ ...d, isNew: false })}
                    className="p-2 rounded-lg text-[#5A6B78] hover:text-[#102A3E] hover:bg-[#F0EDE6] dark:text-[#A2B2C1] dark:hover:bg-[#243A4D]"
                    aria-label={`تعديل ${d.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete({ kind: 'disciplines', id: d.id, label: d.name })}
                    className="p-2 rounded-lg text-[#993E4A] dark:text-[#E39EA7] hover:bg-[#FAF0F1] dark:hover:bg-[#2B1A1F]"
                    aria-label={`حذف ${d.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SCHOLARS MANAGEMENT */}
      {section === 'scholars' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              إدارة تراجم العلماء
            </h3>
            <button
              type="button"
              onClick={openNewScholar}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg btn-primary font-medium text-xs font-medium  whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              إضافة ترجمة عالم
            </button>
          </div>
          <div className="overflow-x-auto bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated">
            <table className="w-full text-sm text-right">
              <thead
                style={{ background: EARTHY_TEAL_GRADIENT, borderColor: EARTHY_TEAL_BORDER }}
                className="text-xs font-semibold text-white border-b"
              >
                <tr>
                  <th className="py-3 px-4 font-medium">العالم</th>
                  <th className="py-3 px-4 font-medium">المذهب / المدرسة</th>
                  <th className="py-3 px-4 font-medium">السنوات</th>
                  <th className="py-3 px-4 font-medium text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E6DF] dark:divide-[#1F3344]">
                {scholars.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-medium text-[#102A3E] dark:text-[#F4F1EB]">{s.name}</td>
                    <td className="py-3 px-4 text-xs text-[#5A6B78] dark:text-[#A2B2C1]">{s.school}</td>
                    <td className="py-3 px-4 text-xs tabular-nums text-[#5A6B78] dark:text-[#A2B2C1]">{s.years}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setScholarForm({ ...s, isNew: false, worksText: s.notableWorks.join('\n') })
                          }
                          className="p-2 rounded-lg text-[#5A6B78] hover:text-[#102A3E] hover:bg-[#F0EDE6] dark:text-[#A2B2C1] dark:hover:bg-[#243A4D]"
                          aria-label={`تعديل ${s.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete({ kind: 'scholars', id: s.id, label: s.name })}
                          className="p-2 rounded-lg text-[#993E4A] dark:text-[#E39EA7] hover:bg-[#FAF0F1] dark:hover:bg-[#2B1A1F]"
                          aria-label={`حذف ${s.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BOOKS MANAGEMENT */}
      {section === 'books' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              إدارة فهرس عناوين الكتب
            </h3>
            <button
              type="button"
              onClick={openNewBook}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg btn-primary font-medium text-xs font-medium  whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              إضافة كتاب
            </button>
          </div>
          <div className="overflow-x-auto bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated">
            <table className="w-full text-sm text-right">
              <thead
                style={{ background: EARTHY_TEAL_GRADIENT, borderColor: EARTHY_TEAL_BORDER }}
                className="text-xs font-semibold text-white border-b"
              >
                <tr>
                  <th className="py-3 px-4 font-medium">عنوان الكتاب</th>
                  <th className="py-3 px-4 font-medium">المؤلف</th>
                  <th className="py-3 px-4 font-medium">النوع</th>
                  <th className="py-3 px-4 font-medium">الفن</th>
                  <th className="py-3 px-4 font-medium text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E6DF] dark:divide-[#1F3344]">
                {books.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-medium text-[#102A3E] dark:text-[#F4F1EB]">{b.title}</td>
                    <td className="py-3 px-4 text-xs text-[#5A6B78] dark:text-[#A2B2C1]">{b.author}</td>
                    <td className="py-3 px-4 text-xs text-[#5A6B78] dark:text-[#A2B2C1]">{b.bookType}</td>
                    <td className="py-3 px-4 text-xs text-[#5A6B78] dark:text-[#A2B2C1]">
                      {disciplinesById[b.disciplineId]?.name || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setBookForm({ ...b, isNew: false, topicsText: b.keyTopics.join('، ') })
                          }
                          className="p-2 rounded-lg text-[#5A6B78] hover:text-[#102A3E] hover:bg-[#F0EDE6] dark:text-[#A2B2C1] dark:hover:bg-[#243A4D]"
                          aria-label={`تعديل ${b.title}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete({ kind: 'books', id: b.id, label: b.title })}
                          className="p-2 rounded-lg text-[#993E4A] dark:text-[#E39EA7] hover:bg-[#FAF0F1] dark:hover:bg-[#2B1A1F]"
                          aria-label={`حذف ${b.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BACKUP & PDF EXPORTS */}
      {section === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-6 space-y-4">
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              تصدير التقارير بصيغة PDF
            </h3>
            <p className="text-sm text-[#5A6B78] dark:text-[#9CB0C0] leading-relaxed">
              تصدير منسّق باللغة العربية مع حفظ كامل للتمييز اللوني بين الأركان والواجبات والشروط وتنسيق الطباعة (A4).
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={onExportTermsPdf}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg btn-primary font-medium text-sm font-medium "
              >
                <FileDown className="w-4 h-4" />
                تصدير موسوعة المصطلحات كاملة PDF
              </button>
              <button
                type="button"
                onClick={onExportScholarsPdf}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D7D2C7] dark:border-[#2F475C] text-sm font-medium text-[#102A3E] dark:text-[#F4F1EB] hover:bg-[#F0EDE6] dark:hover:bg-[#1E3143]"
              >
                <FileDown className="w-4 h-4" />
                تصدير تراجم العلماء PDF
              </button>
              <button
                type="button"
                onClick={onExportBooksPdf}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D7D2C7] dark:border-[#2F475C] text-sm font-medium text-[#102A3E] dark:text-[#F4F1EB] hover:bg-[#F0EDE6] dark:hover:bg-[#1E3143]"
              >
                <FileDown className="w-4 h-4" />
                تصدير فهرس الكتب PDF
              </button>
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-6 space-y-4">
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              النسخة الاحتياطية وتهيئة قاعدة البيانات
            </h3>
            <p className="text-sm text-[#5A6B78] dark:text-[#9CB0C0] leading-relaxed">
              قم بتنزيل جميع البيانات في ملف JSON احتياطي، أو رفع الحزمة التأسيسية إلى قاعدة البيانات السحابية.
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#102A3E]/35 dark:border-[#B0893D]/35 text-[#102A3E] dark:text-[#E5CB92] text-sm font-medium hover:bg-[#FBF6EC] dark:hover:bg-[#1E3345]"
              >
                <Download className="w-4 h-4" />
                تحميل نسخة احتياطية JSON
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSeedFirestore}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D7D2C7] dark:border-[#2F475C] text-sm font-medium text-[#102A3E] dark:text-[#F4F1EB] hover:bg-[#F0EDE6] dark:hover:bg-[#1E3143] disabled:opacity-60"
              >
                <Database className="w-4 h-4" />
                {busy ? 'جاري الرفع...' : 'مزامنة / رفع البيانات التأسيسية للسحابة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TERM EDITOR MODAL */}
      {termForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081118]/65 backdrop-blur-[2px]"
          onClick={() => setTermForm(null)}
        >
          <form
            onSubmit={handleSubmitTerm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#273D50] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E3DFD6] dark:border-[#273D50] pb-3">
              <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
                {termForm.isNew ? 'إضافة مصطلح شرعي جديد' : `تعديل: ${termForm.title}`}
              </h3>
              <button type="button" onClick={() => setTermForm(null)} className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">عنوان المصطلح *</label>
                <input
                  required
                  maxLength={LIMITS.TERM_TITLE}
                  value={termForm.title}
                  onChange={(e) => setTermForm({ ...termForm, title: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">المعرّف الإنجليزي (URL ID)</label>
                <input
                  disabled={!termForm.isNew}
                  value={termForm.id}
                  onChange={(e) => setTermForm({ ...termForm, id: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm disabled:opacity-60 font-mono"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الفن الشرعي *</label>
                <select
                  value={termForm.disciplineId}
                  onChange={(e) => setTermForm({ ...termForm, disciplineId: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                >
                  {disciplines.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">التصنيف اللوني الرئيسي *</label>
                <select
                  value={termForm.category}
                  onChange={(e) =>
                    setTermForm({ ...termForm, category: e.target.value as TaxonomyCategory })
                  }
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                >
                  {CATEGORY_LIST.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">التعريف اللغوي</label>
              <textarea
                rows={2}
                maxLength={LIMITS.TERM_LINGUISTIC}
                value={termForm.linguisticDef}
                onChange={(e) => setTermForm({ ...termForm, linguisticDef: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">التعريف الاصطلاحي *</label>
              <textarea
                required
                rows={3}
                maxLength={LIMITS.TERM_TECHNICAL}
                value={termForm.technicalDef}
                onChange={(e) => setTermForm({ ...termForm, technicalDef: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">الدليل من الكتاب أو السنة</label>
                <textarea
                  rows={2}
                  maxLength={LIMITS.TERM_EVIDENCE}
                  value={termForm.evidence}
                  onChange={(e) => setTermForm({ ...termForm, evidence: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">التخريج / المصدر</label>
                <input
                  maxLength={LIMITS.TERM_CITATION}
                  value={termForm.sourceCitation}
                  onChange={(e) => setTermForm({ ...termForm, sourceCitation: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm mb-2"
                />
                <label className="block text-xs font-medium mb-1">المذهب أو العصر</label>
                <input
                  maxLength={LIMITS.TERM_ERA}
                  value={termForm.madhhabOrEra}
                  onChange={(e) => setTermForm({ ...termForm, madhhabOrEra: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">اسم العالم / المرجع</label>
                <input
                  maxLength={LIMITS.TERM_SCHOLAR}
                  value={termForm.scholarName}
                  onChange={(e) => setTermForm({ ...termForm, scholarName: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الكتاب المصدر</label>
                <input
                  maxLength={LIMITS.TERM_BOOK}
                  value={termForm.bookTitle}
                  onChange={(e) => setTermForm({ ...termForm, bookTitle: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Dynamic color-coded breakdown builder */}
            <div className="border-t border-[#E3DFD6] dark:border-[#273D50] pt-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <input
                  maxLength={LIMITS.TERM_BREAKDOWN_TITLE}
                  value={termForm.breakdownTitle}
                  onChange={(e) => setTermForm({ ...termForm, breakdownTitle: e.target.value })}
                  placeholder="عنوان التقسيم (مثل: الأركان الثمانية)"
                  className="flex-1 rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (termForm.breakdown.length >= LIMITS.TERM_BREAKDOWN_ITEMS) return;
                    const next: BreakdownItem = {
                      title: '',
                      detail: '',
                      category: termForm.category,
                    };
                    setTermForm({ ...termForm, breakdown: [...termForm.breakdown, next] });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#102A3E]/35 text-[#102A3E] dark:text-[#B0893D] text-xs font-medium whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  إضافة عنصر
                </button>
              </div>
              <div className="space-y-2.5">
                {termForm.breakdown.map((b, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start p-3 rounded-lg bg-[#F8F6F1] dark:bg-[#0F1C27] border border-[#E3DFD6] dark:border-[#273D50]"
                  >
                    <input
                      value={b.title}
                      maxLength={LIMITS.TERM_BREAKDOWN_ITEM_TITLE}
                      placeholder="اسم الركن / الشرط / القسم"
                      onChange={(e) => {
                        const updated = [...termForm.breakdown];
                        updated[idx] = { ...b, title: e.target.value };
                        setTermForm({ ...termForm, breakdown: updated });
                      }}
                      className="sm:col-span-4 rounded border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#12202C] px-2.5 py-1.5 text-xs"
                    />
                    <select
                      value={b.category}
                      onChange={(e) => {
                        const updated = [...termForm.breakdown];
                        updated[idx] = { ...b, category: e.target.value as TaxonomyCategory };
                        setTermForm({ ...termForm, breakdown: updated });
                      }}
                      className="sm:col-span-3 rounded border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#12202C] px-2 py-1.5 text-xs"
                    >
                      {CATEGORY_LIST.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.shortLabel}
                        </option>
                      ))}
                    </select>
                    <input
                      value={b.detail}
                      maxLength={LIMITS.TERM_BREAKDOWN_ITEM_DETAIL}
                      placeholder="بيان موجز"
                      onChange={(e) => {
                        const updated = [...termForm.breakdown];
                        updated[idx] = { ...b, detail: e.target.value };
                        setTermForm({ ...termForm, breakdown: updated });
                      }}
                      className="sm:col-span-4 rounded border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#12202C] px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setTermForm({
                          ...termForm,
                          breakdown: termForm.breakdown.filter((_, i) => i !== idx),
                        })
                      }
                      className="sm:col-span-1 p-1.5 text-[#993E4A] dark:text-[#E39EA7] justify-self-end"
                      aria-label="حذف العنصر"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium mb-1">الكلمات الدلالية (مفصولة بفاصلة)</label>
                <input
                  value={termForm.tagsText}
                  onChange={(e) => setTermForm({ ...termForm, tagsText: e.target.value })}
                  placeholder="الصلاة، العبادات، الأركان"
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={termForm.featured}
                  onChange={(e) => setTermForm({ ...termForm, featured: e.target.checked })}
                  className="accent-[#102A3E]"
                />
                تمييز هذا المصطلح ضمن المختارات الرئيسية
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E3DFD6] dark:border-[#273D50]">
              <button
                type="button"
                onClick={() => setTermForm(null)}
                className="px-4 py-2 rounded-lg text-sm text-[#5A6B78] dark:text-[#9CB0C0]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-lg btn-primary font-medium text-sm font-medium  disabled:opacity-60"
              >
                {busy ? 'جاري الحفظ...' : 'حفظ المصطلح'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DISCIPLINE EDITOR MODAL */}
      {discForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081118]/65 backdrop-blur-[2px]"
          onClick={() => setDiscForm(null)}
        >
          <form
            onSubmit={handleSubmitDisc}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#273D50] rounded-xl p-6 space-y-4"
          >
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              {discForm.isNew ? 'إضافة فن جديد' : `تعديل: ${discForm.name}`}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">اسم الفن *</label>
                <input
                  required
                  maxLength={LIMITS.DISCIPLINE_NAME}
                  value={discForm.name}
                  onChange={(e) => setDiscForm({ ...discForm, name: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">المعرّف الإنجليزي</label>
                <input
                  disabled={!discForm.isNew}
                  value={discForm.id}
                  onChange={(e) => setDiscForm({ ...discForm, id: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm font-mono disabled:opacity-60"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">وصف موجز</label>
                <textarea
                  rows={2}
                  maxLength={LIMITS.DISCIPLINE_SUBTITLE}
                  value={discForm.subtitle}
                  onChange={(e) => setDiscForm({ ...discForm, subtitle: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">الترتيب</label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={discForm.sortOrder}
                    onChange={(e) =>
                      setDiscForm({ ...discForm, sortOrder: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">لون الفن المميز</label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {MUTED_DISCIPLINE_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setDiscForm({ ...discForm, accentColor: hex })}
                        className={`w-6 h-6 rounded-[4px] border-2 ${
                          discForm.accentColor === hex
                            ? 'border-[#102A3E] dark:border-white scale-110'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={hex}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E3DFD6] dark:border-[#273D50]">
              <button type="button" onClick={() => setDiscForm(null)} className="px-4 py-2 text-sm">
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-lg btn-primary font-medium text-sm font-medium"
              >
                {busy ? 'جاري الحفظ...' : 'حفظ الفن'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SCHOLAR EDITOR MODAL */}
      {scholarForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081118]/65 backdrop-blur-[2px]"
          onClick={() => setScholarForm(null)}
        >
          <form
            onSubmit={handleSubmitScholar}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#273D50] rounded-xl p-6 space-y-4"
          >
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              {scholarForm.isNew ? 'إضافة ترجمة عالم' : `تعديل: ${scholarForm.name}`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">الاسم الكامل *</label>
                <input
                  required
                  maxLength={LIMITS.SCHOLAR_NAME}
                  value={scholarForm.name}
                  onChange={(e) => setScholarForm({ ...scholarForm, name: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الكنية واللقب</label>
                <input
                  maxLength={LIMITS.SCHOLAR_KUNYA}
                  value={scholarForm.kunya}
                  onChange={(e) => setScholarForm({ ...scholarForm, kunya: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">المذهب / المدرسة</label>
                <input
                  maxLength={LIMITS.SCHOLAR_SCHOOL}
                  value={scholarForm.school}
                  onChange={(e) => setScholarForm({ ...scholarForm, school: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">سنوات الولادة والوفاة</label>
                <input
                  maxLength={LIMITS.SCHOLAR_YEARS}
                  value={scholarForm.years}
                  onChange={(e) => setScholarForm({ ...scholarForm, years: e.target.value })}
                  placeholder="مثال: 150 هـ – 204 هـ"
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">العصر / القرن</label>
                <input
                  maxLength={LIMITS.SCHOLAR_ERA}
                  value={scholarForm.era}
                  onChange={(e) => setScholarForm({ ...scholarForm, era: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">التخصص الأبرز</label>
                <input
                  maxLength={LIMITS.SCHOLAR_SPECIALTY}
                  value={scholarForm.specialty}
                  onChange={(e) => setScholarForm({ ...scholarForm, specialty: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">الترجمة المختصرة *</label>
              <textarea
                required
                rows={4}
                maxLength={LIMITS.SCHOLAR_BIO}
                value={scholarForm.biography}
                onChange={(e) => setScholarForm({ ...scholarForm, biography: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">أبرز المؤلفات (كتاب في كل سطر)</label>
              <textarea
                rows={3}
                value={scholarForm.worksText}
                onChange={(e) => setScholarForm({ ...scholarForm, worksText: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">أثر أو مقولة مأثورة</label>
              <input
                maxLength={LIMITS.SCHOLAR_QUOTE}
                value={scholarForm.quote}
                onChange={(e) => setScholarForm({ ...scholarForm, quote: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E3DFD6] dark:border-[#273D50]">
              <button type="button" onClick={() => setScholarForm(null)} className="px-4 py-2 text-sm">
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-lg btn-primary font-medium text-sm font-medium"
              >
                {busy ? 'جاري الحفظ...' : 'حفظ الترجمة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BOOK EDITOR MODAL */}
      {bookForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081118]/65 backdrop-blur-[2px]"
          onClick={() => setBookForm(null)}
        >
          <form
            onSubmit={handleSubmitBook}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#273D50] rounded-xl p-6 space-y-4"
          >
            <h3 className="type-card-title text-[#102A3E] dark:text-[#F4F1EB]">
              {bookForm.isNew ? 'إضافة كتاب إلى الفهرس' : `تعديل: ${bookForm.title}`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">عنوان الكتاب *</label>
                <input
                  required
                  maxLength={LIMITS.BOOK_TITLE}
                  value={bookForm.title}
                  onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">المؤلف *</label>
                <input
                  required
                  maxLength={LIMITS.BOOK_AUTHOR}
                  value={bookForm.author}
                  onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الفن *</label>
                <select
                  value={bookForm.disciplineId}
                  onChange={(e) => setBookForm({ ...bookForm, disciplineId: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                >
                  {disciplines.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">نوع المصنّف *</label>
                <select
                  value={bookForm.bookType}
                  onChange={(e) => setBookForm({ ...bookForm, bookType: e.target.value as BookType })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                >
                  {BOOK_TYPES.map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">العصر / القرن</label>
                <input
                  maxLength={LIMITS.BOOK_CENTURY}
                  value={bookForm.century}
                  onChange={(e) => setBookForm({ ...bookForm, century: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">عدد المجلدات</label>
                <input
                  maxLength={LIMITS.BOOK_VOLUMES}
                  value={bookForm.volumes}
                  onChange={(e) => setBookForm({ ...bookForm, volumes: e.target.value })}
                  className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">ملاحظة الطبعة والتحقيق</label>
              <input
                maxLength={LIMITS.BOOK_EDITION}
                value={bookForm.editionNote}
                onChange={(e) => setBookForm({ ...bookForm, editionNote: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">ملخص وتعريف بالكتاب *</label>
              <textarea
                required
                rows={3}
                maxLength={LIMITS.BOOK_SUMMARY}
                value={bookForm.summary}
                onChange={(e) => setBookForm({ ...bookForm, summary: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">أبرز المباحث (مفصولة بفاصلة)</label>
              <input
                value={bookForm.topicsText}
                onChange={(e) => setBookForm({ ...bookForm, topicsText: e.target.value })}
                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E3DFD6] dark:border-[#273D50]">
              <button type="button" onClick={() => setBookForm(null)} className="px-4 py-2 text-sm">
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-lg btn-primary font-medium text-sm font-medium"
              >
                {busy ? 'جاري الحفظ...' : 'حفظ الكتاب'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
