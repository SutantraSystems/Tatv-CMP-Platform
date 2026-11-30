/**
 * Loads the remotes listed in the environment's remote manifest (architecture §5.6, §5.7).
 * Each remote is registered with the Module Federation runtime and its "./module" loaded with a timeout.
 * A remote that fails — unreachable, too slow, malformed, or built for an incompatible shell-sdk — is
 * reported and left out; the rest of the app keeps working.
 */
import { loadRemote, registerRemotes } from '@module-federation/runtime';
import { registerTranslations } from '@tatv/i18n';
import { REMOTE_EXPOSE, SDK_VERSION, satisfies, withTimeout, type RemoteManifest, type RemoteManifestEntry, type RemoteModule, type Telemetry } from '@tatv/shell-sdk';

export interface LoadedRemote<M> {
  entry: RemoteManifestEntry;
  module: M;
}

export interface FailedRemote {
  id: string;
  reason: string;
}

export interface LoadResult<M> {
  manifest?: RemoteManifest;
  loaded: LoadedRemote<M>[];
  failed: FailedRemote[];
}

export interface LoadOptions {
  /** Per-remote load timeout. */
  timeoutMs?: number;
  telemetry?: Telemetry;
  /** The shell-sdk version the shell provides (tests override it). */
  sdkVersion?: string;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Throws unless the value is a RemoteModule for this manifest entry and this shell's shell-sdk. */
export function checkRemoteModule(value: unknown, entry: RemoteManifestEntry, sdkVersion = SDK_VERSION): RemoteModule<unknown> {
  const m = value as Partial<RemoteModule<unknown>> | null | undefined;
  if (!m || typeof m !== 'object') throw new Error('it did not export a remote module');
  if (m.id !== entry.id) throw new Error(`it identifies itself as "${String(m.id)}", not "${entry.id}"`);
  if (typeof m.sdk !== 'string' || !Array.isArray(m.routes) || !Array.isArray(m.nav)) throw new Error('its module does not match the shell contract');
  if (!satisfies(sdkVersion, m.sdk)) throw new Error(`it was built for shell-sdk ${m.sdk}, and this shell provides ${sdkVersion}`);
  return m as RemoteModule<unknown>;
}

async function loadOne<M extends RemoteModule<unknown>>(entry: RemoteManifestEntry, timeoutMs: number, sdkVersion: string): Promise<M> {
  if (entry.sdk && !satisfies(sdkVersion, entry.sdk)) throw new Error(`it was built for shell-sdk ${entry.sdk}, and this shell provides ${sdkVersion}`);
  const loaded = await withTimeout(loadRemote<{ default?: M } | M>(`${entry.name}/${REMOTE_EXPOSE.slice(2)}`), timeoutMs, `it did not load within ${timeoutMs / 1000} s`);
  const value = loaded && typeof loaded === 'object' && 'default' in loaded ? loaded.default : loaded;
  const module = checkRemoteModule(value, entry, sdkVersion) as M;
  if (module.translations) registerTranslations(module.id, module.translations);
  return module;
}

/** Fetches the manifest, registers every remote and loads their modules in parallel. */
export async function loadRemotes<M extends RemoteModule<unknown>>(manifestUrl: string, options: LoadOptions = {}): Promise<LoadResult<M>> {
  const { timeoutMs = 15_000, telemetry, sdkVersion = SDK_VERSION } = options;
  const url = new URL(manifestUrl, document.baseURI).href;
  let manifest: RemoteManifest;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    manifest = (await res.json()) as RemoteManifest;
    if (!Array.isArray(manifest.remotes)) throw new Error('it has no "remotes" list');
  } catch (e) {
    telemetry?.event('remote-manifest.failed', { url, reason: message(e) });
    return { loaded: [], failed: [{ id: 'remote manifest', reason: `${url} could not be read: ${message(e)}` }] };
  }

  try {
    registerRemotes(
      manifest.remotes.map((r) => {
        const entry = new URL(r.entry, url).href;
        return entry.endsWith('.json') ? { name: r.name, entry } : { name: r.name, entry, type: 'module' as const };
      }),
      { force: true },
    );
  } catch (e) {
    const reason = `the Module Federation runtime is not available: ${message(e)}`;
    telemetry?.event('remote-runtime.failed', { reason });
    return { manifest, loaded: [], failed: manifest.remotes.map((r) => ({ id: r.id, reason })) };
  }

  const started = performance.now();
  const settled = await Promise.allSettled(manifest.remotes.map((entry) => loadOne<M>(entry, timeoutMs, sdkVersion)));
  const loaded: LoadedRemote<M>[] = [];
  const failed: FailedRemote[] = [];
  settled.forEach((result, i) => {
    const entry = manifest.remotes[i]!;
    if (result.status === 'fulfilled') {
      loaded.push({ entry, module: result.value });
      telemetry?.event('remote.loaded', { id: entry.id, version: entry.version, ms: Math.round(performance.now() - started) });
    } else {
      const reason = message(result.reason);
      failed.push({ id: entry.id, reason });
      telemetry?.event('remote.failed', { id: entry.id, version: entry.version, reason });
      console.error(`Remote ${entry.id}@${entry.version} was not loaded: ${reason}`);
    }
  });
  return { manifest, loaded, failed };
}
