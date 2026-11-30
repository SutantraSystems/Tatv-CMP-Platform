/** Log viewer and severity labels shared by the tenant portal and the operator console. */
import { Button, FormSelect, FormSelectOption, Label, SearchInput, Switch } from '@patternfly/react-core';
import { fmtStamp, type RangeId } from '@tatv/charts';
import { useEffect, useMemo, useState } from 'react';
import { SEVERITIES, histogram, logs as genLogs, type LogLine, type Severity, type Template } from './data';

export const SEV_COLOUR: Record<Severity, string> = {
  critical: '#8f0d0d',
  error: '#c9190b',
  warning: '#d48a00',
  info: '#4a74d8',
  debug: '#9aa2b4',
};
export const SEV_LABEL: Record<Severity, string> = { critical: 'Critical', error: 'Error', warning: 'Warning', info: 'Info', debug: 'Debug' };

export function SeverityLabel({ severity }: { severity: Severity }) {
  return (
    <span className={`obs-sev obs-sev--${severity}`}>
      <i style={{ background: SEV_COLOUR[severity] }} />
      {SEV_LABEL[severity]}
    </span>
  );
}

function LogHistogram({ lines, range }: { lines: LogLine[]; range: RangeId }) {
  const buckets = histogram(lines, range, 40);
  const top = Math.max(1, ...buckets.map((b) => SEVERITIES.reduce((s, k) => s + b.counts[k], 0)));
  return (
    <div className="obs-hist" aria-label="Log volume over time">
      {buckets.map((b) => {
        const total = SEVERITIES.reduce((s, k) => s + b.counts[k], 0);
        return (
          <div key={b.t} className="obs-hist__col" title={`${fmtStamp(b.t)}: ${total} lines`}>
            {SEVERITIES.map((k) =>
              b.counts[k] ? <span key={k} style={{ height: `${(b.counts[k] / top) * 100}%`, background: SEV_COLOUR[k] }} /> : null,
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Searchable log viewer with severity and source filters, a volume histogram, expandable lines and live tail.
 * Live tail appends synthetic lines from the same templates every two seconds.
 */
export function LogViewer({
  lines,
  range,
  sources,
  tail,
  showSubject = true,
  emptyText = 'No log lines match these filters.',
}: {
  lines: LogLine[];
  range: RangeId;
  sources?: string[];
  tail?: { seed: string; templates: Template[]; subjects: string[] };
  showSubject?: boolean;
  emptyText?: string;
}) {
  const [query, setQuery] = useState('');
  const [sevs, setSevs] = useState<Severity[]>(['critical', 'error', 'warning', 'info']);
  const [source, setSource] = useState('all');
  const [open, setOpen] = useState<string>();
  const [limit, setLimit] = useState(100);
  const [live, setLive] = useState(false);
  const [extra, setExtra] = useState<LogLine[]>([]);

  useEffect(() => {
    if (!live || !tail) return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick++;
      const fresh = genLogs(`${tail.seed}-tail-${Date.now()}-${tick}`, tail.templates, tail.subjects, '1h', 20)
        .slice(0, 1 + (tick % 2))
        .map((l, i) => ({ ...l, id: `tail-${Date.now()}-${i}`, t: Date.now() - i * 200 }));
      setExtra((e) => [...fresh, ...e].slice(0, 200));
    }, 2000);
    return () => window.clearInterval(id);
  }, [live, tail]);

  const all = useMemo(() => [...extra, ...lines], [extra, lines]);
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (l) =>
      sevs.includes(l.severity) &&
      (source === 'all' || l.source === source) &&
      (!q || l.message.toLowerCase().includes(q) || l.subject.toLowerCase().includes(q)),
  );
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, all.filter((l) => l.severity === s && (source === 'all' || l.source === source)).length])) as Record<Severity, number>;
  const toggle = (s: Severity) => setSevs((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  return (
    <div className="obs-logs">
      <div className="obs-logs__bar">
        <SearchInput
          aria-label="Search logs"
          placeholder="Search messages, e.g. timeout or 502"
          value={query}
          onChange={(_e, v) => setQuery(v)}
          onClear={() => setQuery('')}
          className="obs-logs__search"
        />
        {sources && sources.length > 1 && (
          <FormSelect aria-label="Log source" value={source} onChange={(_e, v) => setSource(v)} className="obs-logs__source">
            <FormSelectOption value="all" label="All sources" />
            {sources.map((s) => (
              <FormSelectOption key={s} value={s} label={s} />
            ))}
          </FormSelect>
        )}
        {tail && <Switch id={`tail-${tail.seed}`} label="Live tail" isChecked={live} onChange={(_e, c) => setLive(c)} />}
      </div>
      <div className="obs-logs__sevs" role="group" aria-label="Severity">
        {SEVERITIES.map((s) => (
          <button key={s} type="button" className={`obs-chip ${sevs.includes(s) ? 'is-on' : ''}`} aria-pressed={sevs.includes(s)} onClick={() => toggle(s)}>
            <i style={{ background: SEV_COLOUR[s] }} />
            {SEV_LABEL[s]} <b>{counts[s]}</b>
          </button>
        ))}
        <span className="obs-logs__count">
          {shown.length.toLocaleString('en-IN')} of {all.length.toLocaleString('en-IN')} lines
          {live && <Label color="green" isCompact className="obs-live">Live</Label>}
        </span>
      </div>
      <LogHistogram lines={shown} range={range} />
      <div className={`obs-loglist ${showSubject ? '' : 'obs-loglist--nosubj'}`} role="list" aria-label="Log lines">
        {shown.length === 0 && <p className="obs-empty">{emptyText}</p>}
        {shown.slice(0, limit).map((l) => (
          <div key={l.id} role="listitem" className={`obs-line obs-line--${l.severity} ${open === l.id ? 'is-open' : ''}`}>
            <button type="button" className="obs-line__row" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? undefined : l.id)}>
              <time>{fmtStamp(l.t)}</time>
              <SeverityLabel severity={l.severity} />
              <span className="obs-line__src">{l.source}</span>
              {showSubject && <span className="obs-line__subj">{l.subject}</span>}
              <span className="obs-line__msg">{l.message}</span>
            </button>
            {open === l.id && <pre className="obs-line__json">{JSON.stringify({ timestamp: new Date(l.t).toISOString(), message: l.message, ...l.fields }, null, 2)}</pre>}
          </div>
        ))}
      </div>
      {shown.length > limit && (
        <Button variant="link" onClick={() => setLimit((n) => n + 200)}>
          Show more ({(shown.length - limit).toLocaleString('en-IN')} remaining)
        </Button>
      )}
    </div>
  );
}
