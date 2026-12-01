# Micro-frontends: how the portal and console are built

This note explains how the frontend implements sections 5 and 6 of *Tatv Cloud — Platform Architecture* v1.0, and where and why it differs. The decision itself is recorded in [ADR 0001](../adr/0001-micro-frontends.md).

## Shape

| Kind | Projects | Built and deployed |
|---|---|---|
| Shells | `apps/tenant-shell`, `apps/operator-shell` | Each on its own; served as the app's `index.html` |
| Remotes | `remotes/mfe-*` (9), `remotes/ops-*` (7) | Each on its own, to `/mfe/<name>/<version>/` |
| Libraries | `libs/ts/*` (13) | Never deployed; compiled into the apps that use them |

Remotes follow the architecture's tables (§5.2) and team split (§7.3):

| Tenant remote | Pages | Team | Operator remote | Pages | Team |
|---|---|---|---|---|---|
| mfe-dashboard | `/` | Ordering core | ops-overview | `/` | Operator |
| mfe-catalog | `/catalog`, `/catalog/:item/create` | Ordering core | ops-tenants | `/tenants`, `/tenants/:id`, `/onboard` | Operator |
| mfe-activity | `/activity` | Ordering core | ops-capacity | `/capacity` | Operator |
| mfe-compute | `/vms`, `/vms/:id`, `/kubernetes`, `/kubernetes/:id` | Provisioning | ops-revenue | `/revenue` | Money |
| mfe-network | `/network` | Provisioning | ops-operations | `/operations` | Operator |
| mfe-storage | `/storage`, `/storage/:id` | Provisioning | ops-monitoring | `/monitoring` | Operations |
| mfe-databases | `/databases`, `/databases/:id` | Provisioning | ops-governance | `/approvals`, `/audit` | Operator |
| mfe-iam | `/iam` | Identity | | | |
| mfe-monitoring | `/monitoring` | Operations | | | |

`mfe-ai`, `mfe-billing` and `mfe-support` have no screens yet. They are created with `pnpm new:remote` in increments 3–5 (§7.2).

## The contract: `@tatv/shell-sdk`

Remotes depend on the shell only through `@tatv/shell-sdk` (§5.3). Every remote exposes one module, `./module`, whose default export is a `RemoteModule`:

```ts
defineTenantRemote({
  id: 'mfe-compute',                 // equals its entry in the remote manifest
  sdk: tatv.federation.sdk,          // the shell-sdk range it was built for, e.g. "^1.0.0"
  translations,                      // its i18next namespace, registered by the shell under its id
  routes: [{ path: '/vms', element: <VirtualMachines /> }, …],   // lazy pages, below its own prefix
  nav: [{ id: 'vms', label: 'nav.vms', path: '/vms', order: 40, group: compute }, …],
  search: resourceSearch(['vm', 'k8s']),       // results for the global search box
  resourcePath: ownedResourcePath(['vm', 'k8s']), // the page for resources it owns
});
```

The shell provides the **shell context** (`useTenantShell()` or `useOperatorShell()`): the API client, the signed-in user, organisation, project and region (tenant) or operator and role access (operator), `can()`, typed `events`, `navigate`, `notify`, `flags` and `telemetry`. Remotes also use, through run-time singletons the shell provides: the router (the shell owns the URL), the one TanStack `QueryClient` (`useLive`), and the one i18next instance.

shell-sdk is a run-time **singleton**, so its React contexts are the same objects in the shell and every remote. It is versioned on its own (1.0.0). A breaking change needs a new major version, and both CI (`pnpm check:sdk`) and the shell at load time refuse a remote whose declared range does not include the shell's version.

## Loading and failure isolation

1. At start-up, in parallel with sign-in, the shell reads `remotes.json`, registers every remote with the Module Federation runtime, and loads each remote's `./module` with a 15-second timeout.
2. Each module is checked before it is used: its id must match the manifest entry, its shape must match the contract, and its `sdk` range must include the shell's shell-sdk version. Its translations are then registered.
3. Navigation and routes are assembled from the modules that loaded (`@tatv/shell-runtime`), in `order`, filtered by `can()`.

