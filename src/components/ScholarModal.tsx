import { Share2, X } from 'lucide-react';
import { EARTHY_TEAL_BORDER, EARTHY_TEAL_GRADIENT, Scholar } from '../types';

interface ScholarModalProps {
  scholar: Scholar;
  onClose: () => void;
  onShare: (scholar: Scholar) => void;
}

export function ScholarModal({ scholar, onClose, onShare }: ScholarModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081118]/60 backdrop-blur-[2px] no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={scholar.name}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#FFFFFF] border border-[#E3DFD6] rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{ background: EARTHY_TEAL_GRADIENT, borderColor: EARTHY_TEAL_BORDER }}
          className="px-6 py-5 border-b flex items-start justify-between gap-4 text-white"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#F5E4BC] mb-1">
              {[scholar.school, scholar.era, scholar.years].filter(Boolean).join(' · ')}
            </p>
            <h2 className="type-modal-title text-white">
              {scholar.name}
            </h2>
            {scholar.kunya && (
              <p className="text-sm text-white/85 mt-1">{scholar.kunya}</p>
            )}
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
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-[#E3DFD6] dark:border-[#273D50] text-sm">
            <div>
              <dt className="text-xs text-[#5A6B78] dark:text-[#93A7B8] mb-1">التخصص الأبرز</dt>
              <dd className="font-medium text-[#102A3E] dark:text-[#F4F1EB]">{scholar.specialty || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A6B78] dark:text-[#93A7B8] mb-1">الفترة التاريخية</dt>
              <dd className="font-medium text-[#102A3E] dark:text-[#F4F1EB] tabular-nums">
                {scholar.years || scholar.era || '—'}
              </dd>
            </div>
          </dl>

          <section>
            <h3 className="type-subhead text-[#134E5E] dark:text-[#DEC080] mb-2">
              الترجمة المختصرة
            </h3>
            <p className="type-body text-[#234156] dark:text-[#E0E6EC]">
              {scholar.biography}
            </p>
          </section>

          {scholar.quote && (
            <blockquote className="py-5 px-6 border-y border-[#E3DFD6] dark:border-[#273D50] text-center">
              <p className="font-display text-2xl text-[#102A3E] dark:text-[#F4F1EB] leading-relaxed">
                « {scholar.quote} »
              </p>
            </blockquote>
          )}

          {scholar.notableWorks.length > 0 && (
            <section>
              <h3 className="type-subhead text-[#134E5E] dark:text-[#DEC080] mb-3">
                من أبرز مؤلفاته
              </h3>
              <ul className="divide-y divide-[#E9E6DF] dark:divide-[#223749] border-y border-[#E9E6DF] dark:border-[#223749]">
                {scholar.notableWorks.map((work, idx) => (
                  <li
                    key={`${work}-${idx}`}
                    className="py-2.5 text-sm text-[#1E3A4F] dark:text-[#E0E6EC] flex items-center gap-3"
                  >
                    <span className="text-xs text-[#B0893D] dark:text-[#DEC080] tabular-nums w-6">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{work}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => onShare(scholar)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg btn-primary font-medium text-sm font-medium  transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              مشاركة الترجمة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
