import { parseVersion, satisfies } from './compat';

describe('shell-sdk compatibility ranges', () => {
  it.each([
    ['1.0.0', '^1.0.0', true],
    ['1.4.2', '^1.0.0', true],
    ['2.0.0', '^1.0.0', false],
    ['0.9.9', '^1.0.0', false],
    ['0.2.5', '^0.2.3', true],
    ['0.3.0', '^0.2.3', false],
    ['0.0.4', '^0.0.3', false],
    ['1.2.9', '~1.2.3', true],
    ['1.3.0', '~1.2.3', false],
    ['1.2.3', '1.2.3', true],
    ['1.2.4', '=1.2.3', false],
    ['1.9.0', '1.x', true],
    ['2.0.0', '1.x', false],
    ['1.2.7', '1.2', true],
    ['1.5.0', '>=1.2.0 <2.0.0', true],
    ['2.0.0', '>=1.2.0 <2.0.0', false],
    ['3.1.0', '^1.0.0 || ^3.0.0', true],
    ['2.0.0', '>1', true],
    ['1.9.9', '>1', false],
    ['1.4.9', '<=1.4', true],
    ['1.0.0', '*', true],
    ['1.0.0-rc.1', '^1.0.0', true],
  ])('%s satisfies %s: %s', (version, range, expected) => {
    expect(satisfies(version, range)).toBe(expected);
  });

  it('rejects malformed versions and ranges', () => {
    expect(parseVersion('one')).toBeUndefined();
    expect(satisfies('not-a-version', '*')).toBe(false);
    expect(() => satisfies('1.0.0', 'workspace:*')).toThrow(/Unsupported/);
  });
});
