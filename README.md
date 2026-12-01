# Tatv Cloud — tenant portal and operator console

Frontend of the Sutantra Cloud Management Platform (CMP), built as **micro-frontends** following *Tatv Cloud — Platform Architecture* v1.0 (sections 5 and 6):

- Two **shells** — the tenant portal (Tatv Cloud) and the internal operator console — each a thin host that loads its **remotes** at run time with **Module Federation 2.0**.
- **16 remotes**, one per domain area, each with its own package, version, build and deployment: 9 for the tenant portal, 7 for the operator console.
- **Shared libraries** compiled into the apps that use them: design system (PatternFly 6 themed with the Tatv tokens), API contracts, catalog model, charts, observability, schema-driven forms, i18n (English and Hindi), and the **shell-sdk** contract between shells and remotes.
- One monorepo: **pnpm** manages packages, **Nx** runs the tasks, **Module Federation** joins the apps in the browser. React 18, TypeScript (strict), Vite 8, React Router 7, TanStack Query.
- Runs against an **in-browser demo mode** of the CMP APIs, so no backend is needed yet. The shell owns the API instance and hands it to every remote through the shell context; replacing demo mode with the generated API client changes no remote.

How it fits together, and why: [docs/architecture/micro-frontends.md](docs/architecture/micro-frontends.md). The decision record: [docs/adr/0001-micro-frontends.md](docs/adr/0001-micro-frontends.md).

## Getting started

You need **Node.js 22.18 or later** and **pnpm 12.23.0**. Nothing else is installed globally: Nx comes with the project.

```bash
npm install -g pnpm@12.23.0    # once per machine
pnpm install                   # in the repository root
pnpm dev:tenant                # tenant portal: http://localhost:4100
```

| Start | Address | Includes |
|---|---|---|
| `pnpm dev:tenant` | http://localhost:4100 | Tenant shell and its 9 remotes (ports 4101–4109) |
| `pnpm dev:operator` | http://localhost:4200 | Operator shell and its 7 remotes (ports 4201–4207) |
| `pnpm preview` | http://localhost:4300 | Both apps built and composed as in production, under `/tenant/` and `/operator/` |

Stop any of them with Ctrl+C. The first `dev` start takes a minute while each dev server pre-bundles its dependencies.

To start a shell with only the remotes you are working on (the others show as "could not be loaded" and the rest keeps working):

```bash
pnpm --parallel --filter @tatv/tenant-shell --filter @tatv/mfe-dashboard --filter @tatv/mfe-iam run dev
```

## Commands

Run every command from the repository root.

### Whole workspace

