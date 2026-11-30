#!/usr/bin/env node
/**
 * Golden path for a new micro-frontend (architecture §4.12, §5.7): creates a remote that already follows
 * every convention — its own package, version, port and build; the shell contract; its own i18n namespace;
 * a contract test — so it is production-shaped from its first commit. The shells find it automatically
 * (development manifest and composed build); nothing else in the repository changes.
 *
 *   pnpm new:remote mfe-ai --title "AI and GPU" --path /ai --order 65 --owner AI
 *   pnpm new:remote ops-reports --title "Reports" --path /reports --order 85 --owner Operator
 *
 * Options: --title (required), --path (required), --order (nav position, required), --owner, --port, --dry-run.
 * A new remote must pass the split tests in architecture §4.1: record why in docs/adr first.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const [id, ...rest] = process.argv.slice(2);
const opt = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (!id || !/^(mfe|ops)-[a-z][a-z0-9-]*$/.test(id)) fail('Usage: pnpm new:remote <mfe-name|ops-name> --title "Title" --path /path --order 65 [--owner Team] [--port 4110] [--dry-run]');
const title = opt('title') ?? fail('--title is required');
const rawPath = opt('path') ?? fail('--path is required');
// "ai" and "/ai" both work; Git Bash on Windows rewrites "/ai" into a file path, so the slash is optional.
const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
const order = Number(opt('order') ?? fail('--order is required'));
if (!/^\/[a-z0-9][a-z0-9/-]*$/.test(path)) fail(`--path "${rawPath}" is not a route such as /ai. In Git Bash, write it without the leading slash: --path ai`);
if (Number.isNaN(order)) fail('--order must be a number.');
if (existsSync(join(ROOT, 'remotes', id))) fail(`remotes/${id} already exists.`);

const tenant = id.startsWith('mfe-');
const owner = opt('owner') ?? 'the owning team';
const remotes = readdirSync(join(ROOT, 'remotes')).filter((r) => existsSync(join(ROOT, 'remotes', r, 'package.json')));
const pkgOf = (r) => JSON.parse(readFileSync(join(ROOT, 'remotes', r, 'package.json'), 'utf8'));
const ports = remotes.map((r) => pkgOf(r).tatv.federation.port);
const port = Number(opt('port') ?? Math.max(tenant ? 4100 : 4200, ...ports.filter((p) => (tenant ? p < 4200 : p >= 4200))) + 1);
if (ports.includes(port)) fail(`Port ${port} is already used by another remote.`);
const paths = remotes.flatMap((r) => [...readFileSync(join(ROOT, 'remotes', r, 'src/module.tsx'), 'utf8').matchAll(/path: '([^']+)'/g)].map((m) => m[1]));
if (paths.includes(path)) fail(`Route ${path} already belongs to another remote.`);

const pascal = id.replace(/^(mfe|ops)-/, '').replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const key = id.replace(/^(mfe|ops)-/, '');
const C = 'catalog:';
const W = 'workspace:*';

const files = {
  'package.json': `${JSON.stringify(
    {
      name: `@tatv/${id}`,
      version: '0.1.0',
      private: true,
      description: title,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview', typecheck: 'tsc --noEmit -p tsconfig.json', test: 'vitest run', lint: 'eslint src' },
      dependencies: Object.fromEntries(
        Object.entries({
          '@patternfly/react-core': C,
          '@patternfly/react-icons': C,
          '@patternfly/react-table': C,
          '@tanstack/react-query': C,
          '@tatv/api-clients': W,
          '@tatv/design-system': W,
          ...(tenant ? { '@tatv/i18n': W } : {}),
          '@tatv/shell-sdk': W,
          i18next: C,
          react: C,
          'react-dom': C,
          'react-i18next': C,
          'react-router-dom': C,
        }).sort(([a], [b]) => a.localeCompare(b)),
      ),
      devDependencies: { '@tatv/test-utils': W },
      tatv: { federation: { name: id.replace(/-/g, '_'), port, sdk: '^1.0.0' } },
      nx: { name: id, tags: [`scope:${tenant ? 'tenant' : 'operator'}`, 'type:remote'] },
    },
    null,
    2,
  )}\n`,
  'tsconfig.json': `${JSON.stringify({ extends: '../../tsconfig.base.json', compilerOptions: { types: ['vite/client', 'vitest/globals', 'node'] }, include: ['src', 'vite.config.ts'] }, null, 2)}\n`,
  'vite.config.ts': "import { defineRemoteConfig } from '../../tools/build/vite.ts';\n\nexport default defineRemoteConfig(import.meta.url);\n",
  [`src/pages/${pascal}.tsx`]: `import { Content, PageSection, Title } from '@patternfly/react-core';
${tenant ? "import { useTranslation } from 'react-i18next';\n" : ''}
export function ${pascal}() {
${tenant ? `  const { t } = useTranslation('${id}');\n` : ''}  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">
        ${tenant ? `{t('nav.${key}')}` : title}
      </Title>
      <Content component="p" className="muted">
        ${title}: this remote is new. Build its pages here.
      </Content>
    </PageSection>
  );
}
`,
  'src/module.tsx': `import { CubesIcon } from '@patternfly/react-icons';
import { ${tenant ? 'defineTenantRemote' : 'defineOperatorRemote'}, lazyPage } from '@tatv/shell-sdk';
import pkg from '../package.json';
${tenant ? "import { translations } from './i18n';\n" : ''}
const ${pascal} = lazyPage(() => import('./pages/${pascal}').then((m) => m.${pascal}));

/** ${title} (owned by ${owner}). */
export default ${tenant ? 'defineTenantRemote' : 'defineOperatorRemote'}({
  id: '${id}',
  sdk: pkg.tatv.federation.sdk,
${tenant ? '  translations,\n' : ''}  routes: [{ path: '${path}', element: <${pascal} />${tenant ? '' : `, permission: '${key}'`} }],
  nav: [{ id: '${key}', label: '${tenant ? `nav.${key}` : title}', path: '${path}', order: ${order}, icon: <CubesIcon />${tenant ? '' : `, permission: '${key}'`} }],
});
`,
  ...(tenant
    ? {
        'src/i18n.ts': `import type { Translations } from '@tatv/shell-sdk';

