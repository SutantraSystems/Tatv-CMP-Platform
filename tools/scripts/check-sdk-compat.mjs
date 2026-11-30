#!/usr/bin/env node
/**
 * Shell–remote compatibility (architecture §5.3): refuse a remote whose declared shell-sdk range does not
 * include the shell-sdk version of the shell it will run in.
 *
 *   node tools/scripts/check-sdk-compat.mjs                      every remote in the workspace against this shell-sdk
 *   node tools/scripts/check-sdk-compat.mjs env/remotes.json     the remotes an environment's manifest lists
 *   ... --sdk 1.4.0                                              against the shell-sdk the target shell provides
 *
 * Uses the same range check as the shell's run-time check (libs/ts/shell-sdk/src/compat.ts).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { satisfies } from '../../libs/ts/shell-sdk/src/compat.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const args = process.argv.slice(2);
const sdkFlag = args.indexOf('--sdk');
const sdk = sdkFlag >= 0 ? args[sdkFlag + 1] : JSON.parse(readFileSync(join(ROOT, 'libs/ts/shell-sdk/package.json'), 'utf8')).version;
const manifests = args.filter((a, i) => !a.startsWith('--') && i !== sdkFlag + 1);

/** [label, sdk range] for every remote to check. */
const remotes = manifests.length
  ? manifests.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')).remotes.map((r) => [`${r.id}@${r.version} (${file})`, r.sdk]))
  : readdirSync(join(ROOT, 'remotes'))
      .filter((id) => existsSync(join(ROOT, 'remotes', id, 'package.json')))
      .map((id) => {
        const pkg = JSON.parse(readFileSync(join(ROOT, 'remotes', id, 'package.json'), 'utf8'));
        return [`${id}@${pkg.version}`, pkg.tatv?.federation?.sdk];
      });

const problems = remotes.filter(([, range]) => !range || !satisfies(sdk, range)).map(([label, range]) => `${label} declares shell-sdk ${range ?? '(nothing)'}, which does not include ${sdk}`);
if (problems.length) {
  console.error(`Incompatible remotes:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`All ${remotes.length} remotes are compatible with shell-sdk ${sdk}.`);
