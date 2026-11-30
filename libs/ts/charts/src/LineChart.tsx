/** Line chart with hover read-out and table view, sparkline and time-range picker. */
import { ToggleGroup, ToggleGroupItem } from '@patternfly/react-core';
import { useMemo, useRef, useState } from 'react';
import { RANGES, avgOf, lastOf, maxOf, type RangeId, type Series } from './series';

export const SERIES_COLOURS = ['#1f4fc4', '#0f8f7e', '#c46a12', '#8a44c2'];

const fmtClock = (t: number, range: RangeId) =>
  new Date(t).toLocaleString('en-IN', range === '7d' ? { day: '2-digit', month: 'short' } : { hour: '2-digit', minute: '2-digit', hour12: false });
export const fmtStamp = (t: number) =>
  new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

const fmtNum = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : Number.isInteger(v) ? String(v) : v.toFixed(1));

export function RangePicker({ value, onChange }: { value: RangeId; onChange: (r: RangeId) => void }) {
  return (
    <ToggleGroup aria-label="Time range" isCompact>
      {RANGES.map((r) => (
        <ToggleGroupItem key={r.id} text={r.id} aria-label={r.label} buttonId={`range-${r.id}`} isSelected={value === r.id} onChange={() => onChange(r.id)} />
      ))}
    </ToggleGroup>
  );
}

/** Multi-series line chart with hover read-out, an optional threshold line and a data table toggle. */
export function LineChart({
  title,
  series,
  unit = '',
  range,
  threshold,
  max,
  height = 170,
}: {
  title: string;
  series: Series[];
  unit?: string;
  range: RangeId;
  threshold?: { value: number; label: string };
  max?: number;
  height?: number;
}) {
  const [hover, setHover] = useState<number>();
  const [asTable, setAsTable] = useState(false);
  const plot = useRef<HTMLDivElement>(null);
  const n = series[0]?.points.length ?? 0;
  const top = useMemo(() => {
    const m = Math.max(threshold?.value ?? 0, ...series.flatMap((s) => s.points.map((p) => p.v)));
    if (max !== undefined) return max;
    const mag = 10 ** Math.floor(Math.log10(Math.max(m, 1)));
    return Math.ceil((m * 1.1) / mag) * mag || 1;
  }, [series, threshold, max]);
  const W = 600;
  const x = (i: number) => (n <= 1 ? 0 : (i / (n - 1)) * W);
  const y = (v: number) => height - (v / top) * height;
  const path = (s: Series) => s.points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const times = series[0]?.points.map((p) => p.t) ?? [];

  function move(e: React.MouseEvent) {
    const box = plot.current?.getBoundingClientRect();
    if (!box || n < 2) return;
    const f = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setHover(Math.round(f * (n - 1)));
  }

  return (
    <figure className="obs-chart" aria-label={title}>
      <figcaption className="obs-chart__head">
        <span className="obs-chart__title">{title}</span>
        <button type="button" className="obs-link" onClick={() => setAsTable((v) => !v)}>
          {asTable ? 'Chart' : 'Table'}
        </button>
      </figcaption>
      {asTable ? (
        <div className="obs-table-wrap">
          <table className="obs-table">
            <thead>
              <tr>
                <th>Time</th>
                {series.map((s) => (
                  <th key={s.name}>
                    {s.name}
                    {unit && ` (${unit.trim()})`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {times
                .map((t, i) => (
                  <tr key={t}>
                    <td>{fmtStamp(t)}</td>
                    {series.map((s) => (
                      <td key={s.name}>{s.points[i]?.v}</td>
                    ))}
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="obs-plot-row">
          <div className="obs-yaxis" style={{ height }}>
            <span>
              {fmtNum(top)}
              {unit}
            </span>
            <span>
              {fmtNum(top / 2)}
              {unit}
            </span>
            <span>0</span>
          </div>
          <div className="obs-plot" ref={plot} style={{ height }} onMouseMove={move} onMouseLeave={() => setHover(undefined)}>
            <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="obs-svg" aria-hidden="true">
              {[0.25, 0.5, 0.75].map((g) => (
                <line key={g} x1={0} x2={W} y1={height * g} y2={height * g} className="obs-grid" />
              ))}
              {series.length === 1 && series[0] && (
                <path d={`${path(series[0])}L${W},${height}L0,${height}Z`} fill={SERIES_COLOURS[0]} opacity={0.08} />
              )}
              {threshold && <line x1={0} x2={W} y1={y(threshold.value)} y2={y(threshold.value)} className="obs-threshold" />}
              {series.map((s, i) => (
                <path key={s.name} d={path(s)} fill="none" stroke={SERIES_COLOURS[i % 4]} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            {threshold && (
              <span className="obs-threshold-label" style={{ top: `${(y(threshold.value) / height) * 100}%` }}>
                {threshold.label}
              </span>
            )}
            {hover !== undefined && (
              <>
                <span className="obs-cursor" style={{ left: `${(hover / Math.max(1, n - 1)) * 100}%` }} />
                <div className={`obs-tip ${hover > n / 2 ? 'obs-tip--left' : ''}`} style={{ left: `${(hover / Math.max(1, n - 1)) * 100}%` }}>
                  <strong>{fmtStamp(times[hover] ?? 0)}</strong>
                  {series.map((s, i) => (
                    <span key={s.name}>
                      <i style={{ background: SERIES_COLOURS[i % 4] }} />
                      {s.name}: {s.points[hover]?.v}
                      {unit}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {!asTable && (
        <div className="obs-xaxis">
          <span>{times[0] !== undefined && fmtClock(times[0], range)}</span>
          <span>{times[Math.floor(n / 2)] !== undefined && fmtClock(times[Math.floor(n / 2)]!, range)}</span>
          <span>now</span>
        </div>
      )}
      <div className="obs-legend">
        {series.map((s, i) => (
          <span key={s.name}>
            <i style={{ background: SERIES_COLOURS[i % 4] }} />
            {s.name}
            <em>
              now {lastOf(s.points)}
              {unit} · avg {avgOf(s.points)}
              {unit} · max {maxOf(s.points)}
              {unit}
            </em>
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Tiny trend line for tables. */
export function Sparkline({ values, colour = SERIES_COLOURS[0]!, w = 96, h = 24 }: { values: number[]; colour?: string; w?: number; h?: number }) {
  const top = Math.max(...values, 1);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, values.length - 1)) * w).toFixed(1)},${(h - (v / top) * (h - 2) - 1).toFixed(1)}`).join('');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="obs-spark" aria-hidden="true">
      <path d={d} fill="none" stroke={colour} strokeWidth={1.4} />
    </svg>
  );
}

