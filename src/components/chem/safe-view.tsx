"use client";

import React, { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  viewName: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error boundary for individual dashboard views.
 * Catches chunk-loading failures (when the dev server OOMs during compilation)
 * and shows a friendly retry button instead of crashing the whole page.
 */
export class SafeView extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    // Force a page reload to re-attempt chunk compilation
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-4">
          <div className="text-5xl">⚠️</div>
          <h2 className="text-lg font-bold">{this.props.viewName} failed to load</h2>
          <p className="max-w-md text-center text-sm text-muted-foreground">
            The server may be busy compiling this view. Please try again — it usually
            works on the second attempt once the code is cached.
          </p>
          <div className="flex gap-2">
            <button
              onClick={this.handleRetry}
              className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90"
            >
              Try again
            </button>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="rounded-full border border-border/60 bg-card/50 px-6 py-2 text-sm font-medium transition hover:bg-card"
            >
              Dismiss
            </button>
          </div>
          {this.state.error && (
            <details className="mt-2 max-w-lg text-xs text-muted-foreground">
              <summary className="cursor-pointer">Error details</summary>
              <pre className="mt-2 whitespace-pre-wrap break-all rounded-lg bg-card/50 p-3">
                {this.state.error.message}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
