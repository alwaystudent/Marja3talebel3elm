import { BookOpen, ExternalLink, Globe, ScrollText } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CLASSICAL_AND_CONTEMPORARY_SOURCES,
  ScholarlyPeriod,
  SOURCES_METHODOLOGY_TEXT,
  TRUSTED_SCHOLARLY_SITES,
} from '../data/sourcesData';
import {
  Discipline,
  EARTHY_SAPPHIRE_BORDER,
  EARTHY_SAPPHIRE_GRADIENT,
  EARTHY_TEAL_BORDER,
  EARTHY_TEAL_GRADIENT,
} from '../types';

interface SourcesDirectoryProps {
  disciplinesById: Record<string, Discipline>;
  disciplines: Discipline[];
}

export function SourcesDirectory({ disciplinesById, disciplines }: SourcesDirectoryProps) {
  const [periodFilter, setPeriodFilter] = useState<'all' | ScholarlyPeriod>('all');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');

  const mutaqaddiminCount = useMemo(
    () => CLASSICAL_AND_CONTEMPORARY_SOURCES.filter((s) => s.period === 'mutaqaddimin').length,
    [],
  );
  const mutaakhkhirinCount = useMemo(
    () => CLASSICAL_AND_CONTEMPORARY_SOURCES.filter((s) => s.period === 'mutaakhkhirin').length,
    [],
  );

  const filteredBooks = useMemo(() => {
    return CLASSICAL_AND_CONTEMPORARY_SOURCES.filter((src) => {
      if (periodFilter !== 'all' && src.period !== periodFilter) return false;
      if (disciplineFilter !== 'all' && src.disciplineId !== disciplineFilter) return false;
      return true;
    });
  }, [periodFilter, disciplineFilter]);

  return (
    <div className="space-y-9">
      {/* Methodology Banner */}
      <section className="bg-[#FFFFFF] border border-[#E3DFD6] rounded-2xl card-elevated overflow-hidden">
        <div
          style={{
            background: EARTHY_TEAL_GRADIENT,
            borderColor: EARTHY_TEAL_BORDER,
          }}
          className="px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3 text-white"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/45"
              style={{ backgroundColor: '#E07A2F' }}
              aria-hidden="true"
            />
            <ScrollText className="w-4 h-4 text-[#F5E4BC] shrink-0" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-bold text-white">
              منهجية التوثيق والمصادر المعتمدة
            </h2>
          </div>
          <span className="text-xs font-medium text-[#F5E4BC] tabular-nums whitespace-nowrap">
            {TRUSTED_SCHOLARLY_SITES.length} مواقع · {CLASSICAL_AND_CONTEMPORARY_SOURCES.length} مصنفاً
          </span>
        </div>

        <div className="p-6 space-y-5">
          <p className="type-body text-[#234156] leading-loose max-w-[82ch]">
            {SOURCES_METHODOLOGY_TEXT}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#EFECE4]">
            <div>
              <div className="text-xs text-[#8C6928] font-medium mb-1">الأصل الأول</div>
              <p className="text-sm font-semibold text-[#102A3E]">
                القرآن الكريم والسنة النبوية الصحيحة
              </p>
              <p className="text-xs text-[#5A6B78] mt-0.5 leading-relaxed">
                بفهم سلف الأمة من الصحابة والتابعين وأتباعهم بإحسان.
              </p>
            </div>
            <div>
              <div className="text-xs text-[#8C6928] font-medium mb-1">كتب المتقدمين</div>
              <p className="text-sm font-semibold text-[#102A3E] tabular-nums">
                {mutaqaddiminCount} مرجعاً أصيلاً
              </p>
              <p className="text-xs text-[#5A6B78] mt-0.5 leading-relaxed">
                دواوين السنة، كتب العقيدة المسندة، والموسوعات الفقهية والأصولية المحررة.
              </p>
            </div>
            <div>
              <div className="text-xs text-[#8C6928] font-medium mb-1">المتأخرون والمعاصرون</div>
              <p className="text-sm font-semibold text-[#102A3E] tabular-nums">
                {mutaakhkhirinCount} مصنفاً وفتاوى معتمدة
              </p>
              <p className="text-xs text-[#5A6B78] mt-0.5 leading-relaxed">
                شروح وفتاوى كبار علماء أهل السنة واللجنة الدائمة للإفتاء.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Trusted Scholarly Websites */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#96722D] mb-1">التوثيق الرقمي المباشر</p>
            <h2 className="type-section text-[#102A3E]">المواقع العلمية الرسمية الموثوقة</h2>
          </div>
          <p className="text-xs text-[#5A6B78]">
            روابط مباشرة لمواقع العلماء والهيئات العلمية المعتمدة
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {TRUSTED_SCHOLARLY_SITES.map((site) => (
            <article
              key={site.id}
              className="bg-[#FFFFFF] border border-[#E3DFD6] rounded-2xl card-elevated overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div
                  style={{
                    background: EARTHY_SAPPHIRE_GRADIENT,
                    borderColor: EARTHY_SAPPHIRE_BORDER,
                  }}
                  className="px-5 py-3.5 border-b flex items-start justify-between gap-3 text-white"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#F5E4BC]">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/45"
                        style={{ backgroundColor: '#E07A2F' }}
                        aria-hidden="true"
                      />
                      <span className="font-medium truncate" dir="ltr">
                        {site.domainLabel}
                      </span>
                    </div>
                    <h3 className="text-[15px] font-bold text-white leading-snug">
                      {site.name}
                    </h3>
                  </div>
                  <Globe className="w-4 h-4 text-[#F5E4BC] shrink-0 mt-1" aria-hidden="true" />
                </div>

                <div className="p-5 space-y-2.5">
                  {site.supervisor && (
                    <p className="text-xs font-medium text-[#8C6928]">{site.supervisor}</p>
                  )}
                  <p className="text-xs text-[#4B6476] leading-relaxed">{site.description}</p>
                  <p className="text-[11px] text-[#5A6B78] pt-2 border-t border-[#EFECE4]">
                    المجال: {site.scope}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-4 pt-1">
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E5E] hover:text-[#B45309] transition-colors"
                >
                  <span>زيارة الموقع الرسمي</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 2: Classical & Contemporary Books */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#96722D] mb-1">ثبت المصادر والمراجع</p>
            <h2 className="type-section text-[#102A3E]">
              مراجع المتقدمين والمتأخرين من أهل السنة والجماعة
            </h2>
          </div>

          <div
            role="group"
            aria-label="تصفية حسب الطبقة الزمنية"
            className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg w-fit"
          >
            {(
              [
                { key: 'all', label: `الكل (${CLASSICAL_AND_CONTEMPORARY_SOURCES.length})` },
                { key: 'mutaqaddimin', label: `المتقدمون (${mutaqaddiminCount})` },
                { key: 'mutaakhkhirin', label: `المتأخرون والمعاصرون (${mutaakhkhirinCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPeriodFilter(opt.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  periodFilter === opt.key
                    ? 'bg-[#FFFFFF] text-[#102A3E] shadow-sm font-semibold'
                    : 'text-[#5A6B78] hover:text-[#102A3E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Discipline hairline filter */}
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => setDisciplineFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors whitespace-nowrap ${
              disciplineFilter === 'all'
                ? 'bg-[#102A3E] text-white border-[#102A3E] font-medium'
                : 'bg-white text-[#4F6778] border-[#DDD8CE] hover:bg-[#F5F2EC]'
            }`}
          >
            جميع الفنون
          </button>
          {disciplines.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDisciplineFilter(d.id)}
              className={`px-3 py-1.5 rounded-lg text-xs border transition-colors whitespace-nowrap ${
                disciplineFilter === d.id
                  ? 'bg-[#102A3E] text-white border-[#102A3E] font-medium'
                  : 'bg-white text-[#4F6778] border-[#DDD8CE] hover:bg-[#F5F2EC]'
              }`}
            >
              {d.name}
            </button>
          ))}
        </div>

        {filteredBooks.length === 0 ? (
          <div className="py-12 text-center bg-[#FFFFFF] border border-[#E3DFD6] rounded-2xl text-sm text-[#5A6B78]">
            لا توجد مراجع مطابقة لهذه التصفية.
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E3DFD6] rounded-2xl card-elevated overflow-hidden">
            <div
              style={{
                background: EARTHY_TEAL_GRADIENT,
                borderColor: EARTHY_TEAL_BORDER,
              }}
              className="px-5 sm:px-6 py-3 flex items-center justify-between gap-3 border-b text-white"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/45"
                  style={{ backgroundColor: '#E07A2F' }}
                  aria-hidden="true"
                />
                <BookOpen className="w-4 h-4 text-[#F5E4BC] shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-white">
                  قائمة الكتب والمراجع المحققة
                </span>
              </div>
              <span className="text-xs font-medium text-[#F5E4BC] tabular-nums whitespace-nowrap">
                {filteredBooks.length} مرجعاً
              </span>
            </div>

            <div className="divide-y divide-[#EFECE4]">
              {filteredBooks.map((book, idx) => {
                const discName = disciplinesById[book.disciplineId]?.name || 'عام';
                const periodLabel =
                  book.period === 'mutaqaddimin' ? 'المتقدمون' : 'المتأخرون والمعاصرون';
                return (
                  <article
                    key={book.id}
                    className="p-5 sm:px-6 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-[#F8F6F1]/70 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8C6928] tabular-nums">
                        <span>{String(idx + 1).padStart(2, '0')}</span>
                        <span className="text-[#CFC8BA]" aria-hidden="true">·</span>
                        <span className="font-medium">{periodLabel}</span>
                        <span className="text-[#CFC8BA]" aria-hidden="true">·</span>
                        <span>{discName}</span>
                        <span className="text-[#CFC8BA]" aria-hidden="true">·</span>
                        <span className="text-[#5A6B78]">{book.deathYear}</span>
                      </div>
                      <h3 className="text-[15px] font-bold text-[#102A3E] leading-snug">
                        {book.title}
                      </h3>
                      <p className="text-xs font-medium text-[#365367]">
                        {book.author}
                        {book.editionNote ? ` · ${book.editionNote}` : ''}
                      </p>
                      <p className="text-xs text-[#5A6B78] leading-relaxed max-w-[78ch]">
                        {book.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
