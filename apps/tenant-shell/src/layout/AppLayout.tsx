import {
  Button,
  Divider,
  Dropdown,
  DropdownItem,
  DropdownList,
  FormSelect,
  FormSelectOption,
  Masthead,
  MastheadBrand,
  MastheadContent,
  MastheadLogo,
  MastheadMain,
  MastheadToggle,
  MenuToggle,
  Nav,
  NavExpandable,
  NavItem,
  NavList,
  Page,
  PageSidebar,
  PageSidebarBody,
  PageToggleButton,
  SearchInput,
  ToggleGroup,
  ToggleGroupItem,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from '@patternfly/react-core';
import { BarsIcon, BellIcon, CubesIcon, GlobeIcon } from '@patternfly/react-icons';
import { queryKeys, roleName, type RegionId } from '@tatv/api-clients';
import { REGIONS } from '@tatv/catalog';
import { BRAND, InitialsAvatar } from '@tatv/design-system';
import { LANGUAGES } from '@tatv/i18n';
import { RemoteBoundary, buildNav, useRemotes, type NavEntry } from '@tatv/shell-runtime';
import { useLive, type TenantRemoteModule } from '@tatv/shell-sdk';
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../session';

export function AppLayout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation('common');
  const navigate = useNavigate();
  const { api, user, organisations, organisation, projects, project, region, setRegion, isAdmin, selectOrganisation, selectProject, signOut, can } = useSession();
  const { loaded } = useRemotes<TenantRemoteModule>();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userMenu, setUserMenu] = useState(false);
  const [query, setQuery] = useState('');
  const ops = useLive(queryKeys.tenant.operations(project?.id), () => (project ? api.listOperations(project.id) : Promise.resolve([])));
  const pending = ops?.filter((o) => o.status === 'awaiting_approval' && (isAdmin ? o.requestedBy !== user?.id : o.requestedBy === user?.id)).length ?? 0;
  const roles = organisation ? user?.roles[organisation.id] ?? [] : [];
  const nav = useMemo(
    () => buildNav(loaded.map((r) => r.module), (p) => can(p as Parameters<typeof can>[0])),
    [loaded, can],
  );

  const masthead = (
    <Masthead>
      <MastheadMain>
        <MastheadToggle>
          <PageToggleButton variant="plain" aria-label="Show or hide navigation" isSidebarOpen={sidebarOpen} onSidebarToggle={() => setSidebarOpen((o) => !o)}>
            <BarsIcon />
          </PageToggleButton>
        </MastheadToggle>
        <MastheadBrand>
          <MastheadLogo component="a" href="#/" aria-label={`${BRAND.productName} home`}>
            <span className="brand-mark">{BRAND.productName}</span>
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>
      <MastheadContent>
        <Toolbar isFullHeight isStatic>
          <ToolbarContent>
            <ToolbarGroup>
              <ToolbarItem>
                <div className="region-select">
                  <GlobeIcon aria-hidden="true" />
                  <FormSelect aria-label={t('region')} value={region} onChange={(_e, v) => setRegion(v as RegionId)}>
                    {REGIONS.map((r) => (
                      <FormSelectOption key={r.id} value={r.id} label={r.name} />
                    ))}
                  </FormSelect>
                </div>
              </ToolbarItem>
            </ToolbarGroup>
            <ToolbarGroup align={{ default: 'alignEnd' }} gap={{ default: 'gapMd' }}>
              <ToolbarItem>
                <SearchInput
                  className="masthead-search"
                  placeholder={t('search')}
                  aria-label={t('search')}
                  value={query}
                  onChange={(_e, v) => setQuery(v)}
                  onClear={() => setQuery('')}
                  onSearch={(_e, v) => v.trim() && navigate(`/search?q=${encodeURIComponent(v.trim())}`)}
                />
              </ToolbarItem>
              <ToolbarItem>
                <Button
                  variant="plain"
                  className="bell"
                  onClick={() => navigate('/activity')}
                  aria-label={pending ? `${pending} requests awaiting approval` : 'No requests awaiting approval'}
                  icon={<BellIcon />}
                >
                  {pending > 0 && <span className="bell-count">{pending}</span>}
                </Button>
              </ToolbarItem>
              <ToolbarItem>
                <Dropdown
                  isOpen={userMenu}
                  onOpenChange={setUserMenu}
                  popperProps={{ position: 'right' }}
                  toggle={(ref) => (
                    <MenuToggle ref={ref} variant="plain" onClick={() => setUserMenu((o) => !o)} isExpanded={userMenu} aria-label={`Account menu for ${user?.name}`}>
                      <InitialsAvatar name={user?.name} size="sm" />
                    </MenuToggle>
                  )}
                >
                  <DropdownList>
                    <DropdownItem key="me" isDisabled description={user?.email}>
                      {user?.name}
                    </DropdownItem>
                    <Divider component="li" key="d1" />
                    <DropdownItem key="lang" onClick={(e) => e?.preventDefault()}>
                      <ToggleGroup aria-label={t('language')} isCompact>
                        {LANGUAGES.map((l) => (
                          <ToggleGroupItem key={l.id} text={l.label} isSelected={i18n.language === l.id} onChange={() => void i18n.changeLanguage(l.id)} />
                        ))}
                      </ToggleGroup>
                    </DropdownItem>
                    <Divider component="li" key="d2" />
                    <DropdownItem key="out" onClick={signOut}>
                      {t('signOut')}
                    </DropdownItem>
                  </DropdownList>
                </Dropdown>
              </ToolbarItem>
            </ToolbarGroup>
          </ToolbarContent>
        </Toolbar>
      </MastheadContent>
    </Masthead>
  );

  const link = ({ remoteId, item }: NavEntry, withIcon: boolean) => (
    <NavItem key={item.path} isActive={item.path === '/' ? pathname === '/' : pathname.startsWith(item.path)}>
      <NavLink to={item.path} end={item.path === '/'}>
        {withIcon && item.icon && <span className="nav-icon">{item.icon}</span>}
        {t(item.label, { ns: remoteId })}
        {item.Badge && (
          <RemoteBoundary remoteId={remoteId} variant="silent">
            <item.Badge />
          </RemoteBoundary>
        )}
      </NavLink>
    </NavItem>
  );

  const sidebar = (
    <PageSidebar isSidebarOpen={sidebarOpen}>
      <PageSidebarBody className="profile-block">
        <div className="profile-head">
          <InitialsAvatar name={user?.name} />
          <div>
            <div className="profile-name">{user?.name}</div>
            <div className="profile-role">{roles.map(roleName).join(', ')}</div>
          </div>
        </div>
        <label className="profile-label" htmlFor="tenant-select">
          {t('organisation')}
        </label>
        {organisations.length > 1 ? (
          <FormSelect id="tenant-select" value={organisation?.id ?? ''} onChange={(_e, v) => selectOrganisation(v)}>
            {organisations.map((o) => (
              <FormSelectOption key={o.id} value={o.id} label={o.name} />
            ))}
          </FormSelect>
        ) : (
          <div id="tenant-select" className="profile-tenant">
            {organisation?.name}
          </div>
        )}
        <label className="profile-label" htmlFor="project-select">
          {t('project')}
        </label>
        <FormSelect id="project-select" value={project?.id ?? ''} onChange={(_e, v) => selectProject(v)}>
          {projects.map((p) => (
            <FormSelectOption key={p.id} value={p.id} label={p.name} />
          ))}
        </FormSelect>
        <div className="profile-billing">
          <span className="dot dot--green" aria-hidden="true" /> Billing: Active
        </div>
      </PageSidebarBody>
      <PageSidebarBody isFilled>
        <Nav aria-label="Main">
          <NavList>
            {nav.map((section) =>
              section.kind === 'item' ? (
                link(section.entry, true)
              ) : (
                <NavExpandable
                  key={section.group.id}
                  title={
                    <>
                      <span className="nav-icon">{section.group.icon}</span>
                      {t(section.group.label, { ns: section.remoteId })}
                    </>
                  }
                  groupId={section.group.id}
                  isActive={section.entries.some((e) => pathname.startsWith(e.item.path))}
                  isExpanded
                >
                  {section.entries.map((e) => link(e, false))}
                </NavExpandable>
              ),
            )}
          </NavList>
        </Nav>
      </PageSidebarBody>
      <PageSidebarBody>
        <div className="sidebar-foot">
          <CubesIcon aria-hidden="true" /> {BRAND.tagline}
        </div>
      </PageSidebarBody>
    </PageSidebar>
  );

  return (
    <Page masthead={masthead} sidebar={sidebar} isManagedSidebar={false}>
      {children}
    </Page>
  );
}
