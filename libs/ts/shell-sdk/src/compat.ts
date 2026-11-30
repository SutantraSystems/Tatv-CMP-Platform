/**
 * Semantic-version ranges for the shell–remote compatibility check (architecture §5.3): a remote declares
 * the shell-sdk range it was built against, and both CI and the shell refuse a remote whose range does not
 * include the shell's shell-sdk version.
 *
 * Supports the range forms used in package.json: "*", "1.2.3", "=1.2.3", "^1.2.3", "~1.2.3", "1.x", "1.2.x",
 * ">=1.2.0 <2.0.0", ">1", "<=1.4" and alternatives joined with "||". Pre-release tags are ignored.
 * Written with erasable TypeScript only and no imports, so Node can run it directly from CI scripts.
 */

type Version = [number, number, number];

const VERSION = /^\s*v?(\d+)\.(\d+)\.(\d+)(?:[-+][0-9A-Za-z.+-]*)?\s*$/;
const PARTIAL = /^(\^|~|>=|<=|>|<|=)?\s*v?(\d+|x|X|\*)(?:\.(\d+|x|X|\*))?(?:\.(\d+|x|X|\*))?(?:[-+][0-9A-Za-z.+-]*)?$/;

export function parseVersion(version: string): Version | undefined {
  const m = VERSION.exec(version);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
}

function compare(a: Version, b: Version): number {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
}

const isWild = (p: string | undefined) => p === undefined || p === 'x' || p === 'X' || p === '*';

/** One comparator such as "^1.2.3" or ">=1.0.0". */
function matches(comparator: string, v: Version): boolean {
  if (comparator === '' || comparator === '*' || comparator === 'x' || comparator === 'X') return true;
  const m = PARTIAL.exec(comparator);
  if (!m) throw new Error(`Unsupported version range "${comparator}".`);
  const op = m[1] ?? '';
  const parts = [m[2], m[3], m[4]];
  const wildAt = parts.findIndex(isWild);
  const nums = parts.map((p) => (isWild(p) ? 0 : Number(p))) as Version;
  const [major, minor, patch] = nums;
  const ge = (low: Version) => compare(v, low) >= 0;
  const lt = (high: Version) => compare(v, high) < 0;

  switch (op) {
    case '^': {
      if (major > 0 || wildAt === 1) return ge(nums) && lt([major + 1, 0, 0]);
      if (minor > 0 || wildAt === 2) return ge(nums) && lt([0, minor + 1, 0]);
      return ge(nums) && lt([0, 0, patch + 1]);
    }
    case '~':
      return wildAt === 1 ? ge(nums) && lt([major + 1, 0, 0]) : ge(nums) && lt([major, minor + 1, 0]);
    case '>=':
      return ge(nums);
    case '>':
      if (wildAt === 1) return !lt([major + 1, 0, 0]);
      if (wildAt === 2) return !lt([major, minor + 1, 0]);
      return compare(v, nums) > 0;
    case '<=':
      if (wildAt === 1) return lt([major + 1, 0, 0]);
      if (wildAt === 2) return lt([major, minor + 1, 0]);
      return compare(v, nums) <= 0;
    case '<':
      return lt(nums);
    default:
      // "1.2.3" and "=1.2.3" are exact; "1.x" and "1.2.x" (or "1" and "1.2") cover a whole major or minor.
      if (wildAt === 1) return ge(nums) && lt([major + 1, 0, 0]);
      if (wildAt === 2) return ge(nums) && lt([major, minor + 1, 0]);
      return compare(v, nums) === 0;
  }
}

/** Whether `version` satisfies `range`. */
export function satisfies(version: string, range: string): boolean {
  const v = parseVersion(version);
  if (!v) return false;
  return range.split('||').some((alternative) =>
    alternative
      .trim()
      .split(/\s+/)
      .every((comparator) => matches(comparator, v)),
  );
}
