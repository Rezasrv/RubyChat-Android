import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'خطای غیرمنتظره در ارتباط ابری رخ داد.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('RubiChat ErrorBoundary caught error:', error, info);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyDetail = 'لطفاً اتصال اینترنت خود را بررسی کرده و صفحه را نوسازی کنید.';
    try {
      const parsed = JSON.parse(this.state.errorMessage) as {
        operationType?: string;
        path?: string | null;
        error?: string;
      };
      if (parsed && parsed.operationType) {
        friendlyDetail = `خطا در عملیات ابری (${parsed.operationType}${parsed.path ? ` · ${parsed.path}` : ''}): ${parsed.error ?? 'دسترسی نامعتبر'}`;
      }
    } catch {
      if (this.state.errorMessage) {
        friendlyDetail = this.state.errorMessage.slice(0, 220);
      }
    }

    return (
      <div
        dir="rtl"
        className="min-h-dvh w-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4"
      >
        <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-base font-extrabold">اختلال در همگام‌سازی آنلاین</h2>
          <p className="text-xs text-slate-300 leading-relaxed break-words">{friendlyDetail}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full min-h-[44px] rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>تلاش مجدد و بارگذاری آنلاین</span>
          </button>
        </div>
      </div>
    );
  }
}
