import {
  Button,
  Card,
  CardBody,
  Content,
  Dropdown,
  DropdownItem,
  DropdownList,
  EmptyState,
  EmptyStateBody,
  FormSelect,
  FormSelectOption,
  Label,
  LabelGroup,
  MenuToggle,
  PageSection,
  SearchInput,
  Switch,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from '@patternfly/react-core';
import { ArchiveIcon, CubesIcon, PlayIcon, PlusCircleIcon, PowerOffIcon, TrashIcon, UndoIcon } from '@patternfly/react-icons';
import { ActionsColumn, Table, Tbody, Td, Th, Thead, Tr, type IAction } from '@patternfly/react-table';
import { ACTION_LABELS, queryKeys, type LifecycleAction, type Resource, type ResourceKind } from '@tatv/api-clients';
import { CATALOG, REGIONS, itemOf, regionName } from '@tatv/catalog';
import { StatusDot, fmtDate } from '@tatv/design-system';
import { useLive, useTenantShell } from '@tatv/shell-sdk';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LifecycleConfirm, canDo, useLifecycle } from './lifecycle';
import { resourcePath } from './paths';
import { PendingLabel } from './PendingLabel';

export interface Column {
  title: string;
  render: (r: Resource) => ReactNode;
}

interface Props {
  kind: ResourceKind;
  title: string;
  intro: string;
  columns: Column[];
  emptyText: string;
  createItemId: string;
  createLabel: string;
  shutdownNote: string;
  summary?: (rows: Resource[]) => ReactNode;
  searchHint?: string;
  createOptions?: { itemId: string; label: string }[];
}

function CreateButton({ createItemId, createLabel, createOptions }: Pick<Props, 'createItemId' | 'createLabel' | 'createOptions'>) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  if (!createOptions)
    return (
      <Button variant="primary" icon={<PlusCircleIcon />} onClick={() => navigate(`/catalog/${createItemId}/create`)}>
        {createLabel}
      </Button>
    );
  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      popperProps={{ position: 'right' }}
      toggle={(ref) => (
        <MenuToggle ref={ref} variant="primary" icon={<PlusCircleIcon />} onClick={() => setOpen((o) => !o)} isExpanded={open}>
          {createLabel}
        </MenuToggle>
      )}
    >
      <DropdownList>
        {createOptions.map((o) => (
          <DropdownItem key={o.itemId} onClick={() => navigate(`/catalog/${o.itemId}/create`)}>
            {o.label}
          </DropdownItem>
        ))}
      </DropdownList>
    </Dropdown>
  );
}

