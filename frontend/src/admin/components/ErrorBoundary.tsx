import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props { children: ReactNode; fallbackTitle: string; fallbackText: string; retryLabel: string; resetKey?: string }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  componentDidCatch(error: Error) {
    console.error('[admin]', error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
        <AlertTriangle className="mb-3 h-7 w-7 text-[#9b3d33]" />
        <p className="text-[15px] font-semibold text-charcoal dark:text-ivory">{this.props.fallbackTitle}</p>
        <p className="mt-1 max-w-md text-[13px] text-taupe dark:text-ivory/55">{this.props.fallbackText}</p>
        <pre className="mt-4 max-w-xl overflow-auto rounded bg-ivory p-3 text-start text-[11px] text-taupe dark:bg-night-2">{this.state.error.message}</pre>
        <button type="button" className="mt-5 rounded-md bg-taupe px-4 py-2 text-[13px] text-ivory" onClick={() => this.setState({ error: null })}>{this.props.retryLabel}</button>
      </div>
    );
  }
}
