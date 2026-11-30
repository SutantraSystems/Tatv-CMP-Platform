import {
  Button,
  Label,
  Masthead,
  MastheadBrand,
  MastheadContent,
  MastheadLogo,
  MastheadMain,
  Nav,
  NavItem,
  NavList,
  Page,
  PageSidebar,
  PageSidebarBody,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from '@patternfly/react-core';
import { CheckCircleIcon, LockIcon } from '@patternfly/react-icons';
import { OPERATOR_ROLE_NAMES } from '@tatv/api-clients';
import { InitialsAvatar } from '@tatv/design-system';
import { RemoteBoundary, buildNav, useRemotes, type NavEntry } from '@tatv/shell-runtime';
import type { OperatorRemoteModule } from '@tatv/shell-sdk';
import { useMemo, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useOpsSession } from '../session';

export function OpsLayout({ children }: { children: ReactNode }) {
  const { op, can, signOut } = useOpsSession();
  const { loaded } = useRemotes<OperatorRemoteModule>();
  const { pathname } = useLocation();
  const nav = useMemo(() => buildNav(loaded.map((r) => r.module), can), [loaded, can]);

  const masthead = (
    <Masthead className="ops-masthead">
      <MastheadMain>
        <MastheadBrand>
          <MastheadLogo component="a" href="#/" aria-label="Tatv Cloud Operations home">
            <span className="ops-brand">
              Tatv Cloud <span className="ops-brand__sub">Operations</span>
            </span>
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>
      <MastheadContent>
        <Toolbar isFullHeight isStatic>
          <ToolbarContent>
            <ToolbarGroup>
              <ToolbarItem>
                <Label color="orange" icon={<LockIcon />}>
                  Internal · management network only
                </Label>
              </ToolbarItem>
            </ToolbarGroup>
            <ToolbarGroup align={{ default: 'alignEnd' }} gap={{ default: 'gapMd' }}>
              <ToolbarItem>
                <span className="ops-powered">powered by Sutantra</span>
              </ToolbarItem>
              <ToolbarItem>
                <Button variant="secondary" className="ops-signout" onClick={signOut}>
                  Sign out
                </Button>
              </ToolbarItem>
            </ToolbarGroup>
          </ToolbarContent>
        </Toolbar>
      </MastheadContent>
    </Masthead>
  );

  // The operator console has no grouped navigation; every item is a top-level link.
  const entries: NavEntry[] = nav.flatMap((s) => (s.kind === 'item' ? [s.entry] : s.entries));

  const sidebar = (
    <PageSidebar isSidebarOpen className="ops-sidebar">
      <PageSidebarBody className="profile-block">
        <div className="profile-head">
          <InitialsAvatar name={op?.name} className="ops-avatar" />
          <div>
            <div className="profile-name">{op?.name}</div>
            <div className="profile-role">{op ? OPERATOR_ROLE_NAMES[op.role] : ''}</div>
          </div>
        </div>
        <Label isCompact color={op?.team === 'sutantra' ? 'blue' : 'purple'}>
          {op?.team === 'sutantra' ? 'Sutantra managed services' : 'Partner business team'}
        </Label>
      </PageSidebarBody>
      <PageSidebarBody isFilled>
        <Nav aria-label="Operator">
          <NavList>
            {entries.map(({ remoteId, item }) => (
              <NavItem key={item.id} isActive={item.path === '/' ? pathname === '/' : pathname.startsWith(item.path)}>
                <NavLink to={item.path} end={item.path === '/'}>
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                  {item.Badge && (
                    <RemoteBoundary remoteId={remoteId} variant="silent">
                      <item.Badge />
                    </RemoteBoundary>
                  )}
                </NavLink>
              </NavItem>
            ))}
          </NavList>
        </Nav>
      </PageSidebarBody>
      <PageSidebarBody>
        <div className="sidebar-foot">
          <CheckCircleIcon aria-hidden="true" /> Metadata and usage only — no access to tenant data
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
