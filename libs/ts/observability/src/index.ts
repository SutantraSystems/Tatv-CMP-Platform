/**
 * Observability for both apps: the log viewer and alert severity, and seeded telemetry for demo mode.
 * In production the data comes from the tenant plane (VictoriaMetrics per project, OpenSearch per
 * organisation) and the operator plane; the generators here stand in for them deterministically.
 */
export { AlertSev } from './AlertSev';
export {
  PLATFORM_TEMPLATES,
  SEVERITIES,
  TENANT_TEMPLATES,
  hash,
  histogram,
  logs,
  metric,
  rng,
  type LogLine,
  type Severity,
  type Shape,
  type Template,
} from './data';
export { LogViewer, SEV_COLOUR, SEV_LABEL, SeverityLabel } from './LogViewer';
export {
  DEFAULT_RULES,
  LOG_SOURCES,
  cpuTrend,
  resourceCharts,
  seedFiring,
  sourcesForKind,
  templatesFor,
  tenantLogs,
  type AlertRule,
  type AlertSeverity,
  type ChartDef,
  type FiringAlert,
  type LogSourceId,
} from './tenant';
