#!/usr/bin/env node
/**
 * Assembles built shells and remotes into static sites laid out as in production (architecture §5.6):
 *
 *   dist/composed/<app>/index.html                 the shell
 *   dist/composed/<app>/remotes.json               the environment's remote manifest
 *   dist/composed/<app>/mfe/<remote>/<version>/    each remote's immutable, content-hashed bundle
 *
 * The same layout is what CI publishes to object storage; here it serves local previews, demos and the
 * end-to-end suite. Source maps and build metadata are left out (they are uploaded to error tracking instead).
 * Run `pnpm build` first.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const OUT = join(ROOT, 'dist/composed');
const APPS = [
  { app: 'tenant', shell: 'tenant-shell', title: 'Tatv Cloud — tenant portal' },
  { app: 'operator', shell: 'operator-shell', title: 'Tatv Cloud Operations — operator console' },
];

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const publishable = (src) => !src.endsWith('.map') && !/[\\/]\.vite([\\/]|$)/.test(src);

function remotesOf(pattern) {
  const prefix = pattern.replace(/\*$/, '');
  return readdirSync(join(ROOT, 'remotes'))
    .filter((id) => id.startsWith(prefix) && existsSync(join(ROOT, 'remotes', id, 'package.json')))
    .sort()
    .map((id) => ({ id, pkg: readJson(join(ROOT, 'remotes', id, 'package.json')) }));
}

rmSync(OUT, { recursive: true, force: true });
for (const { app, shell } of APPS) {
  const shellPkg = readJson(join(ROOT, 'apps', shell, 'package.json'));
  const shellDist = join(ROOT, 'dist/apps', shell);
  if (!existsSync(join(shellDist, 'index.html'))) throw new Error(`${shell} is not built: run pnpm build first.`);
  const out = join(OUT, app);
  cpSync(shellDist, out, { recursive: true, filter: publishable });

  const remotes = [];
  for (const { id, pkg } of remotesOf(shellPkg.tatv.shell.remotes)) {
    const built = join(ROOT, 'dist/remotes', id);
    if (!existsSync(join(built, 'mf-manifest.json'))) throw new Error(`${id} is not built: run pnpm build first.`);
    const path = `mfe/${id}/${pkg.version}`;
    mkdirSync(join(out, path), { recursive: true });
    cpSync(built, join(out, path), { recursive: true, filter: publishable });
    remotes.push({ id, name: pkg.tatv.federation.name, version: pkg.version, sdk: pkg.tatv.federation.sdk, entry: `${path}/mf-manifest.json` });
  }
  writeFileSync(join(out, 'remotes.json'), `${JSON.stringify({ environment: 'composed', remotes }, null, 2)}\n`);
  console.log(`${app}: ${shell}@${shellPkg.version} with ${remotes.length} remotes → dist/composed/${app}`);
}

writeFileSync(
  join(OUT, 'index.html'),
  `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Tatv Cloud — composed build</title></head>\n<body><h1>Tatv Cloud</h1><ul>\n${APPS.map((a) => `<li><a href="./${a.app}/">${a.title}</a></li>`).join('\n')}\n</ul></body></html>\n`,
);
