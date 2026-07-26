import { Link } from 'react-router-dom';
import { useAlerts } from '@/contexts/AlertsContext';
import { Button } from '@/components/ui/button';
import { AlertTriangle, X } from 'lucide-react';

interface AlertBannerProps {
  /** Optional extra class for margin/padding tuning */
  className?: string;
}

export function AlertBanner({ className = '' }: AlertBannerProps) {
  const { triggeredAlerts, acknowledgeAlert } = useAlerts();

  if (triggeredAlerts.length === 0) return null;

  const first = triggeredAlerts[0];

  return (
    <div
      className={`flex items-start gap-3 rounded-lg border border-[hsl(25_80%_38%/0.3)] bg-[hsl(25_95%_53%/0.05)] p-4 ${className}`}
    >
      <AlertTriangle className="h-5 w-5 text-[hsl(25_80%_38%)] shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0 space-y-1">
        <p className="text-sm font-medium text-foreground">
          {triggeredAlerts.length === 1
            ? '1 severity alert is active'
            : `${triggeredAlerts.length} severity alerts are active`}
        </p>
        <p className="text-xs text-muted-foreground text-pretty">
          {first.match_count} recent analyses met or exceeded your configured threshold.{' '}
          <Link to="/alerts" className="underline underline-offset-2 hover:no-underline text-foreground">
            View alerts
          </Link>
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted"
        onClick={() => acknowledgeAlert(first.id)}
        aria-label="Dismiss alert"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
