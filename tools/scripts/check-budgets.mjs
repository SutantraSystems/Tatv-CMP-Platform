#!/usr/bin/env node
/**
 * Performance budgets (architecture §5.5), measured from each build's chunk graph (dist/<project>/.vite/manifest.json):
 *
 *   remote, startup      remoteEntry.js and the exposed module with their static imports: what every user loads
 *                        when the shell starts, because the shell reads every remote's module to build navigation.
 *   remote, first route  startup plus the first route's page chunk and its static imports.
 *   shell, own code      the shell's entry and bootstrap with their static imports.
 *
 * Shared singletons are excluded from every figure: the shell provides them once, and a remote's local copies
 * of them (Module Federation "prebuild" fallbacks) are never downloaded while the shell provides them.
 * Run `pnpm build` first. Exits non-zero when a budget is exceeded.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const budgets = JSON.parse(readFileSync(join(ROOT, 'tools/budgets.json'), 'utf8'));
const kb = (n) => Math.round((n / 1024) * 10) / 10;
const isShared = (file) => /__prebuild__|__loadShare__|_mf_0_patternfly|loadShare___|localSharedImportMap/.test(file);

function measure(dir) {
  const manifest = JSON.parse(readFileSync(join(dir, '.vite/manifest.json'), 'utf8'));
  const sizes = new Map();
  const gz = (file) => {
    if (!sizes.has(file)) sizes.set(file, existsSync(join(dir, file)) ? gzipSync(readFileSync(join(dir, file))).length : 0);
    return sizes.get(file);
  };
  /** Files reached from `keys` through static imports (and their CSS). */
  function closure(keys) {
    const seen = new Set();
    const files = new Set();
    const visit = (key) => {
      if (seen.has(key) || !manifest[key]) return;
      seen.add(key);
      const chunk = manifest[key];
      files.add(chunk.file);
      for (const css of chunk.css ?? []) files.add(css);
      for (const imp of chunk.imports ?? []) visit(imp);
    };
    keys.forEach(visit);
    return files;
  }
  const total = (files, { shared }) => [...files].filter((f) => isShared(f) === shared).reduce((s, f) => s + gz(f), 0);
  return { manifest, closure, total };
}

const failures = [];
const rows = [];

for (const id of readdirSync(join(ROOT, 'dist/remotes')).sort()) {
  const dir = join(ROOT, 'dist/remotes', id);
  if (!existsSync(join(dir, '.vite/manifest.json'))) continue;
  const { manifest, closure, total } = measure(dir);
  const entryKey = Object.keys(manifest).find((k) => manifest[k].file === 'remoteEntry.js');
  const moduleKey = Object.keys(manifest).find((k) => /src\/module\.tsx$/.test(k));
  if (!entryKey || !moduleKey) {
    failures.push(`${id}: remoteEntry.js or src/module.tsx missing from the build manifest`);
    continue;
  }
  const startup = closure([entryKey, moduleKey]);
  const firstPage = (manifest[moduleKey].dynamicImports ?? [])[0];
  const firstRoute = new Set([...startup, ...closure(firstPage ? [firstPage] : [])]);
  const s = total(startup, { shared: false });
  const f = total(firstRoute, { shared: false });
  rows.push([id, kb(s), kb(f)]);
  if (kb(s) > budgets.remote.startupKb) failures.push(`${id}: startup ${kb(s)} kB > ${budgets.remote.startupKb} kB`);
  if (kb(f) > budgets.remote.firstRouteKb) failures.push(`${id}: first route ${kb(f)} kB > ${budgets.remote.firstRouteKb} kB`);
}

console.log('Remote                startup kB   first route kB   (gzipped, excluding shared singletons)');
for (const [id, s, f] of rows) console.log(`${id.padEnd(20)} ${String(s).padStart(10)} ${String(f).padStart(16)}`);

for (const shell of ['tenant-shell', 'operator-shell']) {
  const dir = join(ROOT, 'dist/apps', shell);
  if (!existsSync(join(dir, '.vite/manifest.json'))) continue;
  const { manifest, closure, total } = measure(dir);
  const entries = Object.keys(manifest).filter((k) => manifest[k].isEntry || /src\/bootstrap\.tsx$/.test(k));
  const files = closure(entries);
  const own = kb(total(files, { shared: false }));
  const shared = kb(total(new Set(Object.values(manifest).map((c) => c.file).filter(isShared)), { shared: true }));
  console.log(`${shell.padEnd(20)} own code ${own} kB (budget ${budgets.shell.ownCodeKb} kB); shared singletons it provides ${shared} kB`);
  if (own > budgets.shell.ownCodeKb) failures.push(`${shell}: own code ${own} kB > ${budgets.shell.ownCodeKb} kB`);
}

if (failures.length) {
  console.error(`\nOver budget:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('\nAll within budget.');