A remote that fails never takes the app down (§5.7):

- **Fails to load:** a banner names it, its navigation items are absent, and its addresses show "This page is not available right now".
- **Throws while rendering:** an error boundary around each route shows a message for that area only, with *Try again*.
- **Page chunk hangs:** `lazyPage` rejects after 20 seconds, so the boundary shows the error instead of an endless spinner.
- **Navigation badge fails** (for example the approvals count): it disappears silently.

## What is shared at run time, and what is not

Singletons, provided once by the shell, with versions pinned by the shell (§5.7): `react`, `react-dom`, `react/jsx-runtime`, `react-router-dom`, `@tanstack/react-query`, `i18next`, `react-i18next`, `@patternfly/react-core`, `@patternfly/react-table`, and `@tatv/shell-sdk`. The list and the federation settings live in one place, `tools/build/vite.ts`; every project's `vite.config.ts` is one line.

Everything else is compiled into each app (§5.2), including the design system, charts and API contracts. That is why those libraries have no side effects on import (`@tatv/i18n` only initialises when the shell calls `initI18n()`).

Remotes also use the shell's Module Federation runtime instead of bundling their own copy (`experiments.externalRuntime`, an experimental option of `@module-federation/vite`). This cut each remote's start-up cost from about 30 kB to about 11 kB gzipped. If a future plugin version misbehaves, removing the two `experiments` lines restores per-remote runtimes; nothing else depends on it.

## Styles

Only the shells load global CSS: `@tatv/design-system/styles.css` (PatternFly base tokens, the Tatv brand, and the component classes the remotes use), plus the operator console's chrome. Remotes ship no global CSS (§5.5). PatternFly's component CSS arrives with the shared PatternFly module.

Order matters. `brand.css` overrides some PatternFly variables at the same specificity as PatternFly's own component rules, and the portal has always looked the way it does because PatternFly's component CSS came after it. The shells therefore load the stylesheet first and the app second (`main.tsx` imports the stylesheet, then `import('./bootstrap')`). That keeps the original cascade, and it is also the asynchronous boundary Module Federation expects before shared modules are used.

## Routes and links between remotes

Remotes own their routes below their own prefix and never import each other (§5.3). They link to each other through the URL:

- **Known pages:** a plain path, such as `/activity` or `/catalog/pg/create`.
- **A resource whose owner is unknown:** the permalink `/r/:id`, for example from Activity or Monitoring. The shell asks each remote's `resourcePath` for the resource and redirects to its page, for example `/databases/db-8d12dfd`.
- **Search:** each remote with a `search` provider contributes results; providers with the same `group` share one card. Resource results carry a `rank` (their position in the API response), so results from compute, storage and databases merge back into the API's order.

## Data and live updates

All server state goes through the shell's one `QueryClient` (`useLive(queryKeys.…, load)`). Remotes reading the same data share the cache and requests are de-duplicated. Every key comes from `queryKeys` in `@tatv/api-clients`, so two remotes cannot use one key for different data. When the API reports a change, the shell invalidates the live queries. In demo mode the signal is the mock's `subscribe`; in production it is the server-sent events from the session gateway (§5.4).

## Languages

i18next is a singleton. Each remote ships its own namespace, named after the remote (for example `mfe-compute`, with keys `nav.vms` and so on), and the shell registers it when the remote loads. Strings used by several apps live in `common` (in `@tatv/i18n`), and the shell's own strings in `shell`. Switching to हिन्दी re-renders every remote; the e2e suite checks this across the federation boundary.

## Build, release and deployment

