import { Button, EmptyState, EmptyStateBody, PageSection } from '@patternfly/react-core';
import { queryKeys } from '@tatv/api-clients';
import { useRemotes } from '@tatv/shell-runtime';
import { useLive, type TenantRemoteModule } from '@tatv/shell-sdk';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useSession } from '../session';

/**
 * /r/:id — a link to any resource, for remotes that do not know which remote shows it (for example
 * Activity and Monitoring). The remote that owns the resource's kind says where its page is.
 */
export function ResourcePermalink() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { api, project } = useSession();
  const { loaded, status } = useRemotes<TenantRemoteModule>();
  const resources = useLive(queryKeys.tenant.resources(project?.id), () => (project ? api.listResources(project.id) : Promise.resolve([])));
  if (!resources || status === 'loading') return null;

  const r = resources.find((x) => x.id === id);
  const path = r ? loaded.map(({ module }) => module.resourcePath?.(r)).find(Boolean) : undefined;
  if (path) return <Navigate to={path} replace />;
  return (
    <PageSection>
      <EmptyState titleText={r ? 'This resource cannot be shown right now' : 'Resource not found'} headingLevel="h1">
        <EmptyStateBody>
          {r ? 'The part of the portal that shows this kind of resource could not be loaded. Reload the page to try again.' : 'It may have been permanently deleted, or it belongs to another project.'}
        </EmptyStateBody>
        <Button variant="primary" onClick={() => navigate('/')}>
          Go to the dashboard
        </Button>
      </EmptyState>
    </PageSection>
  );
}
