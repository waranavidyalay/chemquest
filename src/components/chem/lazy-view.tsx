"use client";

import React, { Component, lazy, Suspense, type ReactNode } from "react";

interface LazyViewProps {
  importFn: () => Promise<{ default: React.ComponentType } | { [key: string]: React.ComponentType }>;
  exportName?: string;
  viewName: string;
}

interface LazyViewState {
  hasError: boolean;
  error: Error | null;
  Comp: React.ComponentType | null;
}

/**
 * A robust lazy-loading wrapper that catches chunk-loading failures
 * (when the dev server OOMs during compilation) and shows a retry button.
 *
 * Unlike next/dynamic, this properly catches import() promise rejections.
 */
export class LazyView extends Component<LazyViewProps, LazyViewState> {
  constructor(props: LazyViewProps) {
    super(props);
    this.state = { hasError: false, error: null, Comp: null };
  }

  componentDidMount() {
    this.loadComponent();
  }

  componentDidUpdate(prevProps: LazyViewProps) {
    if (prevProps.importFn !== this.props.importFn) {
      this.setState({ hasError: false, error: null, Comp: null });
      this.loadComponent();
    }
  }

  loadComponent = async () => {
    try {
      const mod = await this.props.importFn();
      const Comp = this.props.exportName
        ? (mod as { [key: string]: React.ComponentType })[this.props.exportName]
        : (mod as { default: React.ComponentType }).default;
      if (Comp) {
        this.setState({ Comp, hasError: false });
      } else {
        this.setState({ hasError: true, error: new Error("Component not found in module") });
      }
    } catch (err) {
      this.setState({
        hasError: true,
        error: err instanceof Error ? err : new Error(String(err)),
      });
    }
  };

  handleRetry = () => {
    this.setState({ hasError: false, error: null, Comp: null });
    this.loadComponent();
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
          <button
            onClick={this.handleRetry}
            className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90"
          >
            Try again
          </button>
          <details className="mt-2 max-w-lg text-xs text-muted-foreground">
            <summary className="cursor-pointer">Error details</summary>
            <pre className="mt-2 whitespace-pre-wrap break-all rounded-lg bg-card/50 p-3">
              {this.state.error?.message || "Unknown error"}
            </pre>
          </details>
        </div>
      );
    }

    if (!this.state.Comp) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      );
    }

    const { Comp } = this.state;
    return <Comp />;
  }
}
