import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something unexpected happened while loading this view.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = 'We had trouble accessing your data. Please refresh and sign in again if needed.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('Bloxistar ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white px-6 py-12">
          <div className="max-w-md w-full rounded-3xl border border-blue-200 bg-blue-50/50 p-8 text-center">
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Oops, let&apos;s try that again
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Bloxistar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