/** Shared list page: summary, filters, live status, bulk lifecycle toolbar, per-row actions, confirmations. */
export function ResourceList({ kind, title, intro, columns, emptyText, createItemId, createLabel, shutdownNote, summary, searchHint, createOptions }: Props) {
  const navigate = useNavigate();
  const { api, project, region, setRegion } = useTenantShell();
  const { run, messages } = useLifecycle();
  const [selected, setSelected] = useState<string[]>([]);
  const [showDecommissioned, setShowDecommissioned] = useState(true);
  const [confirm, setConfirm] = useState<{ action: LifecycleAction; targets: Resource[] }>();
  const [q, setQ] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const items = useLive(queryKeys.tenant.resources(project?.id), () => (project ? api.listResources(project.id) : Promise.resolve([])));

  const types = CATALOG.filter((c) => c.kind === kind);
  const ofKind = items?.filter((r) => itemOf(r.catalogItemId)?.kind === kind) ?? [];
  const all = ofKind.filter((r) => r.region === region);
  const elsewhere = REGIONS.filter((x) => x.id !== region).map((x) => ({ region: x, n: ofKind.filter((r) => r.region === x.id).length })).filter((x) => x.n);
  const matches = (r: Resource) => {
    const hay = `${r.name} ${r.id} ${r.addresses?.private ?? ''} ${r.addresses?.public ?? ''} ${r.endpoint ?? ''}`.toLowerCase();
    if (q && !hay.includes(q.toLowerCase())) return false;
    if (statusFilter !== 'all' && (statusFilter === 'pending' ? !(r.status === 'awaiting_approval' || r.pending) : r.status !== statusFilter)) return false;
    if (typeFilter !== 'all' && r.catalogItemId !== typeFilter) return false;
    return tags.every((t) => {
      const [k, v] = t.split(':');
      return r.tags[k!] !== undefined && (v === undefined || r.tags[k!] === v);
    });
  };
  const rows = all.filter((r) => (showDecommissioned || r.status !== 'decommissioned') && r.status !== 'rejected' && matches(r));
  const chosen = rows.filter((r) => selected.includes(r.id));
  const running = all.filter((r) => r.status === 'active').length;
  const stopped = all.filter((r) => r.status === 'stopped').length;
  const powered = types.some((t) => t.powerControl !== false);

  useEffect(() => {
    setSelected((s) => s.filter((id) => rows.some((r) => r.id === id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, showDecommissioned, q, statusFilter, typeFilter, tags.join(), region]);

  const eligible = (action: LifecycleAction, rs: Resource[]) => rs.filter((r) => canDo(r, action));
  const ask = (action: LifecycleAction, rs: Resource[]) => {
    const targets = eligible(action, rs);
    if (!targets.length) return;
    if (action === 'start' || action === 'restore') void run(targets, action).then(() => setSelected([]));
    else setConfirm({ action, targets });
  };

  const rowActions = (r: Resource): IAction[] => {
    const item = itemOf(r.catalogItemId);
    const life: LifecycleAction[] = item?.powerControl === false ? ['decommission', 'restore', 'purge'] : ['start', 'stop', 'decommission', 'restore', 'purge'];
    return [
      { title: 'View details', onClick: () => navigate(resourcePath(r)) },
      ...(item?.day2.length ? [{ isSeparator: true }] : []),
      ...(item?.day2 ?? []).map((a) => ({ title: ACTION_LABELS[a], isDisabled: !['active', 'stopped'].includes(r.status), onClick: () => void run([r], a) })),
      { isSeparator: true },
      ...life.map((a) => ({ title: ACTION_LABELS[a], isDanger: a === 'purge' || a === 'decommission', isDisabled: !canDo(r, a), onClick: () => ask(a, [r]) })),
    ];
  };

  const bulk = (action: LifecycleAction, icon: ReactNode, variant: 'secondary' | 'danger' | 'tertiary' = 'secondary') => {
    const n = eligible(action, chosen).length;
    return (
      <ToolbarItem>
        <Button variant={variant} icon={icon} isDisabled={n === 0} onClick={() => ask(action, chosen)}>
          {ACTION_LABELS[action]}
          {chosen.length > 1 && n > 0 ? ` (${n})` : ''}
        </Button>
      </ToolbarItem>
    );
  };

  const addTag = (raw: string) => {
    const t = raw.trim();
    if (/^[\w.-]+(:[\w.-]+)?$/.test(t) && t.includes(':') && !tags.includes(t)) {
      setTags([...tags, t]);
      setQ('');
      return true;
    }
    return false;
  };

  return (
    <>
      <PageSection>
        <div className="page-head">
          <div>
            <div className="title-row">
              <Title headingLevel="h1" size="2xl">
                {title}
              </Title>
              {powered && all.length > 0 && (
                <>
                  <Label color="green" isCompact>
                    {running} running
                  </Label>
                  <Label color="grey" isCompact>
                    {stopped} shut down
                  </Label>
                </>
              )}
            </div>
            <Content component="p" className="muted">
              {intro}
            </Content>
          </div>
          <CreateButton createItemId={createItemId} createLabel={createLabel} createOptions={createOptions} />
        </div>
      </PageSection>

      {summary && all.length > 0 && <PageSection className="tight-top">{summary(all.filter((r) => !['rejected', 'decommissioned'].includes(r.status)))}</PageSection>}

      <PageSection className="tight-top">
        {messages}
        {elsewhere.length > 0 && (
          <Content component="p" className="muted small stack-gap">
            Showing {regionName(region)}.{' '}
            {elsewhere.map((x) => (
              <Button key={x.region.id} variant="link" isInline onClick={() => setRegion(x.region.id)}>
                {x.n} more in {x.region.name}
              </Button>
            ))}
          </Content>
        )}

        {all.length === 0 && items ? (
          <Card>
            <EmptyState titleText={emptyText} headingLevel="h2" icon={CubesIcon}>
              <EmptyStateBody>Nothing here in the {regionName(region)} region yet.</EmptyStateBody>
              <CreateButton createItemId={createItemId} createLabel={createLabel} createOptions={createOptions} />
            </EmptyState>
          </Card>
        ) : (
          <>
            <Card className="filter-card">
              <CardBody>
                <div className="filter-row">
                  <SearchInput
                    className="filter-search"
                    placeholder={searchHint ?? 'Filter by name, ID or IP; type key:value for a tag'}
                    aria-label="Filter"
                    value={q}
                    onChange={(_e, v) => setQ(v)}
                    onClear={() => setQ('')}
                    onSearch={(_e, v) => void addTag(v)}
                  />
                  <FormSelect aria-label="Status" value={statusFilter} onChange={(_e, v) => setStatusFilter(v)} className="filter-select">
                    <FormSelectOption value="all" label="All statuses" />
                    <FormSelectOption value="active" label="Running" />
                    {powered && <FormSelectOption value="stopped" label="Shut down" />}
                    <FormSelectOption value="pending" label="Awaiting approval" />
                    <FormSelectOption value="decommissioned" label="Decommissioned" />
                  </FormSelect>
                  {types.length > 1 && (
                    <FormSelect aria-label="Type" value={typeFilter} onChange={(_e, v) => setTypeFilter(v)} className="filter-select">
                      <FormSelectOption value="all" label="All types" />
                      {types.map((t) => (
                        <FormSelectOption key={t.id} value={t.id} label={t.name} />
                      ))}
                    </FormSelect>
                  )}
                  <Switch id={`show-decom-${kind}`} label="Show decommissioned" isChecked={showDecommissioned} onChange={(_e, c) => setShowDecommissioned(c)} />
                </div>
                {(tags.length > 0 || q || statusFilter !== 'all' || typeFilter !== 'all') && (
                  <div className="filter-chips">
                    <span className="muted small">Active filters:</span>
                    <LabelGroup numLabels={8}>
                      {tags.map((t) => (
                        <Label key={t} variant="outline" isCompact onClose={() => setTags(tags.filter((x) => x !== t))}>
                          <code>{t}</code>
                        </Label>
                      ))}
                    </LabelGroup>
                    <Button
                      variant="link"
                      isInline
                      onClick={() => {
                        setTags([]);
                        setQ('');
                        setStatusFilter('all');
                        setTypeFilter('all');
                      }}
                    >
                      Clear all
                    </Button>
                  </div>
                )}
              </CardBody>
            </Card>

            <Card className="table-card">
              {chosen.length > 0 && (
                <Toolbar className="bulk-bar">
                  <ToolbarContent>
                    <ToolbarItem>
                      <strong>{chosen.length} selected</strong>
                    </ToolbarItem>
                    <ToolbarGroup>
                      {powered && bulk('start', <PlayIcon />)}
                      {powered && bulk('stop', <PowerOffIcon />)}
                      {bulk('decommission', <ArchiveIcon />, 'tertiary')}
                      {bulk('restore', <UndoIcon />)}
                      {bulk('purge', <TrashIcon />, 'danger')}
                    </ToolbarGroup>
                  </ToolbarContent>
                </Toolbar>
              )}
              <Table aria-label={title}>
                <Thead>
                  <Tr>
                    <Th
                      select={{
                        onSelect: (_e, isSelecting) => setSelected(isSelecting ? rows.map((r) => r.id) : []),
                        isSelected: rows.length > 0 && selected.length === rows.length,
                      }}
                      aria-label="Select all"
                    />
                    <Th>Name and status</Th>
                    <Th>ID</Th>
                    {columns.map((c) => (
                      <Th key={c.title}>{c.title}</Th>
                    ))}
                    <Th screenReaderText="Actions" />
                  </Tr>
                </Thead>
                <Tbody>
                  {rows.map((r, i) => (
                    <Tr key={r.id} isRowSelected={selected.includes(r.id)}>
                      <Td
                        select={{
                          rowIndex: i,
                          onSelect: (_e, isSelecting) => setSelected((s) => (isSelecting ? [...s, r.id] : s.filter((x) => x !== r.id))),
                          isSelected: selected.includes(r.id),
                        }}
                      />
                      <Td dataLabel="Name and status">
                        <Link to={resourcePath(r)} className="row-name">
                          {r.name}
                        </Link>
                        <div className="row-status">
                          <StatusDot status={r.status} /> <PendingLabel r={r} />
                        </div>
                        {r.retentionUntil && <div className="muted small">Restorable until {fmtDate(r.retentionUntil)}</div>}
                      </Td>
                      <Td dataLabel="ID">
                        <code className="id-chip">{r.id}</code>
                      </Td>
                      {columns.map((c) => (
                        <Td key={c.title} dataLabel={c.title}>
                          {r.status === 'decommissioned' && /endpoint|address/i.test(c.title) ? '—' : c.render(r)}
                        </Td>
                      ))}
                      <Td isActionCell>
                        <ActionsColumn items={rowActions(r)} />
                      </Td>
                    </Tr>
                  ))}
                  {rows.length === 0 && (
                    <Tr>
                      <Td colSpan={columns.length + 4}>
                        <span className="muted">No {title.toLowerCase()} match these filters.</span>
                      </Td>
                    </Tr>
                  )}
                </Tbody>
              </Table>
              <div className="table-foot muted small">
                Showing {rows.length} of {all.length} in {regionName(region)}
              </div>
            </Card>
          </>
        )}
      </PageSection>

      <LifecycleConfirm
        confirm={confirm}
        shutdownNote={shutdownNote}
        onClose={() => setConfirm(undefined)}
        onConfirm={(c) => {
          void run(c.targets, c.action).then(() => setSelected([]));
          setConfirm(undefined);
        }}
      />
    </>
  );
}
