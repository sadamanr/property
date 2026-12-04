import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F7] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-neutral-200 rounded-xl p-8">
            <h1 className="font-display text-2xl font-semibold text-neutral-900 mb-3">
              Terjadi Gangguan Sistem
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed mb-6">
              Aplikasi mengalami kendala saat memproses data. Silakan muat ulang halaman atau hubungi administrator.
            </p>
            <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-3 text-xs font-mono text-neutral-700 break-words mb-6">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#14181F] text-white rounded-lg hover:bg-neutral-800 transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
