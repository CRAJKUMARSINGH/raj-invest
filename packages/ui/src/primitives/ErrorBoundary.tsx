import { Component, type ReactNode } from 'react';

interface Props {
  readonly region: string;
  readonly fallback?: ReactNode;
  readonly children: ReactNode;
}

interface State {
  readonly failed: boolean;
}

/** One region's render failure must not take the window down. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(err: unknown) {
    console.error(`[region ${this.props.region}]`, err);
  }

  render() {
    if (this.state.failed) {
      return this.props.fallback ?? (
        <p className="p-4 text-sm text-[--danger]">
          This region failed to render. The rest of the window is unaffected.
        </p>
      );
    }
    return this.props.children;
  }
}