| Command | What it does |
|---|---|
| `pnpm build` | Builds both shells and all remotes, each independently, into `dist/apps` and `dist/remotes` |
| `pnpm test` | Unit, component and contract tests (Vitest) |
| `pnpm typecheck` | TypeScript |
| `pnpm lint` | Module boundaries, then ESLint |
| `pnpm verify` | Everything CI runs except the end-to-end suite. Run it before opening a pull request |
| `pnpm e2e` | Builds, composes and runs the Playwright suite under the production security headers. The first time, run `pnpm --filter @tatv/e2e exec playwright install chromium` |
| `pnpm compose` | Lays the builds out as in production in `dist/composed/<app>/`: the shell, `remotes.json`, and each remote under `mfe/<name>/<version>/` |
| `pnpm serve:composed` | Serves `dist/composed` at http://localhost:4300 |
| `pnpm check:boundaries`, `pnpm check:sdk`, `pnpm check:budgets` | Module boundaries, shell-sdk compatibility, performance budgets (budgets need a build) |
| `pnpm new:remote <name> …` | Creates a new remote; see [Adding a remote](#adding-a-remote) |

`build`, `test`, `typecheck`, `lint` and `verify` run through Nx, which reuses the result of any task whose inputs have not changed.

### One project, or only what you changed

Nx is installed in the project, so put `pnpm` in front of it: `pnpm nx …`, not `nx …`.

| Command | What it does |
|---|---|
| `pnpm nx test mfe-iam` | One task (`build`, `test`, `typecheck` or `lint`) for one project |
| `pnpm nx run-many -t test -p mfe-iam mfe-network` | One task for several projects; patterns such as `"mfe-*"` work too |
| `pnpm nx:affected --base=origin/release/v2.0` | Lints, typechecks, tests and builds only the projects your changes affect. `--base` is the branch you will merge into |
| `pnpm nx show projects` | Lists all projects |
| `pnpm nx show project mfe-iam` | Shows one project's tasks and settings |
| `pnpm nx:graph` | Opens the project graph in the browser |
| `pnpm nx build mfe-iam --skip-nx-cache` | Runs a task again even if its result is cached |
| `pnpm nx reset` | Clears the Nx cache and stops its background process |

### Without Nx

If Windows Application Control (Smart App Control or WDAC) blocks Nx's native module on your machine, these run the same tasks through pnpm alone, for every project and without the cache:

```bash
pnpm lint:pnpm
pnpm typecheck:pnpm
pnpm test:pnpm
pnpm build:pnpm
```

After `pnpm build:pnpm`, use `pnpm compose` and `pnpm serve:composed` in place of `pnpm preview`.

## How the tools fit together

| Tool | Job | Configured in |
|---|---|---|
| pnpm | Installs packages, links the workspace, pins one version of every shared dependency | `pnpm-workspace.yaml` |
| Nx | Decides which lint, typecheck, test and build tasks to run and reuses unchanged results. It runs each task through pnpm, so both are needed | `nx.json`, and the `nx` section of each project's `package.json` |
| Module Federation | Exposes each remote's module at build time and loads it in the browser at run time. Uses the official Vite plugin; Nx 24 has no federation of its own | `tools/build/vite.ts`, `libs/ts/shell-runtime/src/load-remotes.ts` |

A build fails on any Module Federation warning, so that an incomplete build is never cached or published.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main` and `release/**`:

| | Pull request | `main` and `release/**` |
|---|---|---|
| Lint, typecheck, test | Projects the pull request affects | Every project, without the cache |
| Build | Every shell and remote | Every shell and remote, without the cache |
| Boundaries, shell-sdk, budgets, end to end | Always | Always |

## Layout

```
apps/
  tenant-shell/        layout, session, organisation/project/region context, search, permalinks; loads mfe-*
  operator-shell/      console chrome, operator session and role access; loads ops-*
remotes/
  mfe-dashboard  mfe-catalog  mfe-compute  mfe-network  mfe-storage
  mfe-databases  mfe-iam  mfe-monitoring  mfe-activity
  ops-overview  ops-tenants  ops-capacity  ops-revenue  ops-operations  ops-monitoring  ops-governance
libs/ts/
  shell-sdk/           the contract: RemoteModule, shell contexts, events, live queries, compatibility (run-time singleton)
  shell-runtime/       shell-only: loads remotes from the manifest, error boundaries, navigation and routes
  design-system/       global stylesheet (PatternFly 6 + Tatv tokens), shared components, formatting
  api-clients/         tenant and operator API contracts, query keys, audit-chain verification
  catalog/             catalog model, quota demand, approval policy, indicative pricing
  i18n/                i18next set-up, the common namespace, per-remote namespaces
  charts/  observability/  schema-form/
  resource-ui/         Provisioning team: resource list, detail frame, lifecycle (tenant)
  ops-ui/              operator labels (operator)
  demo-api/            demo mode: in-browser tenant and operator APIs (shells and tests only)
  test-utils/          render a remote inside a test shell; contract checks
e2e/                   Playwright suite
tools/                 shared Vite and Module Federation config, scripts (compose, serve, checks, new-remote), budgets
platform/mfe-hosting/  nginx config for serving shells and remotes, example remote manifest
docs/                  architecture notes and decision records
nx.json                Nx task inputs, outputs and caching
pnpm-workspace.yaml    workspace packages and the catalog of shared dependency versions
```

Each remote's `package.json` carries its federation name, dev port and the shell-sdk range it was built for (`tatv.federation`), plus its Nx tags. Its `src/module.tsx` declares its routes, navigation items, translations and, where relevant, its search provider and the resource pages it owns.

## Adding a remote

```bash
pnpm new:remote mfe-ai --title "AI and GPU" --path ai --order 65 --owner AI
pnpm install
pnpm nx run-many -t lint typecheck test build -p mfe-ai
```

Names start with `mfe-` (tenant portal) or `ops-` (operator console); add `--dry-run` to see the files first. The generator creates a remote that builds, tests and deploys on its own. The matching shell picks it up automatically in `dev`, `compose` and the e2e suite. First record why it is a separate remote (architecture §4.1) in `docs/adr`, and add its owner to `.github/CODEOWNERS`. The architecture's `mfe-ai`, `mfe-billing` and `mfe-support` have no screens yet; they are created this way in increments 3–5.

## What works

| Area | Behaviour |
|---|---|
| Sign-in | Demo users stand in for Keycloak single sign-on |
| Header | Region selector (India-West, India-South) that scopes every list; search over resources, tags and services; approvals bell; account menu with English/हिन्दी and sign-out |
| Sidebar | User, tenant (organisation) and project switcher; navigation |
| Dashboard | Counts for VMs, clusters, databases, storage, GPUs; monthly cost estimate in ₹; quota bars showing used and reserved; approvals waiting; recent activity; quick actions; *This project* / *Whole tenant* toggle |
| All services | Search and categories: VPC (network and security), Compute (VMs and Kubernetes), Storage (block, file, object), Databases (SQL and NoSQL), AI and GPU, Backup; Marketplace tab |
| Lists | VMs, Kubernetes, Storage, Databases: summary cards, filters (text, status, type, `key:value` tag chips), bulk toolbar, row menu, link to detail |
| Detail page | Status, configuration, networking and month-to-date cost cards; metrics (CPU, network); tags you can add and remove; Storage, Networking and Actions-and-history tabs; Connect (SSH or RDP instructions) |
| Create | One page of numbered sections built from the catalog item's JSON Schema; selectable cards for region, image and size; tags; sticky summary with ₹ estimate, quota impact and approval notice |
| Workload lifecycle | **Shut down / Start** (compute billing stops). **Decommission** needs approval from a tenant admin other than the requester, then holds the workload for 7 days (compute and IP quota released, data kept, restorable). **Delete permanently** only after decommissioning, also needs that approval, then crypto-erases and issues a sanitisation certificate |
| IAM | Users with roles, scope, sign-in source, MFA and last sign-in; role and permission matrix; admins invite users |
| VPC | Default network, subnets and security-group rules per project and region |
| Activity and approvals | Every request as an operation; admins approve or reject others' requests; own requests cannot be approved |
| Databases | PostgreSQL as **Standalone** or **High availability** (primary + two synchronous standbys, automatic failover), plus **0–8 read replicas** (asynchronous, read-only, never promoted; more than 5 needs approval). Every instance counts toward price and quota. Separate **read-write** and **read-only** endpoints; a *Replicas and endpoints* tab lists instances by role, zone and lag, and lets you add or remove read replicas on a running database |
| Monitoring and logs | KPIs (resources monitored, alerts firing, errors, log storage); **Metrics** per resource with 1h/6h/24h/7d ranges, hover read-out, thresholds and a table view, plus a CPU table for all compute; **Logs** from the activity trail, workload agent, Kubernetes events and database engines with search, severity and source filters, volume histogram, expandable JSON lines and live tail; **Alerts** firing and resolved, rules you can enable, disable and create. Each resource page also has Metrics and Logs tabs |

Demo mode reproduces control-plane guarantees the UI must handle: writes return `202` with an operation; quota is reserved at request time and released on rejection; large and GPU sizes need approval; **nobody can approve their own request**; the same `Idempotency-Key` never creates two resources; errors are RFC 9457 problem details. Prices are indicative and exclude GST.

Try it: sign in as **Ravi** (project operator) and decommission a VM; sign out, sign in as **Meera** (tenant admin) and approve it under *Activity and approvals*. Meera can then request permanent deletion, which **Asha** must approve.

## Operator console

The internal console for Sutantra managed services and the partner's business team. It uses the same design system and libraries but is a **separate shell and set of remotes**. In production it is served at an internal-only hostname (for example `ops.tatvcloud.internal`) on the management network, reached through PAM, signed in through the separate operator Keycloak, and calls the operator API (`/operator/v1`), which is never published on the public gateway. It looks different from the tenant portal (dark header, "Internal" badge, "powered by Sutantra").

| Area | Behaviour |
|---|---|
| Overview | Tenants enrolled (active, suspended, onboarding), new in 30 days, monthly run rate, GPUs in use, open issues, pending changes; billing and enrolment trends; capacity and health snapshots; top tenants |
| Tenants | Search and filter by type, status (including KYC needing attention) and region; usage against quota; spend; GSTIN |
| Tenant page | Account (GSTIN, admin, identity realm, KYC), usage meters, projects, six-month spend, run rate by service, invoices, change requests, audit events; **change quota, suspend, reactivate** as requests |
| Capacity | Per region: vCPU (4:1 overcommit), RAM, block, object, GPUs allocated against installed; forecast of weeks until 80 % |
| Revenue and billing | Run rate, month to date, invoices due and overdue, trend, by service, by tenant type, top tenants |
| Operations | Service health for the control plane and each region; failed and stuck workflows with retry |
| Approvals | **Four-eyes rule**: every change is approved by a platform admin other than the requester |
| Audit log | Append-only, hash-chained record of every operator action, with chain verification |
| Onboard tenant | Assisted onboarding (type, identity realm, GSTIN, admin, region) as a request for approval |
| Monitoring and logs | Platform metrics per region (vCPU allocated and used, API latency and error-rate SLOs, provisioning workflows, storage pools, fabric throughput); platform and security logs (OpenStack, RHOCP, CMP, storage, network, firewall, Keycloak) with live tail; platform alerts with acknowledge; **tenant telemetry usage** as aggregates only (API volume, log ingestion and storage, metric series). Platform admins and operators only |

Draft roles (final split follows the RACI): **Platform admin** (Sutantra; everything, approves), **Platform operator** (Sutantra L2/L3; no revenue or onboarding; requests changes, retries workflows), **Partner business admin** (tenants, revenue, onboarding; no capacity, operations or audit). Operators see metadata and usage only — never data inside tenants' workloads.

Try it: sign in as **Priya** and request a quota change on a tenant, then as **Vikram** or **Anita** to approve it. **Rahul** onboards a tenant; a platform admin approves.

## Deployment

Each remote builds to content-hashed files plus `remoteEntry.js` and `mf-manifest.json`. They are meant to be published unchanged to `/mfe/<name>/<version>/`. Each environment's `remotes.json` (kept in the GitOps repository) says which version of each remote its shells load, so rolling forward or back is a one-line manifest change and needs no rebuild. nginx serves everything from one origin with a strict Content Security Policy (`platform/mfe-hosting/`). `pnpm compose` produces the same layout locally. CI does not publish yet: it uploads the composed site as a build artifact. Its checks are Nx and workspace commands, so they move unchanged to GitLab CE (decision D6).

## Troubleshooting

| Problem | What to do |
|---|---|
| `nx: command not found` | Use `pnpm nx …`: Nx is installed in the project, not globally |
| `pnpm: command not found` | `npm install -g pnpm@12.23.0`, then open a new terminal |
| Nx cannot load its native module on Windows | Use the [commands without Nx](#without-nx) |
| `Port … is already in use` | Another dev session is still running. Stop it with Ctrl+C in its terminal; ports are fixed |
| `dev` looks out of date after changing `tools/build/vite.ts` or dependencies | Stop the dev session and start it again |
| You suspect a cached result | `pnpm nx reset`, then run the command again |
| A build fails with a `[Module Federation]` message | The message names the cause, for example a module that stopped loading for 120 seconds. Fix it or, on an overloaded machine, build again |
| `nx affected` cannot find the base branch | `git fetch origin`, then pass `--base=origin/<branch>` |

## Next steps

- Replace demo mode with the generated TypeScript clients once the services publish their OpenAPI specs (`CmpApi` and `OpsApi` in `@tatv/api-clients` are the seam), behind the session gateway (`/api`, decision D1).
- Create `mfe-ai`, `mfe-billing` and `mfe-support` with `pnpm new:remote` when their increments start.
- Upgrade to React 19 (frozen in the architecture) once PatternFly is upgraded to a release that supports it; PatternFly 6.2 supports React 17 and 18 only.
- Wire Monitoring to VictoriaMetrics and OpenSearch per tenant plane; bundle Noto Devanagari locally; add axe checks to the e2e suite for WCAG 2.1 AA and GIGW 3.0.
