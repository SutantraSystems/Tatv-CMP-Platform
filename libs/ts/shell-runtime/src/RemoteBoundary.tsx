import { Bullseye, Button, EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter, PageSection, Spinner } from '@patternfly/react-core';
import { ExclamationCircleIcon } from '@patternfly/react-icons';
import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react';

interface BoundaryProps {
  remoteId: string;
  /** "page": a full-page message; "silent": render nothing (for navigation badges and similar). */
  variant: 'page' | 'silent';
  /** The boundary resets when this changes, for example on navigation. */
  resetKey?: string;
  children: ReactNode;
}

class ErrorBoundary extends Component<BoundaryProps, { error?: Error }> {
  state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Remote ${this.props.remoteId} failed while rendering`, error, info.componentStack);
  }

  componentDidUpdate(prev: BoundaryProps) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: undefined });
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.variant === 'silent') return null;
    return (
      <PageSection>
        <EmptyState titleText="This part of the portal could not be loaded" headingLevel="h1" icon={ExclamationCircleIcon} status="danger">
          <EmptyStateBody>
            The rest of the portal keeps working. Try again, or come back later if the problem continues.
            <div className="muted small para-gap">
              {this.props.remoteId}: {this.state.error.message}
            </div>
          </EmptyStateBody>
          <EmptyStateFooter>
            <EmptyStateActions>
              <Button variant="primary" onClick={() => this.setState({ error: undefined })}>
                Try again
              </Button>
            </EmptyStateActions>
          </EmptyStateFooter>
        </EmptyState>
      </PageSection>
    );
  }
}

/**
 * Isolates a remote (architecture §5.7): while its code loads a spinner shows, and if it fails to load or
 * throws while rendering, only its area shows a message and the rest of the app keeps working.
 */
export function RemoteBoundary({ remoteId, variant = 'page', resetKey, children }: { remoteId: string; variant?: 'page' | 'silent'; resetKey?: string; children: ReactNode }) {
  return (
    <ErrorBoundary remoteId={remoteId} variant={variant} resetKey={resetKey}>
      <Suspense
        fallback={
          variant === 'page' ? (
            <Bullseye className="remote-loading">
              <Spinner aria-label="Loading" />
            </Bullseye>
          ) : null
        }
      >
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}
