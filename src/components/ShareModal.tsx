import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { useState } from 'react';
import { copyToClipboard, downloadTermCardImage, getSocialShareUrls } from '../lib/arabic';
import { EARTHY_TEAL_BORDER, EARTHY_TEAL_GRADIENT, Term } from '../types';

interface ShareModalProps {
  title: string;
  shareText: string;
  onClose: () => void;
  termForImage?: Term;
  disciplineName?: string;
}

export function ShareModal({
  title,
  shareText,
  onClose,
  termForImage,
  disciplineName,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [generatingImg, setGeneratingImg] = useState(false);
  const urls = getSocialShareUrls(shareText);

  const handleCopy = async () => {
    const ok = await copyToClipboard(shareText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadImage = async () => {
    if (!termForImage || !disciplineName) return;
    setGeneratingImg(true);
    try {
      await downloadTermCardImage(termForImage, disciplineName);
    } finally {
      setGeneratingImg(false);
    }
  };

  const channels = [
    { name: 'واتساب', href: urls.whatsapp, note: 'مشاركة مباشرة أو في المجموعات' },
    { name: 'إكس (تويتر)', href: urls.x, note: 'نشر الفائدة كمنشور نصي' },
    { name: 'تيليجرام', href: urls.telegram, note: 'إرسال للقنوات أو المحادثات' },
    { name: 'فيسبوك', href: urls.facebook, note: 'مشاركة على الصفحة أو المجموعات' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081118]/60 backdrop-blur-[2px] no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`مشاركة ${title}`}
    >
      <div
        className="w-full max-w-lg bg-[#FFFFFF] dark:bg-[#12202C] border border-[#E3DFD6] dark:border-[#273D50] rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{ background: EARTHY_TEAL_GRADIENT, borderColor: EARTHY_TEAL_BORDER }}
          className="flex items-center justify-between gap-4 px-6 py-4 border-b text-white"
        >
          <div className="min-w-0">
            <h3 className="type-card-title text-white truncate">
              مشاركة الفائدة
            </h3>
            <p className="text-xs font-medium text-[#F5E4BC] truncate mt-0.5">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-white/90 hover:text-white hover:bg-white/15 transition-colors shrink-0"
            aria-label="إغلاق نافذة المشاركة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-[#F8F6F1] dark:bg-[#0C161F] border border-[#E3DFD6] dark:border-[#273D50] rounded-lg p-4 max-h-44 overflow-y-auto">
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#254358] dark:text-[#E0E6EC]">
              {shareText}
            </pre>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {channels.map((ch) => (
              <a
                key={ch.name}
                href={ch.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[#E3DFD6] dark:border-[#273D50] bg-white/70 dark:bg-[#192B3B] hover:border-[#102A3E] dark:hover:border-[#B0893D] transition-colors group"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#102A3E] dark:text-[#F4F1EB]">
                    {ch.name}
                  </div>
                  <div className="text-[11px] text-[#5A6B78] dark:text-[#98ABBC] truncate">
                    {ch.note}
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#5A6B78] dark:text-[#98ABBC] group-hover:text-[#102A3E] dark:group-hover:text-[#B0893D] shrink-0" />
              </a>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg btn-primary font-medium text-sm font-medium  transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'تم نسخ النص بنجاح' : 'نسخ الفائدة منسقة'}
            </button>

            {termForImage && disciplineName && (
              <button
                type="button"
                onClick={handleDownloadImage}
                disabled={generatingImg}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#102A3E]/30 dark:border-[#B0893D]/35 text-[#102A3E] dark:text-[#E5CB92] text-sm font-medium hover:bg-[#FBF6EC] dark:hover:bg-[#1E3345] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {generatingImg ? 'جاري التجهيز...' : 'تحميل كبطاقة صورة'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
