# ADR 0001: Split the portal and console into Module Federation micro-frontends

- **Status:** Proposed, for Round 19
- **Date:** 26 November 2026
- **Implements:** *Tatv Cloud — Platform Architecture* v1.0, §5 (micro-frontends) and §6 (monorepo and delivery); recommendations R3 and R6

## Context

The tenant portal and operator console were two single-page apps in one Vite project, sharing code through folders. Every change rebuilt and redeployed a whole app, and nothing stopped one area from importing another's internals. The architecture asks for one remote per domain team, each released on its own, composed at run time by a thin shell, in one monorepo with enforced boundaries.

## Decision

1. **Two shells and sixteen remotes**, composed at run time with **Module Federation 2.0** (`@module-federation/vite` on Vite 8). Each remote is its own package with its own version, build and deployment path. The remotes are the architecture's tables (§5.2), minus three that have no screens yet.
2. **One contract, `@tatv/shell-sdk`**, shared as a run-time singleton. Remotes depend on nothing else from the shell, and each declares the shell-sdk range it supports.
3. **Shared singletons** (React, React DOM, React Router, PatternFly, TanStack Query, i18next, shell-sdk) are provided by the shell. Everything else is compiled into each app, and remotes share the shell's federation runtime.
4. **One global stylesheet**, loaded by the shell before the app, keeps the original cascade. Remotes ship no global CSS.
5. **Remotes own their routes** below their own prefix and link to each other through the URL. `/r/:id` is a shell-resolved permalink for resources.
6. **Demo mode** (the former in-browser mock) lives in `@tatv/demo-api`, which only shells and tests may use. The shell hands the API to remotes through the shell context.
7. **pnpm + Nx monorepo** in the layout of §6.3, with pnpm catalogs pinning one version of every shared dependency. pnpm manages packages and Nx runs the lint, typecheck, test and build tasks. Boundaries are enforced by pnpm's strict resolution, a tag-based checker and ESLint. Each of those tasks can also run through pnpm alone (`pnpm build:pnpm` and so on), because Windows Application Control blocks Nx's native module on some machines. Module Federation uses the official Vite plugin directly; Nx 24 has no federation of its own.
8. **Delivery:** build once and publish to `/mfe/<name>/<version>/`. Each environment's `remotes.json` in GitOps selects the versions, and nginx serves everything from one origin with a strict CSP.

## Consequences

- A team can change, test, build and release its remote without rebuilding the shell or any other remote. Rolling back a remote is a manifest change.
- A remote that fails to load or render is isolated to its own area.
- The shared PatternFly singleton cannot be tree-shaken across apps. The shell provides about 435 kB gzipped of shared modules (CSS included), cached long-term. Module Federation's shared tree shaking (`server-calc`) can reduce this later.
- The architecture's React 19 waits for a PatternFly release that supports it.
- Local development runs up to ten dev servers per app. The first start pre-bundles dependencies on each.

## Verification

Each of these was carried out on 26 November 2026:

- **Same UI.** All 32 screens of both apps were captured from the previous build and from the composed micro-frontend build, with the browser clock frozen so seeded data matched. 26 are pixel-identical. The other 6 are resource detail pages, which differ only in the highlighted section in the side navigation, because detail pages now live under their section's URL.
- **Same behaviour.**
  - The demo API's 27 control-plane tests pass unchanged. One storage test had failed on Windows before the change because of timer resolution; its timing margin was widened.
  - The e2e suite passes in a browser against the composed apps under the production CSP: the README's "Try it" approval flows, the four-eyes rule, role-based access, search across remotes, permalinks, Hindi across remotes, and failure isolation.
- **Independence.** All 18 apps build, test and typecheck on their own. A remote generated with `pnpm new:remote` built, tested and appeared in the composed portal without any other file changing.
- **Budgets.** First route 13–26 kB gzipped per remote (budget 150 kB), start-up 11–17 kB per remote, shell code 48–55 kB (budget 200 kB).
