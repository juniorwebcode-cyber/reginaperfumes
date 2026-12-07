import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Erro inesperado ao carregar a aplicação.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0A09] text-[#F5F0E8] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#D4AF37]/30 bg-[#141210] p-8 text-center">
            <h1 className="font-serif text-2xl text-[#D4AF37] mb-3">
              Regina Perfumes
            </h1>
            <p className="text-sm text-[#C8BFB0] mb-6 leading-relaxed">
              Ocorreu uma instabilidade temporária ao processar os dados.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#D4AF37] text-[#0B0A09] text-xs font-semibold tracking-wider uppercase hover:bg-[#E5C158] transition-colors"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
