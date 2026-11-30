import { Button, Card, CardBody, ClipboardCopy, Tooltip } from '@patternfly/react-core';
import { CopyIcon } from '@patternfly/react-icons';
import { useState, type ReactNode } from 'react';

export function StatCard({ label, value, sub, icon, tone = 'blue' }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: 'blue' | 'teal' | 'violet' | 'green' | 'red' }) {
  return (
    <Card className="stat-card" isFullHeight>
      <CardBody>
        <div className="stat-card__head">
          <span className="eyebrow">{label}</span>
          {icon && <span className={`icon-tile icon-tile--${tone}`}>{icon}</span>}
        </div>
        <div className="stat-card__value">{value}</div>
        {sub && <div className="stat-card__sub">{sub}</div>}
      </CardBody>
    </Card>
  );
}

/** Monospace value with a copy button (IDs, IP addresses). */
export function CopyValue({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="copy-value">
      <code>{value}</code>
      <Tooltip content={copied ? 'Copied' : `Copy ${label ?? value}`}>
        <Button
          variant="plain"
          size="sm"
          aria-label={`Copy ${label ?? value}`}
          icon={<CopyIcon />}
          onClick={() => {
            void navigator.clipboard?.writeText(value).then(
              () => setCopied(true),
              () => setCopied(false),
            );
            setTimeout(() => setCopied(false), 1500);
          }}
        />
      </Tooltip>
    </span>
  );
}

export function CopyEndpoint({ value }: { value: string }) {
  return (
    <ClipboardCopy isReadOnly hoverTip="Copy" clickTip="Copied" variant="inline-compact">
      {value}
    </ClipboardCopy>
  );
}
