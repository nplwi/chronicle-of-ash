import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ModalErrorBoundaryProps {
  children: ReactNode;
  onReset: () => void;
}

interface ModalErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ModalErrorBoundary extends Component<
  ModalErrorBoundaryProps,
  ModalErrorBoundaryState
> {
  state: ModalErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ModalErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected UI error inside modal.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ModalErrorBoundary caught error:', error, info);
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F0C]/75 p-4">
          <div className="parchment-surface brass-bezel w-full max-w-md p-5 text-center">
            <h3 className="font-display text-base font-bold text-[#8B2635]">
              Ledger Page Torn
            </h3>
            <p className="mt-2 text-xs italic text-[#5C5346]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="keycap-iron mt-4 px-4 py-1.5 font-display text-xs font-semibold text-[#F4EFE6]"
            >
              Close Modal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
