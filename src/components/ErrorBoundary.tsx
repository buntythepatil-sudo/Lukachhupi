import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function sanitizeDisplayError(error: Error): string {
  const raw = typeof error?.message === 'string' ? error.message.trim() : '';
  if (!raw) return 'An unexpected error occurred while rendering the game.';
  return raw.slice(0, 220);
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: sanitizeDisplayError(error),
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary] Uncaught UI error:', {
      name: error.name,
      message: error.message,
      componentStack: info.componentStack,
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex h-full w-full items-center justify-center bg-[#1b140f] p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-amber-200/25 bg-[#241912] p-5 text-center shadow-2xl">
            <h2 className="font-display text-lg font-bold text-amber-50">
              Something went wrong
            </h2>
            <p className="mt-2 text-xs text-amber-100/80 leading-relaxed break-words">
              {this.state.message}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="w-full min-h-[42px] rounded-xl border border-amber-200/30 bg-amber-950/60 hover:bg-amber-900/60 px-4 py-2 text-xs font-bold text-amber-100 cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full min-h-[42px] rounded-xl bg-[#d96b27] hover:bg-[#e57731] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Reload Game
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
