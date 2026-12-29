/**
 * Friendly error boundary for the BriefReady browser app.
 *
 * What goes in: Child React tree (<App />).
 * What comes out: The app normally, or a calm white card with a Reload button if something crashes unexpectedly.
 * Why it exists: Prevents a blank white screen if an unexpected browser error ever occurs.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep error handling quiet so client text is never printed to logs.
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] p-4">
          <div className="soft-card w-full max-w-md rounded-2xl p-6 text-center sm:p-8">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              BriefReady ran into an unexpected display error. Reloading the page should fix it.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-gradient mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
