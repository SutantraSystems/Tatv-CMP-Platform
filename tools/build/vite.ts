/**
 * Vite configuration shared by every shell and remote (architecture §5.6 and §5.7).
 *
 * - A remote exposes exactly one module, "./module" (the RemoteModule contract from @tatv/shell-sdk), and
 *   builds to content-hashed files plus remoteEntry.js and mf-manifest.json. Builds are location-independent
 *   (base "./"), so the same bundle is published unchanged to /mfe/<name>/<version>/ in every environment.
 * - A shell declares no remotes at build time: it registers them at run time from the environment's
 *   remote manifest (remotes.json), so rolling a remote forward or back is a manifest change.
 * - React, React Router, PatternFly, TanStack Query, i18next and shell-sdk are singletons. The shell
 *   provides them and pins their versions; everything else is compiled into each app.
 */
import { federation } from '@module-federation/vite';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig, type ViteUserConfig } from 'vitest/config';

export const WORKSPACE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Shared at run time, one instance each, version pinned by the shell (architecture §5.7). */
export const SHARED_SINGLETONS = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-router-dom',
  '@tanstack/react-query',
  'i18next',
  'react-i18next',
  '@patternfly/react-core',
  '@patternfly/react-table',
  '@tatv/shell-sdk',
] as const;

/** The single exposed module of every remote. */
export const REMOTE_EXPOSE = './module';

export interface ProjectPackage {
  name: string;
  version: string;
  tatv?: {
    federation?: { name: string; port: number; sdk: string };
    shell?: { name: string; port: number; remotes: string };
  };
}

const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;
const packageNameOf = (id: string) => (id.startsWith('@') ? id.split('/').slice(0, 2).join('/') : id.split('/')[0]!);

/** Installed version of a dependency as seen from the project (works with pnpm's linked node_modules). */
function installedVersion(projectDir: string, id: string): string {
  const name = packageNameOf(id);
  const paths = createRequire(join(projectDir, 'package.json')).resolve.paths(name) ?? [];
  for (const dir of paths) {
    const file = join(dir, name, 'package.json');
    if (existsSync(file)) return readJson<{ version: string }>(file).version;
  }
  throw new Error(`${name} is shared at run time but is not a dependency of ${projectDir}. Add it to package.json.`);
}

function sharedConfig(projectDir: string) {
  return Object.fromEntries(
    SHARED_SINGLETONS.map((id) => {
      const version = installedVersion(projectDir, id);
      return [id, { singleton: true, version, requiredVersion: `^${version}` }];
    }),
  );
}

/** Federation options every shell and remote has in common. */
function federationOptions(projectDir: string) {
  return {
    shared: sharedConfig(projectDir),
    shareStrategy: 'loaded-first' as const,
    dts: false,
    // Seconds without parsing a module before the plugin gives up waiting. Its default, 10, is too short for busy CI machines.
    moduleParseIdleTimeout: 120,
  };
}

/**
 * The federation plugin reports problems, such as giving up on module parsing, only through console.warn, and the
 * build still succeeds. Fail it instead, so that a possibly incomplete build is never cached or published.
 */
function failOnFederationWarning(): Plugin {
  const warn = console.warn;
  let warning: string | undefined;
  return {
    name: 'tatv:fail-on-federation-warning',
    apply: 'build',
    buildStart() {
      console.warn = (...args: unknown[]) => {
        if (String(args[0]).startsWith('[Module Federation]')) warning ??= String(args[0]);
        warn(...args);
      };
    },
    buildEnd(error) {
      console.warn = warn;
      if (!error && warning) this.error(warning);
    },
  };
}

export function readProject(projectDir: string): ProjectPackage {
  return readJson<ProjectPackage>(join(projectDir, 'package.json'));
}

/** Remotes in the workspace whose folder matches a shell's pattern (for example "mfe-*"). */
export function workspaceRemotes(pattern: string): { id: string; pkg: ProjectPackage }[] {
  const prefix = pattern.replace(/\*$/, '');
  const dir = join(WORKSPACE_ROOT, 'remotes');
  return readdirSync(dir)
    .filter((id) => id.startsWith(prefix) && existsSync(join(dir, id, 'package.json')))
    .sort()
    .map((id) => ({ id, pkg: readProject(join(dir, id)) }));
}

