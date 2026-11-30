import { GENESIS_HASH, entryHash, verifyChain } from './audit-chain';
import type { AuditEntry } from './operator';

function chain(n: number): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (let seq = 1; seq <= n; seq++) {
    const prevHash = out.at(-1)?.hash ?? GENESIS_HASH;
    const e = { seq, at: `2026-11-0${seq}T10:00:00.000Z`, actor: 'Anita Desai', action: 'Change quota', target: `Tenant ${seq}`, detail: 'vCPUs 32 → 64' };
    out.push({ ...e, prevHash, hash: entryHash(prevHash, e) });
  }
  return out.reverse();
}

describe('audit hash chain', () => {
  it('verifies an intact chain in any order', () => {
    const log = chain(4);
    expect(verifyChain(log)).toBe(true);
    expect(verifyChain([...log].reverse())).toBe(true);
  });

  it('detects an edited, removed or re-linked entry', () => {
    const log = chain(4);
    expect(verifyChain(log.map((e) => (e.seq === 2 ? { ...e, detail: 'edited' } : e)))).toBe(false);
    expect(verifyChain(log.filter((e) => e.seq !== 3))).toBe(false);
    expect(verifyChain(log.map((e) => (e.seq === 1 ? { ...e, prevHash: 'f'.repeat(16) } : e)))).toBe(false);
  });
});
