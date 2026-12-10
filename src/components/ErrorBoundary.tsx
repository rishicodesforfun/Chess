import { routes } from '../config/routes'
import { copy } from '../content/copy'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: copy.ErrorBoundary.text }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || copy.ErrorBoundary.anUnexpectedErrorOccurred,
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error:', error, info)
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <main className="app-main">
        <div className="card" role="alert">
          <h1>{copy.ErrorBoundary.somethingWentWrong}</h1>
          <p>{this.state.message}</p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              {copy.ErrorBoundary.reloadApp}</button>
            <a className="btn btn-secondary" href={routes.home.path}>
              {copy.ErrorBoundary.goToHome}</a>
          </div>
        </div>
      </main>
    )
  }
}
