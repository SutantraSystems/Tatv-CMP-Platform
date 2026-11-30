/**
 * The operator audit log is a hash chain: every entry carries the hash of the one before it, so any edit
 * or deletion is detectable. In production the chain is signed in the HSM; here FNV-1a stands in for it.
 * The algorithm is part of the contract, because auditors verify the chain on the client.
 */
import type { AuditEntry } from './operator';

export const GENESIS_HASH = '0'.repeat(16);

function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  let g = h ^ 0x5bd1e995;
  for (let i = text.length - 1; i >= 0; i--) {
    g ^= text.charCodeAt(i);
    g = Math.imul(g, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0') + g.toString(16).padStart(8, '0');
}

/** Hash of an entry chained to the previous entry's hash. */
export function entryHash(prevHash: string, e: Pick<AuditEntry, 'seq' | 'at' | 'actor' | 'action' | 'target' | 'detail'>): string {
  return fnv(`${prevHash}|${e.seq}|${e.at}|${e.actor}|${e.action}|${e.target}|${e.detail}`);
}

/** Verifies the hash chain, as an auditor would. */
export function verifyChain(entriesNewestFirst: AuditEntry[]): boolean {
  const asc = [...entriesNewestFirst].sort((a, b) => a.seq - b.seq);
  return asc.every((e, i) => {
    const prev = i === 0 ? GENESIS_HASH : asc[i - 1]!.hash;
    return e.prevHash === prev && e.hash === entryHash(prev, e);
  });
}
