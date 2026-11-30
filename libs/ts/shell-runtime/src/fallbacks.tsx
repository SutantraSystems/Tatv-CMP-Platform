import { Bullseye, Button, EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter, PageSection, Spinner } from '@patternfly/react-core';
import { useNavigate } from 'react-router-dom';

/** Shown in the main area while the remotes' modules are still loading. */
export function RemotesLoading() {
  return (
    <Bullseye className="remote-loading">
      <Spinner aria-label="Loading" />
    </Bullseye>
  );
}

/** Shown for an address no loaded remote serves, when some remotes failed to load (it may belong to one of them). */
export function PageUnavailable() {
  const navigate = useNavigate();
  return (
    <PageSection>
      <EmptyState titleText="This page is not available right now" headingLevel="h1">
        <EmptyStateBody>The part of the portal that shows it could not be loaded. The rest of the portal works as normal; reload the page to try again.</EmptyStateBody>
        <EmptyStateFooter>
          <EmptyStateActions>
            <Button variant="primary" onClick={() => navigate('/')}>
              Go to the home page
            </Button>
          </EmptyStateActions>
        </EmptyStateFooter>
      </EmptyState>
    </PageSection>
  );
}