- **Build.** `vite build` in a project writes content-hashed files to `dist/<project path>/`, plus `remoteEntry.js`, `mf-manifest.json` and the chunk graph (`.vite/manifest.json`). Bundles are location-independent (`base: './'`, `publicPath: 'auto'`), so one build is published unchanged to every environment.
- **Publish.** CI copies each remote to `/mfe/<name>/<version>/` in object storage. Paths are immutable and cached forever; `mf-manifest.json` and `remotes.json` are never cached.
- **Release.** Each environment's `remotes.json` lives in the GitOps repository. Promoting, rolling back or running a canary for a cohort is a manifest change (§5.6). `platform/mfe-hosting/remotes.example.json` shows the format.
- **Serve.** nginx (`platform/mfe-hosting/nginx.conf`) serves the shell, the manifest and the remotes from one origin with a strict CSP (`script-src 'self'; style-src 'self'`; nothing from public CDNs). The built shells use no inline scripts, and the e2e suite runs under exactly this policy.
- **Local.** `pnpm compose` reproduces the layout in `dist/composed/`, and `pnpm serve:composed` serves it with the production headers.

## Quality gates

| Gate | Tool | Where |
|---|---|---|
| Module boundaries | pnpm strict resolution + `tools/scripts/check-boundaries.mjs` (Nx tags) + ESLint (no cross-project file imports) | `pnpm lint` |
| Contract | `remoteContractProblems()` in every remote's `module.test.tsx` | `pnpm test` |
| Components | each remote's pages rendered inside a test shell with demo mode (`@tatv/test-utils`) | `pnpm test` |
| Shells | sign-in, layout and failure isolation | `pnpm test` |
| Control-plane behaviour | demo API tests (quota, approvals, idempotency, audit chain) | `pnpm test` |
| Shell-sdk compatibility | `tools/scripts/check-sdk-compat.mjs` | `pnpm check:sdk` |
| Performance budgets (§5.5) | `tools/scripts/check-budgets.mjs`, limits in `tools/budgets.json` | `pnpm check:budgets` |
| Federation build | a build fails on any Module Federation warning (`tools/build/vite.ts`) | `pnpm build` |
| End to end | Playwright against the composed apps under the production CSP | `pnpm e2e` |

Nx runs lint, typecheck, test and build (`nx.json`). In CI (`.github/workflows/ci.yml`), a pull request lints, typechecks and tests only the projects it affects, while `main` and `release/**` run every task without the cache. Every run builds all shells and remotes and passes the boundary, shell-sdk, budget and end-to-end gates, because those check the whole product. CI runs do not share a cache. If one is added, only protected branches may write to it, so that a pull request cannot change what a release reuses.

## Where this differs from the architecture document, and why

| Document | Here | Why |
|---|---|---|
| React 19 (frozen) | React 18.3 | PatternFly 6.2, the frozen design system, supports React 17 and 18 only. Upgrade both together, separately from this change. |
| Rsbuild, subject to provenance review (D2) | Vite 8 with `@module-federation/vite` | The document's fallback for D2. No provenance review was needed, the prototype already used Vite, and the loader is hidden behind the shell contract, so it can change later. |
| 12 tenant remotes | 9 | `mfe-ai`, `mfe-billing` and `mfe-support` have no screens; they are generated when their increments start. |
| Nx for tasks and boundaries | Nx for tasks; a tag-based checker for boundaries | The checker applies the same rules to the same Nx tags, and pnpm's strict resolution already blocks undeclared imports. |
| `can(permission, object): Promise<boolean>` (OpenFGA through the BFF) | Synchronous `can(permission)` | Permissions in the prototype are role-based and known at sign-in. Object-level OpenFGA checks will need the asynchronous form. |
| `widgets` in the remote contract | Not yet | The dashboard does not show widgets from other remotes; add the field when it does. |
| Subresource Integrity on remote bundles | Not yet | Module scripts loaded by the federation runtime need integrity support in the loader or an import map. CSP and immutable versioned paths are in place. |
| Session gateway (BFF) | Demo sign-in in the shell | D1 is open; the shell's session provider is where the gateway client goes. |
| GitLab CE pipeline (D6) | GitHub Actions workflow running the same scripts | The repository is on GitHub today, and D6 is open. |
| Resource detail at `/r/:id` | `/<section>/:id`, with `/r/:id` as a permalink | Remotes own their routes below their own prefix (§5.3). The side navigation now highlights the section on detail pages; that is the only visible change. |
