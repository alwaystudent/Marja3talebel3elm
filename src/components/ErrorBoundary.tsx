import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'حدث خطأ غير متوقع أثناء عرض الصفحة.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && parsed.error) {
        message = parsed.error.includes('Missing or insufficient permissions')
          ? 'تعذّر إتمام العملية لعدم كفاية الصلاحيات.'
          : parsed.error;
      }
    } catch {
      if (error.message) message = error.message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F8F6F1] dark:bg-[#0C161F] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-[#FFFFFF] dark:bg-[#132230] border border-[#E3DFD6] dark:border-[#243A4C] rounded-2xl card-elevated p-8 text-center">
            <h1 className="font-display text-3xl text-[#102A3E] dark:text-[#F4F1EB] mb-3">
              تنبيه في العرض
            </h1>
            <p className="text-sm text-[#5A6B78] dark:text-[#A9B8C6] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg btn-primary font-medium text-sm font-medium  transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
