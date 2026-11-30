import type { ReactNode } from 'react';
import type { ShellEvents, TypedEventBus } from './events';

export interface Notification {
  variant: 'success' | 'danger' | 'warning' | 'info' | 'custom';
  title: string;
  description?: ReactNode;
}

/** Feature flags for the environment (OpenFeature with flagd in production). */
export interface FeatureFlags {
  isEnabled: (flag: string) => boolean;
}

/** Browser telemetry (OpenTelemetry web SDK in production). */
export interface Telemetry {
  event: (name: string, attributes?: Record<string, string | number | boolean>) => void;
}

/** Services every shell provides to its remotes, whatever the app. */
export interface ShellServices {
  events: TypedEventBus<ShellEvents>;
  navigate: (to: string) => void;
  notify: (notification: Notification) => void;
  flags: FeatureFlags;
  telemetry: Telemetry;
}
