import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('SILLAGE render error:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="shell grid min-h-[70vh] place-items-center">
        <div className="max-w-[420px]">
          <h1 className="h-section">This page failed to load</h1>
          <p className="mt-3 text-ink-2">
            Your shelf and drafts are safe. They are stored in this browser and were not touched.
          </p>
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-6">
            Reload
          </button>
        </div>
      </div>
    );
  }
}
