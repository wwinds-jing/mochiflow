import { Component, type ErrorInfo, type ReactNode } from 'react';
import { WebGLFallback2D } from './WebGLFallback2D.js';

interface Props {
  children: ReactNode;
  onFallback?: (reason: string) => void;
}

interface State {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    this.props.onFallback?.('webgl_init_error');
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <WebGLFallback2D />;
    }
    return this.props.children;
  }
}