/** The "${id}" namespace. Add Hindi before the remote goes live (architecture §5.5). */
export const translations: Translations = {
  en: { nav: { ${key}: ${JSON.stringify(title)} } },
  hi: { nav: { ${key}: ${JSON.stringify(title)} } },
};
`,
      }
    : {}),
  'src/module.test.tsx': `import { remoteContractProblems, ${tenant ? 'renderTenantRemote' : 'renderOperatorRemote'}, screen } from '@tatv/test-utils';
import remote from './module';

describe('${id}', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote${tenant ? ", { languages: ['en', 'hi'] }" : ''})).toEqual([]);
  });

  it('renders its first page', async () => {
    await ${tenant ? 'renderTenantRemote' : 'renderOperatorRemote'}(remote, '${path}');
    await screen.findByRole('heading', { name: ${JSON.stringify(title)}, level: 1 });
  });
});
`,
};

const dry = rest.includes('--dry-run');
for (const [file, content] of Object.entries(files)) {
  const target = join(ROOT, 'remotes', id, file);
  if (dry) {
    console.log(`--- remotes/${id}/${file}\n${content}`);
    continue;
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}
console.log(`${dry ? 'Would create' : 'Created'} remotes/${id} (port ${port}, route ${path}).
Next:
  1. pnpm install                      link the new package
  2. pnpm --filter @tatv/${id} test    contract test
  3. Record why it is its own remote in docs/adr (architecture §4.1), and add its owner to CODEOWNERS.${
    tenant ? '' : `\n  4. Give the roles that may open it the page "${key}" in ACCESS (libs/ts/api-clients/src/operator.ts).`
  }
The shells pick it up automatically: pnpm dev:${tenant ? 'tenant' : 'operator'} and pnpm compose include it.`);
