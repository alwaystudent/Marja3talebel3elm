import { TERM_DETAILED_CITATIONS } from '../data/sourcesData';
import { CATEGORY_MAP, Discipline, PrintMode, TermNote } from '../types';

interface PrintReportProps {
  mode: PrintMode;
  disciplinesById: Record<string, Discipline>;
  userNotes: Record<string, TermNote>;
}

export function PrintReport({ mode, disciplinesById, userNotes }: PrintReportProps) {
  if (mode.type === 'none') return null;

  const today = new Intl.DateTimeFormat('ar', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <div dir="rtl" className="print-only bg-white text-[#102A3E] p-2 font-sans">
      <div className="border-b border-[#D2CCC0] pb-4 mb-6 flex items-end justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#F8F6F1] border border-[#DDD7C9] shrink-0">
            <img
              src="/src/assets/images/khizanat_manuscript_logo_1798582596234.jpg"
              alt="شعار خزانة المصطلحات"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.35]"
            />
          </div>
          <div>
            <p className="text-xs text-[#8C6928] mb-1">بسم الله الرحمن الرحيم</p>
            <h1 className="type-section text-[#102A3E]">خزانة المصطلحات</h1>
            <p className="text-sm text-[#4B6476] mt-0.5">
              {mode.type === 'single-term' && `بطاقة مصطلح شرعي · ${mode.term.title}`}
              {mode.type === 'terms-catalog' && mode.title}
              {mode.type === 'scholars-catalog' && mode.title}
              {mode.type === 'books-catalog' && mode.title}
            </p>
          </div>
        </div>
        <div className="text-left text-xs text-[#5A6B78] tabular-nums">
          <div>تاريخ الإصدار: {today}</div>
          {mode.type === 'terms-catalog' && <div className="mt-1">{mode.subtitle}</div>}
        </div>
      </div>

      {mode.type === 'single-term' && (() => {
        const term = mode.term;
        const cat = CATEGORY_MAP[term.category];
        const disc = disciplinesById[term.disciplineId]?.name || 'عام';
        const note = mode.includeNote ? userNotes[term.id]?.note : '';
        return (
          <article className="space-y-5">
            <div
              className="rounded-lg p-5 border"
              style={{
                backgroundColor: cat.printBg,
                borderColor: cat.printBorder,
                color: cat.printText,
              }}
            >
              <div className="text-xs font-medium mb-1">
                {disc} · {cat.label}
                {term.madhhabOrEra ? ` · ${term.madhhabOrEra}` : ''}
              </div>
              <h2 className="type-section text-[#102A3E]">{term.title}</h2>
            </div>

            {term.linguisticDef && (
              <section className="border-b border-[#E3DFD6] pb-4">
                <h3 className="type-subhead text-[#102A3E] mb-1.5">التعريف اللغوي</h3>
                <p className="text-sm leading-loose text-[#1B364A]">{term.linguisticDef}</p>
              </section>
            )}

            <section className="border-b border-[#E3DFD6] pb-4">
              <h3 className="type-subhead text-[#102A3E] mb-1.5">التعريف الاصطلاحي</h3>
              <p className="text-sm leading-loose text-[#1B364A]">{term.technicalDef}</p>
            </section>

            {term.breakdown.length > 0 && (
              <section className="print-card space-y-3">
                <h3 className="type-subhead text-[#102A3E]">
                  {term.breakdownTitle || 'التقسيمات والعناصر'}
                </h3>
                <div className="space-y-2">
                  {term.breakdown.map((item, idx) => {
                    const ic = CATEGORY_MAP[item.category];
                    return (
                      <div
                        key={`${item.title}-${idx}`}
                        className="rounded-lg p-3 border"
                        style={{
                          backgroundColor: ic.printBg,
                          borderColor: ic.printBorder,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-sm text-[#102A3E] tabular-nums">
                            {idx + 1}. {item.title}
                          </span>
                          <span className="text-xs font-medium" style={{ color: ic.printText }}>
                            {ic.shortLabel}
                          </span>
                        </div>
                        {item.detail && (
                          <p className="text-xs leading-relaxed text-[#345165]">{item.detail}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {term.evidence && (
              <section className="border border-[#E3DFD6] rounded-lg p-4 bg-[#FCFBF8] print-card">
                <h3 className="font-display text-lg font-bold text-[#805E22] mb-1">الدليل والاستشهاد</h3>
                <p className="font-display text-lg leading-relaxed text-[#102A3E]">{term.evidence}</p>
                {term.sourceCitation && (
                  <p className="text-xs text-[#5A6B78] mt-2">{term.sourceCitation}</p>
                )}
              </section>
            )}

            {(term.bookTitle || term.scholarName) && (
              <section className="text-xs text-[#4B6476] pt-1">
                المرجع الأساس: {[term.bookTitle, term.scholarName].filter(Boolean).join(' — ')}
              </section>
            )}

            {(() => {
              const detailed = TERM_DETAILED_CITATIONS[term.id];
              if (!detailed) return null;
              return (
                <section className="border border-[#E3DFD6] rounded-lg p-4 bg-[#FCFBF8] print-card space-y-2.5">
                  <h3 className="text-sm font-bold text-[#4E613D]">
                    توثيق المصادر والمراجع المعتمدة (المتقدمون والمتأخرون)
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-[11px] text-[#234156] leading-relaxed">
                    <div>
                      <div className="font-semibold text-[#102A3E] mb-1">من كتب المتقدمين:</div>
                      <ul className="list-disc pr-4 space-y-0.5">
                        {detailed.mutaqaddimin.map((s, i) => (
                          <li key={`pmq-${i}`}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-[#102A3E] mb-1">من كتب المتأخرين والمعاصرين:</div>
                      <ul className="list-disc pr-4 space-y-0.5">
                        {detailed.mutaakhkhirin.map((s, i) => (
                          <li key={`pmk-${i}`}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  {detailed.sites.length > 0 && (
                    <p className="text-[10px] text-[#5A6B78] pt-1 border-t border-[#ECE8DF]">
                      المواقع الرسمية الموثوقة:{' '}
                      {detailed.sites
                        .map((st) => `${st.label} (${st.url.replace(/^https?:\/\//, '')})`)
                        .join(' · ')}
                    </p>
                  )}
                </section>
              );
            })()}

            {note && (
              <section className="border border-[#E6D4B2] rounded-lg p-4 bg-[#FAF6EE] print-card">
                <h3 className="font-display text-lg font-bold text-[#102A3E] mb-1">ملاحظاتي الشخصية</h3>
                <p className="text-sm leading-loose whitespace-pre-wrap text-[#1B364A]">{note}</p>
              </section>
            )}
          </article>
        );
      })()}

      {mode.type === 'terms-catalog' && (
        <div className="space-y-5">
          {mode.terms.map((term, index) => {
            const cat = CATEGORY_MAP[term.category];
            const disc = disciplinesById[term.disciplineId]?.name || 'عام';
            const note = mode.includeNotes ? userNotes[term.id]?.note : '';
            return (
              <article
                key={term.id}
                className="print-card border border-[#DDD8CE] rounded-lg overflow-hidden"
              >
                <div
                  className="px-4 py-2.5 flex items-center justify-between gap-3 border-b"
                  style={{ backgroundColor: cat.printBg, borderColor: cat.printBorder }}
                >
                  <h2 className="type-subhead text-[#102A3E] tabular-nums">
                    {index + 1}. {term.title}
                  </h2>
                  <span className="text-xs font-medium" style={{ color: cat.printText }}>
                    {disc} · {cat.label}
                  </span>
                </div>
                <div className="p-4 space-y-2.5">
                  <p className="text-xs leading-relaxed text-[#1E3A4F]">
                    <strong>الاصطلاح:</strong> {term.technicalDef}
                  </p>
                  {term.linguisticDef && (
                    <p className="text-xs leading-relaxed text-[#4D6677]">
                      <strong>اللغة:</strong> {term.linguisticDef}
                    </p>
                  )}
                  {term.breakdown.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {term.breakdown.map((b, bi) => {
                        const bc = CATEGORY_MAP[b.category];
                        return (
                          <div
                            key={`${b.title}-${bi}`}
                            className="px-2.5 py-1.5 rounded border text-[11px]"
                            style={{ backgroundColor: bc.printBg, borderColor: bc.printBorder }}
                          >
                            <span className="font-semibold text-[#102A3E]">{b.title}</span>
                            <span className="mx-1 text-[#5A6B78]">·</span>
                            <span style={{ color: bc.printText }}>{bc.shortLabel}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {term.evidence && (
                    <p className="text-xs font-display text-[#805E22] pt-1">
                      الدليل: {term.evidence}
                    </p>
                  )}
                  {note && (
                    <p className="text-xs text-[#102A3E] bg-[#FAF5EB] border border-[#E8D7B8] rounded px-3 py-1.5">
                      <strong>ملاحظة شخصية:</strong> {note}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {mode.type === 'scholars-catalog' && (
        <div className="space-y-4">
          {mode.scholars.map((s, idx) => (
            <article key={s.id} className="print-card border border-[#DDD8CE] rounded-lg p-4 space-y-2">
              <div className="flex items-baseline justify-between gap-3 border-b border-[#F0EDE6] pb-2">
                <h2 className="type-card-title text-[#102A3E] tabular-nums">
                  {idx + 1}. {s.name}
                </h2>
                <span className="text-xs text-[#5A6B78] tabular-nums">{s.years}</span>
              </div>
              <p className="text-xs text-[#8C6928]">
                {[s.kunya, s.school, s.specialty].filter(Boolean).join(' · ')}
              </p>
              <p className="text-xs leading-relaxed text-[#1E3A4F]">{s.biography}</p>
              {s.notableWorks.length > 0 && (
                <p className="text-xs text-[#4D6677]">
                  <strong>أبرز المؤلفات:</strong> {s.notableWorks.join('، ')}
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      {mode.type === 'books-catalog' && (
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[#F0EDE6] text-[#102A3E]">
              <th className="border border-[#D5CFC4] p-2 text-right">#</th>
              <th className="border border-[#D5CFC4] p-2 text-right">عنوان الكتاب</th>
              <th className="border border-[#D5CFC4] p-2 text-right">المؤلف</th>
              <th className="border border-[#D5CFC4] p-2 text-right">الفن</th>
              <th className="border border-[#D5CFC4] p-2 text-right">النوع</th>
              <th className="border border-[#D5CFC4] p-2 text-right">العصر / المجلدات</th>
            </tr>
          </thead>
          <tbody>
            {mode.books.map((b, idx) => (
              <tr key={b.id} className="print-card">
                <td className="border border-[#E0DCD2] p-2 tabular-nums">{idx + 1}</td>
                <td className="border border-[#E0DCD2] p-2 font-semibold">{b.title}</td>
                <td className="border border-[#E0DCD2] p-2">{b.author}</td>
                <td className="border border-[#E0DCD2] p-2">
                  {disciplinesById[b.disciplineId]?.name || 'عام'}
                </td>
                <td className="border border-[#E0DCD2] p-2">{b.bookType}</td>
                <td className="border border-[#E0DCD2] p-2">
                  {[b.century, b.volumes].filter(Boolean).join(' · ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <footer className="mt-8 pt-3 border-t border-[#E3DFD6] text-center text-[11px] text-[#5A6B78]">
        خزانة المصطلحات — توثيق من كتب ومواقع علماء أهل السنة والجماعة بفهم سلف الأمة من المتقدمين والمتأخرين
      </footer>
    </div>
  );
}
