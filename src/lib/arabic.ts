import { Book, CATEGORY_MAP, Scholar, Term } from '../types';

/**
 * Normalizes Arabic text for diacritic-insensitive, alef/ta-marbuta tolerant search.
 */
export function normalizeArabic(input: string): string {
  return (input || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Remove tashkeel & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .trim();
}

export function makeSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  const cleaned = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 18) || 'item';
  return `${cleaned}-${stamp}-${random}`;
}

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const trimmed = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return trimmed || makeSafeId(fallbackPrefix);
}

export function formatArabicDate(value: unknown): string {
  if (!value) return '';
  let date: Date | null = null;
  try {
    if (value instanceof Date) {
      date = value;
    } else if (typeof value === 'object' && value !== null) {
      const candidate = value as { toDate?: () => Date; seconds?: number };
      if (typeof candidate.toDate === 'function') {
        date = candidate.toDate();
      } else if (typeof candidate.seconds === 'number') {
        date = new Date(candidate.seconds * 1000);
      }
    } else if (typeof value === 'string' || typeof value === 'number') {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) date = parsed;
    }
  } catch {
    return '';
  }
  if (!date || Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('ar', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function buildTermShareText(term: Term, disciplineName: string): string {
  const cat = CATEGORY_MAP[term.category];
  const lines = [
    `【${term.title}】`,
    `${disciplineName} · ${cat.label}`,
    '',
    `التعريف الاصطلاحي: ${term.technicalDef}`,
  ];
  if (term.linguisticDef) {
    lines.push(`في اللغة: ${term.linguisticDef}`);
  }
  if (term.breakdown.length > 0) {
    lines.push('', `${term.breakdownTitle || 'التفصيل'}:`);
    term.breakdown.slice(0, 6).forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.title}${item.detail ? `: ${item.detail}` : ''}`);
    });
    if (term.breakdown.length > 6) {
      lines.push(`... وغيرها (${term.breakdown.length} عنصراً)`);
    }
  }
  if (term.evidence) {
    lines.push('', `الدليل: ${term.evidence}`);
  }
  if (term.bookTitle || term.scholarName) {
    lines.push(`المصدر: ${[term.bookTitle, term.scholarName].filter(Boolean).join(' — ')}`);
  }
  lines.push('', 'من تطبيق خزانة المصطلحات');
  return lines.join('\n');
}

export function buildScholarShareText(scholar: Scholar): string {
  return [
    `【ترجمة: ${scholar.name}】`,
    [scholar.kunya, scholar.years, scholar.school].filter(Boolean).join(' · '),
    '',
    scholar.biography,
    scholar.quote ? `\nمن أقواله: «${scholar.quote}»` : '',
    scholar.notableWorks.length > 0 ? `\nأبرز مؤلفاته: ${scholar.notableWorks.slice(0, 4).join('، ')}` : '',
    '\nمن تطبيق خزانة المصطلحات',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildBookShareText(book: Book, disciplineName: string): string {
  return [
    `【كتاب: ${book.title}】`,
    `${book.author} · ${disciplineName} · ${book.bookType}`,
    book.century ? `القرن / العصر: ${book.century}` : '',
    '',
    book.summary,
    '\nمن تطبيق خزانة المصطلحات',
  ]
    .filter(Boolean)
    .join('\n');
}

export function getSocialShareUrls(text: string, url?: string) {
  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const encodedText = encodeURIComponent(text);
  const encodedUrl = encodeURIComponent(shareUrl);
  return {
    whatsapp: `https://api.whatsapp.com/send?text=${encodedText}`,
    x: `https://twitter.com/intent/tweet?text=${encodedText}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
  };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates an eye-friendly downloadable Islamic editorial PNG card for social media sharing.
 */
export async function downloadTermCardImage(term: Term, disciplineName: string): Promise<void> {
  if (typeof document === 'undefined') return;
  const cat = CATEGORY_MAP[term.category];
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Refined alabaster ivory background
  ctx.fillStyle = '#F8F6F1';
  ctx.fillRect(0, 0, width, height);

  // Subtle double architectural frame
  ctx.strokeStyle = '#DDD7C9';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = '#B0893D';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Subtle top color band
  ctx.fillStyle = cat.printBg;
  ctx.fillRect(66, 66, width - 132, 92);

  // RTL text rendering
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  // Top metadata line
  ctx.fillStyle = cat.printText;
  ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${disciplineName}  ·  ${cat.label}`, width / 2, 122);

  // Term title
  ctx.fillStyle = '#102A3E';
  ctx.font = '700 54px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(term.title, width / 2, 272);

  // Subtle ornamental divider
  ctx.strokeStyle = '#B0893D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, 316);
  ctx.lineTo(width / 2 + 120, 316);
  ctx.stroke();

  // Helper to wrap RTL Arabic text cleanly
  const drawWrapped = (
    text: string,
    centerX: number,
    startY: number,
    maxWidth: number,
    lineHeight: number,
    maxLines: number,
  ): number => {
    const words = text.split(/\s+/);
    let line = '';
    let y = startY;
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, centerX, y);
        line = words[i];
        y += lineHeight;
        lines++;
        if (lines >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line && lines < maxLines) {
      ctx.fillText(line, centerX, y);
      y += lineHeight;
    }
    return y;
  };

  // Technical definition
  ctx.fillStyle = '#243C4E';
  ctx.font = '400 30px "IBM Plex Sans Arabic", sans-serif';
  let cursorY = drawWrapped(term.technicalDef, width / 2, 405, 820, 54, 5);

  // Breakdown highlights if present
  if (term.breakdown.length > 0 && cursorY < 760) {
    cursorY += 26;
    ctx.fillStyle = cat.printText;
    ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(term.breakdownTitle || 'أبرز العناصر', width / 2, cursorY);
    cursorY += 46;
    ctx.fillStyle = '#3B5263';
    ctx.font = '400 24px "IBM Plex Sans Arabic", sans-serif';
    const preview = term.breakdown
      .slice(0, 4)
      .map((b, i) => `${i + 1}. ${b.title}`)
      .join('   ·   ');
    cursorY = drawWrapped(preview, width / 2, cursorY, 820, 42, 2);
  }

  // Evidence quote
  if (term.evidence && cursorY < 860) {
    cursorY += 30;
    ctx.fillStyle = '#876424';
    ctx.font = '400 28px "Amiri", serif';
    drawWrapped(`« ${term.evidence} »`, width / 2, cursorY, 800, 46, 2);
  }

  // Footer
  ctx.fillStyle = '#5A6B78';
  ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
  const sourceLine = [term.bookTitle, term.scholarName].filter(Boolean).join(' — ');
  if (sourceLine) {
    ctx.fillText(sourceLine, width / 2, 920);
  }
  ctx.fillStyle = '#134E5E';
  ctx.font = '700 30px "Amiri", serif';
  ctx.fillText('خزانة المصطلحات', width / 2, 976);

  const link = document.createElement('a');
  link.download = `${term.id}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
