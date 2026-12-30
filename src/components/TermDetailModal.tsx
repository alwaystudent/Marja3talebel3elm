import { User } from 'firebase/auth';
import {
  Bookmark,
  BookmarkCheck,
  Edit3,
  ExternalLink,
  FileDown,
  Lock,
  MessageSquare,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { TERM_DETAILED_CITATIONS } from '../data/sourcesData';
import { formatArabicDate } from '../lib/arabic';
import {
  addTermComment,
  deleteTermComment,
  deleteUserTermNote,
  fetchTermComments,
  saveUserTermNote,
  updateTermComment,
} from '../lib/db';
import {
  CATEGORY_MAP,
  getEarthyHeaderBorder,
  getEarthyHeaderGradient,
  LIMITS,
  Term,
  TermComment,
  TermNote,
} from '../types';

interface TermDetailModalProps {
  term: Term;
  disciplineName: string;
  user: User | null;
  isAdmin: boolean;
  isBookmarked: boolean;
  existingNote: TermNote | undefined;
  isUsingLocalPreview: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onToggleBookmark: (termId: string) => void;
  onShare: (term: Term) => void;
  onExportPdf: (term: Term, includeNote: boolean) => void;
  onOpenSources?: () => void;
  onNoteSaved: (termId: string, note: TermNote | null) => void;
  onToast: (msg: string) => void;
}

export function TermDetailModal({
  term,
  disciplineName,
  user,
  isAdmin,
  isBookmarked,
  existingNote,
  isUsingLocalPreview,
  onClose,
  onSignIn,
  onToggleBookmark,
  onShare,
  onExportPdf,
  onOpenSources,
  onNoteSaved,
  onToast,
}: TermDetailModalProps) {
  const cat = CATEGORY_MAP[term.category];
  const [subTab, setSubTab] = useState<'note' | 'comments'>('note');
  const [includeNoteInPdf, setIncludeNoteInPdf] = useState(true);

  // Personal private note state
  const [noteDraft, setNoteDraft] = useState(existingNote?.note || '');
  const [savingNote, setSavingNote] = useState(false);

  // Public comments state
  const [comments, setComments] = useState<TermComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [commentError, setCommentError] = useState('');

  useEffect(() => {
    setNoteDraft(existingNote?.note || '');
  }, [existingNote?.note, term.id]);

  useEffect(() => {
    if (subTab !== 'comments' || isUsingLocalPreview) return;
    let active = true;
    setLoadingComments(true);
    setCommentError('');
    fetchTermComments(term.id)
      .then((list) => {
        if (active) setComments(list);
      })
      .catch(() => {
        if (active) setCommentError('تعذر جلب التعليقات حالياً.');
      })
      .finally(() => {
        if (active) setLoadingComments(false);
      });
    return () => {
      active = false;
    };
  }, [subTab, term.id, isUsingLocalPreview]);

  const handleSaveNote = async () => {
    if (!user) {
      onSignIn();
      return;
    }
    const trimmed = noteDraft.trim();
    if (!trimmed) {
      onToast('يرجى كتابة نص الملاحظة قبل الحفظ.');
      return;
    }
    setSavingNote(true);
    try {
      const hasExisting = Boolean(existingNote);
      await saveUserTermNote(user.uid, term.id, trimmed, hasExisting);
      onNoteSaved(term.id, {
        userId: user.uid,
        termId: term.id,
        note: trimmed.slice(0, LIMITS.NOTE_CONTENT),
        updatedAt: new Date(),
      });
      onToast('تم حفظ ملاحظتك الشخصية بنجاح.');
    } catch {
      onToast('تعذر حفظ الملاحظة، يرجى المحاولة مرة أخرى.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!user || !existingNote) return;
    setSavingNote(true);
    try {
      await deleteUserTermNote(user.uid, term.id);
      setNoteDraft('');
      onNoteSaved(term.id, null);
      onToast('تم حذف الملاحظة الشخصية.');
    } catch {
      onToast('تعذر حذف الملاحظة.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (isUsingLocalPreview) {
      onToast('يجب تهيئة الفهرس في قاعدة البيانات من لوحة التحكم أولاً لتمكين التعليقات.');
      return;
    }
    const trimmed = commentDraft.trim();
    if (!trimmed) return;
    setSubmittingComment(true);
    setCommentError('');
    try {
      await addTermComment(term.id, trimmed);
      setCommentDraft('');
      const refreshed = await fetchTermComments(term.id);
      setComments(refreshed);
      onToast('تم نشر التعليق.');
    } catch {
      setCommentError('تعذر نشر التعليق. تأكد من أن المصطلح محفوظ في قاعدة البيانات.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleUpdateComment = async (commentId: string) => {
    const trimmed = editingContent.trim();
    if (!trimmed) return;
    try {
      await updateTermComment(term.id, commentId, trimmed);
      setEditingCommentId(null);
      setEditingContent('');
      const refreshed = await fetchTermComments(term.id);
      setComments(refreshed);
      onToast('تم تحديث التعليق.');
    } catch {
      setCommentError('تعذر تحديث التعليق.');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteTermComment(term.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onToast('تم حذف التعليق.');
    } catch {
      setCommentError('تعذر حذف التعليق.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#081118]/65 backdrop-blur-[2px] no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={term.title}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#273D50] rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Rich olive-green & earthy gradient taxonomy header band */}
        <div
          style={{
            background: getEarthyHeaderGradient(cat.swatch),
            borderColor: getEarthyHeaderBorder(cat.swatch),
          }}
          className="px-6 py-5 border-b flex items-start justify-between gap-4 text-white"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-1.5 text-white/90">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/45"
                style={{ backgroundColor: '#E07A2F' }}
                aria-hidden="true"
              />
              <span className="font-bold text-[#F5E4BC]">{cat.label}</span>
              <span className="text-white/55" aria-hidden="true">·</span>
              <span>{disciplineName}</span>
              {term.madhhabOrEra && (
                <>
                  <span className="text-white/55" aria-hidden="true">·</span>
                  <span>{term.madhhabOrEra}</span>
                </>
              )}
            </div>
            <h2 className="type-modal-title text-white leading-snug">
              {term.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-white/90 hover:text-white hover:bg-white/15 shrink-0 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Utility action bar */}
        <div className="px-6 py-3 border-b border-[#E6E2DA] dark:border-[#223749] flex flex-wrap items-center justify-between gap-3 bg-[#F8F6F1]/70 dark:bg-[#101E2A]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(term.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                isBookmarked
                  ? 'btn-primary font-medium border-transparent'
                  : 'border-[#D7D2C7] dark:border-[#2F475C] text-[#1E3A4F] dark:text-[#E0E6EC] hover:bg-[#F0EDE6] dark:hover:bg-[#1C2F41]'
              }`}
            >
              {isBookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              {isBookmarked ? 'محفوظ في قائمتي' : 'حفظ للمراجعة'}
            </button>

            <button
              type="button"
              onClick={() => onShare(term)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#D7D2C7] dark:border-[#2F475C] text-[#1E3A4F] dark:text-[#E0E6EC] hover:bg-[#F0EDE6] dark:hover:bg-[#1C2F41] transition-colors whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              مشاركة الفائدة
            </button>
          </div>

          <div className="flex items-center gap-3">
            {existingNote && (
              <label className="inline-flex items-center gap-1.5 text-xs text-[#5A6B78] dark:text-[#A2B2C1] cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={includeNoteInPdf}
                  onChange={(e) => setIncludeNoteInPdf(e.target.checked)}
                  className="accent-[#102A3E] rounded"
                />
                تضمين ملاحظاتي
              </label>
            )}
            <button
              type="button"
              onClick={() => onExportPdf(term, includeNoteInPdf)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg btn-primary font-medium text-xs font-medium  transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              تصدير PDF
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {term.linguisticDef && (
            <section className="pb-5 border-b border-[#E9E6DF] dark:border-[#1F3344]">
              <h3 className="type-subhead text-[#134E5E] dark:text-[#DEC080] mb-1.5">
                التعريف اللغوي
              </h3>
              <p className="type-body text-[#234156] dark:text-[#E0E6EC]">
                {term.linguisticDef}
              </p>
            </section>
          )}

          <section className="pb-5 border-b border-[#E9E6DF] dark:border-[#1F3344]">
            <h3 className="type-subhead text-[#134E5E] dark:text-[#DEC080] mb-1.5">
              التعريف الاصطلاحي
            </h3>
            <p className="type-body text-[#102A3E] dark:text-[#F4F1EB]">
              {term.technicalDef}
            </p>
          </section>

          {term.breakdown.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="type-subhead text-[#134E5E] dark:text-[#DEC080]">
                  {term.breakdownTitle || 'التقسيمات والعناصر'}
                </h3>
                <span className="text-xs text-[#5A6B78] dark:text-[#93A7B8] tabular-nums">
                  {term.breakdown.length} عنصراً
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {term.breakdown.map((item, idx) => {
                  const ic = CATEGORY_MAP[item.category];
                  return (
                    <div
                      key={`${item.title}-${idx}`}
                      className={`rounded-lg p-4 border ${ic.surfaceClass} ${ic.borderClass}`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <h4 className="text-sm font-semibold text-[#102A3E] dark:text-[#F4F1EB] tabular-nums">
                          {idx + 1}. {item.title}
                        </h4>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0">
                          <span
                            className="w-2 h-2 rounded-[2px]"
                            style={{ backgroundColor: ic.swatch }}
                            aria-hidden="true"
                          />
                          <span className={ic.textClass}>{ic.shortLabel}</span>
                        </span>
                      </div>
                      {item.detail && (
                        <p className="text-xs leading-relaxed text-[#3A576B] dark:text-[#C5D0DA]">
                          {item.detail}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {term.evidence && (
            <section className="py-5 px-5 border border-[#E3DFD6] dark:border-[#273D50] rounded-lg bg-[#F8F6F1] dark:bg-[#0F1C27]">
              <p className="text-xs text-[#96722D] dark:text-[#DEC080] mb-1.5">الدليل والاستشهاد</p>
              <p className="font-display text-xl leading-relaxed text-[#102A3E] dark:text-[#F4F1EB]">
                {term.evidence}
              </p>
              {term.sourceCitation && (
                <p className="text-xs text-[#5A6B78] dark:text-[#95A8B9] mt-2">{term.sourceCitation}</p>
              )}
            </section>
          )}

          {(term.bookTitle || term.scholarName || term.tags.length > 0) && (
            <div className="text-xs text-[#5A6B78] dark:text-[#98ABBC] space-y-1 pt-1">
              {(term.bookTitle || term.scholarName) && (
                <p>
                  المرجع الأساس: {[term.bookTitle, term.scholarName].filter(Boolean).join(' · ')}
                </p>
              )}
              {term.tags.length > 0 && <p>المحاور: {term.tags.join(' · ')}</p>}
            </div>
          )}

          {(() => {
            const detailed = TERM_DETAILED_CITATIONS[term.id];
            if (!detailed) return null;
            return (
              <section className="pt-5 border-t border-[#E9E6DF] space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="type-subhead text-[#134E5E] flex items-center gap-2">
                    <span
                      className="inline-block w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: '#E07A2F' }}
                      aria-hidden="true"
                    />
                    توثيق المصادر والمراجع المعتمدة
                  </h3>
                  <span className="text-[11px] text-[#8C6928]">
                    أهل السنة والجماعة بفهم سلف الأمة
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[#E6E2DA] bg-[#FCFBF8] p-4 space-y-2">
                    <p className="text-xs font-bold text-[#4E613D]">من كتب المتقدمين</p>
                    <ul className="space-y-1.5 text-xs text-[#234156] leading-relaxed list-disc pr-4">
                      {detailed.mutaqaddimin.map((src, i) => (
                        <li key={`mq-${i}`}>{src}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-[#E6E2DA] bg-[#FCFBF8] p-4 space-y-2">
                    <p className="text-xs font-bold text-[#75654B]">من كتب المتأخرين والمعاصرين</p>
                    <ul className="space-y-1.5 text-xs text-[#234156] leading-relaxed list-disc pr-4">
                      {detailed.mutaakhkhirin.map((src, i) => (
                        <li key={`mk-${i}`}>{src}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {detailed.sites.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                    <span className="text-[#5A6B78] font-medium">للاستزادة من المواقع الموثوقة:</span>
                    {detailed.sites.map((site) => (
                      <a
                        key={site.url}
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#134E5E] hover:text-[#B45309] underline decoration-[#134E5E]/30 hover:decoration-[#B45309] underline-offset-4 transition-colors"
                      >
                        <span>{site.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}

                {onOpenSources && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={onOpenSources}
                      className="text-xs font-semibold text-[#4E613D] hover:text-[#B45309] underline underline-offset-4 transition-colors"
                    >
                      الانتقال إلى صفحة المصادر والمراجع الكاملة
                    </button>
                  </div>
                )}
              </section>
            );
          })()}

          {/* Notes & Comments Section */}
          <section className="pt-5 border-t border-[#E3DFD6] dark:border-[#273D50] space-y-4">
            <div className="flex items-center gap-1 p-1 bg-[#F0EDE6] dark:bg-[#0F1C27] rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setSubTab('note')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  subTab === 'note'
                    ? 'bg-[#FFFFFF] dark:bg-[#213647] text-[#102A3E] dark:text-[#F4F1EB] shadow-sm'
                    : 'text-[#5A6B78] dark:text-[#9CB0C0] hover:text-[#102A3E] dark:hover:text-[#F4F1EB]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                ملاحظاتي الشخصية
              </button>
              <button
                type="button"
                onClick={() => setSubTab('comments')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  subTab === 'comments'
                    ? 'bg-[#FFFFFF] dark:bg-[#213647] text-[#102A3E] dark:text-[#F4F1EB] shadow-sm'
                    : 'text-[#5A6B78] dark:text-[#9CB0C0] hover:text-[#102A3E] dark:hover:text-[#F4F1EB]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                التعليقات والفوائد
              </button>
            </div>

            {subTab === 'note' ? (
              <div className="space-y-3">
                <p className="text-xs text-[#5A6B78] dark:text-[#98ABBC]">
                  ملاحظاتك الخاصة تُحفظ في حسابك ولا يراها غيرك، ويمكنك تضمينها عند تصدير PDF.
                </p>
                {!user ? (
                  <div className="p-5 rounded-lg border border-[#E3DFD6] dark:border-[#273D50] bg-[#F8F6F1]/80 dark:bg-[#0F1C27] flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-sm text-[#365367] dark:text-[#CBD5DE]">
                      سجّل دخولك لحفظ ملاحظاتك الشخصية ومزامنتها عبر جميع أجهزتك.
                    </p>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="px-4 py-2 rounded-lg btn-primary font-medium text-xs font-medium  transition-colors whitespace-nowrap shrink-0"
                    >
                      تسجيل الدخول بحساب Google
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      maxLength={LIMITS.NOTE_CONTENT}
                      rows={4}
                      placeholder="دوّن هنا خلاصتك، أو ما سمعته في الدرس، أو رابطاً لصفحة من كتاب..."
                      className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-4 py-3 text-sm leading-relaxed text-[#102A3E] dark:text-[#F4F1EB] focus:outline-none focus:border-[#102A3E]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[11px] text-[#5A6B78] tabular-nums">
                        {noteDraft.length} / {LIMITS.NOTE_CONTENT}
                        {existingNote?.updatedAt
                          ? ` · آخر تحديث: ${formatArabicDate(existingNote.updatedAt)}`
                          : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        {existingNote && (
                          <button
                            type="button"
                            onClick={handleDeleteNote}
                            disabled={savingNote}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#993E4A] dark:text-[#E39EA7] hover:bg-[#FAF0F1] dark:hover:bg-[#2B1A1F] transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            حذف الملاحظة
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleSaveNote}
                          disabled={savingNote}
                          className="px-4 py-2 rounded-lg btn-primary font-medium text-xs font-medium  transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          {savingNote ? 'جاري الحفظ...' : 'حفظ الملاحظة'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {commentError && (
                  <p className="text-xs text-[#993E4A] dark:text-[#E39EA7] bg-[#FAF0F1] dark:bg-[#2B1A1F] border border-[#E9CCD0] dark:border-[#4A2B33] rounded-lg px-3.5 py-2.5">
                    {commentError}
                  </p>
                )}

                {isUsingLocalPreview && (
                  <p className="text-xs text-[#805E22] dark:text-[#DEC080] bg-[#FBF6EC] dark:bg-[#272017] border border-[#E8D5B2] dark:border-[#443520] rounded-lg px-3.5 py-2.5">
                    يعرض التطبيق حالياً البيانات التأسيسية المحلية. بعد تفعيل البيانات في قاعدة البيانات من لوحة التحكم، تتاح التعليقات العامة على هذا المصطلح مباشرة.
                  </p>
                )}

                <form onSubmit={handleAddComment} className="space-y-2.5">
                  <textarea
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    maxLength={LIMITS.COMMENT_CONTENT}
                    rows={3}
                    placeholder={
                      user
                        ? 'أضف فائدة علمية أو تعليقاً أو تنبيهاً مفيداً حول هذا المصطلح...'
                        : 'سجّل دخولك أولاً لإضافة تعليق أو فائدة علمية...'
                    }
                    className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-4 py-3 text-sm leading-relaxed text-[#102A3E] dark:text-[#F4F1EB] focus:outline-none focus:border-[#102A3E]"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[#5A6B78] tabular-nums">
                      {commentDraft.length} / {LIMITS.COMMENT_CONTENT}
                    </span>
                    {user ? (
                      <button
                        type="submit"
                        disabled={submittingComment || !commentDraft.trim()}
                        className="px-4 py-2 rounded-lg btn-primary font-medium text-xs font-medium  transition-colors whitespace-nowrap disabled:opacity-50"
                      >
                        {submittingComment ? 'جاري النشر...' : 'نشر التعليق'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="px-4 py-2 rounded-lg btn-primary font-medium text-xs font-medium  transition-colors whitespace-nowrap"
                      >
                        تسجيل الدخول للتعليق
                      </button>
                    )}
                  </div>
                </form>

                {loadingComments ? (
                  <p className="text-xs text-[#5A6B78] dark:text-[#98ABBC] py-4 text-center">
                    جاري تحميل التعليقات...
                  </p>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-[#5A6B78] dark:text-[#98ABBC] py-4 text-center border-t border-[#E9E6DF] dark:border-[#1F3344]">
                    لا توجد تعليقات منشورة بعد على هذا المصطلح.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E9E6DF] dark:divide-[#1F3344] border-t border-[#E9E6DF] dark:border-[#1F3344]">
                    {comments.map((c) => {
                      const canManage = user && (user.uid === c.authorId || isAdmin);
                      const isEditing = editingCommentId === c.id;
                      return (
                        <li key={c.id} className="py-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="text-[#5A6B78] dark:text-[#98ABBC]">
                              <span className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">
                                {c.authorName}
                              </span>
                              {c.createdAt ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{formatArabicDate(c.createdAt)}</span>
                                </>
                              ) : null}
                            </div>
                            {canManage && !isEditing && (
                              <div className="flex items-center gap-1">
                                {user.uid === c.authorId && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCommentId(c.id);
                                      setEditingContent(c.content);
                                    }}
                                    className="p-1.5 rounded text-[#5A6B78] hover:text-[#102A3E] dark:text-[#98ABBC] dark:hover:text-[#B0893D]"
                                    aria-label="تعديل التعليق"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(c.id)}
                                  className="p-1.5 rounded text-[#993E4A] dark:text-[#E39EA7] hover:bg-[#FAF0F1] dark:hover:bg-[#2B1A1F]"
                                  aria-label="حذف التعليق"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                value={editingContent}
                                onChange={(e) => setEditingContent(e.target.value)}
                                maxLength={LIMITS.COMMENT_CONTENT}
                                rows={2}
                                className="w-full rounded-lg border border-[#D7D2C7] dark:border-[#2A4154] bg-white dark:bg-[#0F1C27] px-3 py-2 text-sm text-[#102A3E] dark:text-[#F4F1EB]"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateComment(c.id)}
                                  className="px-3 py-1.5 rounded btn-primary font-medium text-xs font-medium"
                                >
                                  حفظ التعديل
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCommentId(null)}
                                  className="px-3 py-1.5 rounded text-xs text-[#5A6B78] dark:text-[#9CB0C0]"
                                >
                                  إلغاء
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap text-[#234156] dark:text-[#E0E6EC]">
                              {c.content}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
