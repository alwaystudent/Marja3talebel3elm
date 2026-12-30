import { Check, Copy, Download, Monitor, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { copyToClipboard } from '../lib/arabic';
import { EARTHY_TEAL_BORDER, EARTHY_TEAL_GRADIENT } from '../types';

interface PWAInstallModalProps {
  isIOS: boolean;
  isAndroid: boolean;
  isInIframe: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}

const LOGO_IMG = '/src/assets/images/khizanat_manuscript_logo_1798582596234.jpg';

export function PWAInstallModal({
  isIOS,
  isAndroid,
  isInIframe,
  onClose,
  onToast,
}: PWAInstallModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopyUrl = async () => {
    const ok = await copyToClipboard(window.location.origin);
    if (ok) {
      setCopied(true);
      onToast('تم نسخ رابط التطبيق لفتحه مباشرة في المتصفح.');
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      onToast('تعذر نسخ الرابط تلقائياً، يرجى نسخه من شريط العنوان.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#081118]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#FFFFFF] dark:bg-[#11202D] border border-[#E3DFD6] dark:border-[#243A4C] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{ background: EARTHY_TEAL_GRADIENT, borderColor: EARTHY_TEAL_BORDER }}
          className="px-6 pt-5 pb-4 border-b flex items-center justify-between gap-4 text-white"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-xl overflow-hidden bg-[#F8F6F1] border border-white/30 inline-flex items-center justify-center shrink-0">
              <img
                src={LOGO_IMG}
                alt="شعار خزانة المصطلحات"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.45]"
              />
            </span>
            <div className="min-w-0">
              <h2
                id="pwa-install-title"
                className="type-card-title font-bold text-white truncate"
              >
                تثبيت تطبيق خزانة المصطلحات
              </h2>
              <p className="type-meta text-[#F5E4BC]">
                وصول سريع وتصفّح مريح كالتطبيقات المثبتة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-white/90 hover:text-white hover:bg-white/15 shrink-0 transition-colors"
            aria-label="إغلاق نافذة التثبيت"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isInIframe && (
            <div className="rounded-xl bg-[#FBF6EC] dark:bg-[#1B2B39] border border-[#E5DAC2] dark:border-[#B0893D]/35 px-4 py-3 text-xs leading-relaxed text-[#5C4517] dark:text-[#E5C989]">
              أنت تتصفح المنصة داخل نافذة معاينة مدمجة؛ لذلك يمنع المتصفح إظهار نافذة التثبيت التلقائية هنا. انسخ رابط المنصة وافتحه مباشرة في تبويب مستقل ليظهر زر التثبيت الفوري.
            </div>
          )}

          {isIOS ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#134E5E] dark:text-[#DEC080]">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>التثبيت على iPhone / iPad (متصفح Safari)</span>
              </div>
              <ol className="space-y-2.5 text-sm text-[#395163] dark:text-[#CBD5DF] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#F1EFE9] dark:bg-[#1C3042] text-[#134E5E] dark:text-[#DEC080] text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <span>
                    اضغط على أيقونة <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">المشاركة</strong>{' '}
                    <Share className="inline w-3.5 h-3.5 mx-0.5 text-[#134E5E] dark:text-[#DEC080]" /> في شريط Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#F1EFE9] dark:bg-[#1C3042] text-[#134E5E] dark:text-[#DEC080] text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <span>
                    اختر <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">«إضافة إلى الشاشة الرئيسية»</strong> ثم اضغط <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">إضافة</strong>.
                  </span>
                </li>
              </ol>
            </div>
          ) : isAndroid ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#134E5E] dark:text-[#DEC080]">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>التثبيت على هاتف أندرويد</span>
              </div>
              <ol className="space-y-2.5 text-sm text-[#395163] dark:text-[#CBD5DF] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#F1EFE9] dark:bg-[#1C3042] text-[#134E5E] dark:text-[#DEC080] text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <span>
                    افتح الرابط في متصفح Chrome أو Edge ليظهر لك خيار <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">تثبيت التطبيق</strong> مباشرة.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#F1EFE9] dark:bg-[#1C3042] text-[#134E5E] dark:text-[#DEC080] text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <span>
                    إن لم تظهر النافذة تلقائياً، اختر <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">«الإضافة إلى الشاشة الرئيسية»</strong> أو <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">«تثبيت التطبيق»</strong> من قائمة المتصفح.
                  </span>
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#134E5E] dark:text-[#DEC080]">
                <Monitor className="w-4 h-4 shrink-0" />
                <span>التثبيت على الحاسوب أو المتصفح</span>
              </div>
              <p className="text-sm text-[#395163] dark:text-[#CBD5DF] leading-relaxed">
                افتح المنصة مباشرة في متصفح <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">Chrome</strong> أو <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">Edge</strong> واضغط على أيقونة <strong className="font-semibold text-[#102A3E] dark:text-[#F4F1EB]">التثبيت</strong>{' '}
                <Download className="inline w-3.5 h-3.5 mx-0.5 text-[#134E5E] dark:text-[#DEC080]" /> التي تظهر في شريط العنوان لتثبيت التطبيق فوراً على جهازك.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg btn-primary text-sm font-medium transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
              <span>{copied ? 'تم نسخ الرابط' : 'نسخ رابط التطبيق'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 py-2 rounded-lg border border-[#D0CABD] dark:border-[#2C4357] text-sm font-medium text-[#102A3E] dark:text-[#F4F1EB] hover:bg-[#F5F2EC] dark:hover:bg-[#192B3A] transition-colors whitespace-nowrap"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
