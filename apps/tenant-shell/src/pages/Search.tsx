import { Card, CardBody, CardTitle, Content, PageSection, Title } from '@patternfly/react-core';
import { keepPreviousData, useQueries } from '@tanstack/react-query';
import { useRemotes } from '@tatv/shell-runtime';
import type { SearchResult, TenantRemoteModule } from '@tatv/shell-sdk';
import { Link, useSearchParams } from 'react-router-dom';
import { useSession } from '../session';

/** Global search: every remote with a search provider contributes results; providers of one group share a card. */
export function Search() {
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').toLowerCase();
  const session = useSession();
  const { loaded } = useRemotes<TenantRemoteModule>();
  const providers = loaded.flatMap(({ module }) => (module.search ? [{ id: module.id, provider: module.search }] : []));
  const results = useQueries({
    queries: providers.map(({ id, provider }) => ({
      queryKey: ['search', id, q, session.project?.id],
      queryFn: () => provider.search(q, session),
      // Results hold React elements, which must not be merged structurally.
      structuralSharing: false,
      placeholderData: keepPreviousData,
    })),
  });

  const groups = new Map<string, { title: string; emptyText: string; order: number; items: SearchResult[] }>();
  providers.forEach(({ provider }, i) => {
    const group = groups.get(provider.group) ?? { title: provider.title, emptyText: provider.emptyText, order: provider.order, items: [] };
    group.items.push(...(results[i]?.data ?? []));
    groups.set(provider.group, group);
  });
  for (const group of groups.values()) {
    // Stable sort: ranked results in rank order, unranked ones after them in provider order.
    group.items.sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
  }
  const cards = [...groups.entries()].sort(([, a], [, b]) => a.order - b.order);

  return (
    <>
      <PageSection>
        <Title headingLevel="h1" size="2xl">
          Results for “{params.get('q')}”
        </Title>
        <Content component="p" className="muted">
          Resources in project {session.project?.name} (all regions) and catalog services.
        </Content>
      </PageSection>
      <PageSection className="tight-top">
        <div className="stat-grid stat-grid--2">
          {cards.map(([key, card]) => (
            <Card key={key}>
              <CardTitle>
                {card.title} ({card.items.length})
              </CardTitle>
              <CardBody>
                <ul className="plain-list">
                  {card.items.map((r) => (
                    <li key={r.id}>
                      <div>
                        {r.to ? <Link to={r.to}>{r.title}</Link> : r.title}
                        {r.description && <div className="muted small">{r.description}</div>}
                      </div>
                      {r.aside}
                    </li>
                  ))}
                  {card.items.length === 0 && <li className="muted">{card.emptyText}</li>}
                </ul>
              </CardBody>
            </Card>
          ))}
        </div>
      </PageSection>
    </>
  );
}