/** In development the shell serves a manifest pointing at each remote's dev server. */
function devRemoteManifest(pattern: string): Plugin {
  return {
    name: 'tatv:dev-remote-manifest',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/remotes.json', (_req, res) => {
        const remotes = workspaceRemotes(pattern).map(({ id, pkg }) => ({
          id,
          name: pkg.tatv!.federation!.name,
          version: pkg.version,
          sdk: pkg.tatv!.federation!.sdk,
          entry: `http://localhost:${pkg.tatv!.federation!.port}/remoteEntry.js`,
        }));
        res.setHeader('content-type', 'application/json');
        res.setHeader('cache-control', 'no-store');
        res.end(JSON.stringify({ environment: 'local-dev', remotes }, null, 2));
      });
    },
  };
}

function testConfig(): ViteUserConfig['test'] {
  return {
    environment: 'jsdom',
    globals: true,
    css: false,
    setupFiles: [join(WORKSPACE_ROOT, 'tools/test/setup.ts')],
    testTimeout: 20_000,
  };
}

function outDir(projectDir: string) {
  return join(WORKSPACE_ROOT, 'dist', relative(WORKSPACE_ROOT, projectDir));
}

/**
 * Content-hashed output under dist/<project path>, with source maps kept out of the bundles (hidden) so they
 * can be uploaded to error tracking without being served. Two expected notices are silenced: React Router
 * feature-detects React 19 APIs (use, useOptimistic) that React 18 does not have, and Rolldown's plugin timings.
 */
function buildConfig(projectDir: string, extra: { input?: string[] } = {}) {
  return {
    target: 'es2022',
    outDir: outDir(projectDir),
    emptyOutDir: true,
    sourcemap: 'hidden' as const,
    // .vite/manifest.json: the chunk graph that tools/scripts/check-budgets.mjs measures.
    manifest: true,
    rolldownOptions: {
      ...extra,
      onwarn(warning: { code?: string; id?: string }, warn: (w: never) => void) {
        if (warning.code === 'PLUGIN_TIMINGS') return;
        if (warning.code === 'IMPORT_IS_UNDEFINED' && /[\\/]react-router[\\/]/.test(warning.id ?? '')) return;
        warn(warning as never);
      },
    },
  };
}

const isTest = () => Boolean(process.env.VITEST);

/** A Module Federation remote: exposes "./module" and nothing else. */
export function defineRemoteConfig(projectDirUrl: string) {
  const projectDir = fileURLToPath(new URL('.', projectDirUrl));
  const pkg = readProject(projectDir);
  const fed = pkg.tatv?.federation;
  if (!fed) throw new Error(`${pkg.name}: package.json is missing "tatv.federation" (name, port, sdk).`);
  return defineConfig({
    base: './',
    plugins: [
      react(),
      failOnFederationWarning(),
      ...(isTest()
        ? []
        : federation({
            name: fed.name,
            filename: 'remoteEntry.js',
            exposes: { [REMOTE_EXPOSE]: './src/module.tsx' },
            publicPath: 'auto',
            manifest: true,
            ...federationOptions(projectDir),
            // Use the shell's Module Federation runtime instead of bundling a copy into every remote.
            experiments: { externalRuntime: true },
          })),
    ],
    server: { port: fed.port, strictPort: true, origin: `http://localhost:${fed.port}` },
    preview: { port: fed.port, strictPort: true },
    // A remote has no page of its own: the federation plugin emits remoteEntry.js and the exposed module.
    build: buildConfig(projectDir, { input: [] }),
    test: testConfig(),
  });
}

/** A shell: hosts the remotes listed in the environment's remote manifest. */
export function defineShellConfig(projectDirUrl: string) {
  const projectDir = fileURLToPath(new URL('.', projectDirUrl));
  const pkg = readProject(projectDir);
  const shell = pkg.tatv?.shell;
  if (!shell) throw new Error(`${pkg.name}: package.json is missing "tatv.shell" (name, port, remotes).`);
  return defineConfig({
    base: './',
    plugins: [
      react(),
      devRemoteManifest(shell.remotes),
      failOnFederationWarning(),
      ...(isTest()
        ? []
        : federation({
            name: shell.name,
            remotes: {},
            ...federationOptions(projectDir),
            // The one Module Federation runtime on the page, used by every remote.
            experiments: { provideExternalRuntime: true },
          })),
    ],
    server: { port: shell.port, strictPort: true },
    preview: { port: shell.port, strictPort: true },
    build: buildConfig(projectDir),
    test: testConfig(),
  });
}

/** Libraries are compiled into the apps that use them; they only need a test configuration. */
export function defineLibTestConfig() {
  return defineConfig({ plugins: [react()], test: testConfig() });
}
