import { Share2, X } from 'lucide-react';
import { Book, EARTHY_SAPPHIRE_BORDER, EARTHY_SAPPHIRE_GRADIENT } from '../types';

interface BookModalProps {
  book: Book;
  disciplineName: string;
  onClose: () => void;
  onShare: (book: Book) => void;
}

export function BookModal({ book, disciplineName, onClose, onShare }: BookModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081118]/60 backdrop-blur-[2px] no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={book.title}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#FFFFFF] border border-[#E3DFD6] rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{ background: EARTHY_SAPPHIRE_GRADIENT, borderColor: EARTHY_SAPPHIRE_BORDER }}
          className="px-6 py-5 border-b flex items-start justify-between gap-4 text-white"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#F5E4BC] mb-1">
              {[disciplineName, book.bookType, book.century].filter(Boolean).join(' · ')}
            </p>
            <h2 className="type-modal-title text-white">
              {book.title}
            </h2>
            <p className="text-sm text-white/85 mt-1">{book.author}</p>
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

        <div className="p-6 space-y-6">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-[#E3DFD6] dark:border-[#273D50] text-sm">
            <div>
              <dt className="text-xs text-[#5A6B78] dark:text-[#93A7B8] mb-1">نوع المصنّف</dt>
              <dd className="font-medium text-[#102A3E] dark:text-[#F4F1EB]">{book.bookType}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A6B78] dark:text-[#93A7B8] mb-1">عدد المجلدات</dt>
              <dd className="font-medium text-[#102A3E] dark:text-[#F4F1EB] tabular-nums">
                {book.volumes || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A6B78] dark:text-[#93A7B8] mb-1">ملاحظة الطبعة والتحقيق</dt>
              <dd className="font-medium text-[#102A3E] dark:text-[#F4F1EB]">
                {book.editionNote || '—'}
              </dd>
            </div>
          </dl>

          <section>
            <h3 className="type-subhead text-[#134E5E] dark:text-[#DEC080] mb-2">
              التعريف بالكتاب
            </h3>
            <p className="type-body text-[#234156] dark:text-[#E0E6EC]">
              {book.summary}
            </p>
          </section>

          {book.keyTopics.length > 0 && (
            <section>
              <h3 className="type-subhead text-[#134E5E] dark:text-[#DEC080] mb-2">
                أبرز المباحث والموضوعات
              </h3>
              <p className="text-sm text-[#415D70] dark:text-[#C5D0DA] leading-relaxed">
                {book.keyTopics.join('  ·  ')}
              </p>
            </section>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => onShare(book)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg btn-primary font-medium text-sm font-medium  transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              مشاركة بطاقة الكتاب
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
