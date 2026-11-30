#!/usr/bin/env node
/**
 * Module boundaries (architecture §6.4), checked from each project's declared dependencies and Nx tags.
 * pnpm resolves only declared packages, so a project cannot import what it does not declare; this script
 * checks the declarations themselves. The rules are the same depConstraints the Nx lint rule would apply:
 *
 *   - remotes never depend on other remotes or on shells, demo mode or the shell runtime;
 *   - shells never depend on remotes (they load them at run time);
 *   - tenant and operator code never mix; shared libraries depend only on shared libraries;
 *   - test utilities only appear in devDependencies.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** Which project types a project of each type may depend on. */
const ALLOWED_TYPES = {
  app: ['sdk', 'shell', 'data', 'ui', 'feature', 'demo', 'test-util'],
  remote: ['sdk', 'data', 'ui', 'feature', 'test-util'],
  feature: ['sdk', 'data', 'ui'],
  shell: ['sdk', 'data', 'ui'],
  sdk: ['sdk', 'data'],
  ui: ['ui', 'data'],
  data: ['data'],
  demo: ['data'],
  'test-util': ['sdk', 'data', 'ui', 'feature', 'demo'],
  e2e: [],
};
/** Which scopes a project of each scope may depend on. */
const ALLOWED_SCOPES = { tenant: ['tenant', 'shared'], operator: ['operator', 'shared'], shared: ['shared'] };

const projects = new Map();
for (const base of ['apps', 'remotes', 'libs/ts', 'e2e']) {
  const dirs = base === 'e2e' ? [''] : readdirSync(join(ROOT, base));
  for (const d of dirs) {
    const file = join(ROOT, base, d, 'package.json');
    if (!existsSync(file)) continue;
    const pkg = JSON.parse(readFileSync(file, 'utf8'));
    const tags = Object.fromEntries((pkg.nx?.tags ?? []).map((t) => t.split(':')));
    projects.set(pkg.name, { pkg, path: join(base, d), type: tags.type, scope: tags.scope });
  }
}

const problems = [];
for (const [name, p] of projects) {
  if (!p.type || !p.scope) problems.push(`${name}: needs "scope:" and "type:" tags in package.json "nx.tags"`);
  for (const [field, deps] of [
    ['dependencies', p.pkg.dependencies ?? {}],
    ['devDependencies', p.pkg.devDependencies ?? {}],
  ]) {
    for (const dep of Object.keys(deps).filter((d) => d.startsWith('@tatv/'))) {
      const target = projects.get(dep);
      if (!target) {
        problems.push(`${name}: depends on ${dep}, which is not a project in this workspace`);
        continue;
      }
      if (!(ALLOWED_TYPES[p.type] ?? []).includes(target.type)) problems.push(`${name} (type:${p.type}) may not depend on ${dep} (type:${target.type})`);
      if (!(ALLOWED_SCOPES[p.scope] ?? []).includes(target.scope)) problems.push(`${name} (scope:${p.scope}) may not depend on ${dep} (scope:${target.scope})`);
      if (target.type === 'test-util' && field !== 'devDependencies') problems.push(`${name}: ${dep} is for tests only; move it to devDependencies`);
    }
  }
}

if (problems.length) {
  console.error(`Module boundary violations:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Module boundaries respected by all ${projects.size} projects.`);
