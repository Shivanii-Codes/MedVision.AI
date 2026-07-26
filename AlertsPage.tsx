import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAlerts } from '@/contexts/AlertsContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import {
  Bell,
  BellOff,
  CheckCheck,
  AlertTriangle,
  ShieldCheck,
  Settings,
  Clock,
} from 'lucide-react';
import type { AlertRule, SeverityThreshold } from '@/types/types';

const SEVERITY_LABELS: Record<SeverityThreshold, string> = {
  mild: 'Mild',
  moderate: 'Moderate',
  severe: 'Severe',
  critical: 'Critical',
};

const SEVERITY_BADGE_CLASSES: Record<SeverityThreshold, string> = {
  mild:     'bg-primary/10 text-primary border-primary/20',
  moderate: 'bg-[hsl(38_92%_50%/0.12)] text-[hsl(38_80%_36%)] border-[hsl(38_80%_36%/0.2)]',
  severe:   'bg-[hsl(25_95%_53%/0.12)] text-[hsl(25_80%_38%)] border-[hsl(25_80%_38%/0.2)]',
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
};

function formatRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return 'just now';
}

export default function AlertsPage() {
  const {
    triggeredAlerts,
    alertRules,
    isLoading,
    acknowledgeAlert,
    evaluateAlerts,
    refetch,
  } = useAlerts();

  // Re-evaluate on page load
  useEffect(() => {
    evaluateAlerts();
  }, []);

  const handleToggleEnabled = async (rule: AlertRule) => {
    try {
      const { error } = await supabase
        .from('alert_rules')
        .update({ enabled: !rule.enabled })
        .eq('id', rule.id);
      if (error) throw error;
      await refetch();
    } catch (err: any) {
      console.error('toggleEnabled error:', err);
      toast.error('Failed to update alert rule');
    }
  };

  const handleAcknowledge = async (alertId: string) => {
    await acknowledgeAlert(alertId);
    toast.success('Alert dismissed');
  };

  const handleAcknowledgeAll = async () => {
    for (const alert of triggeredAlerts) {
      await acknowledgeAlert(alert.id);
    }
    toast.success('All alerts dismissed');
  };

  const getRuleById = (ruleId: string) =>
    alertRules.find((r) => r.id === ruleId);

  // Determine rule status
  const triggeredRuleIds = new Set(triggeredAlerts.map((a) => a.alert_rule_id));
  const ruleStatus = (rule: AlertRule): 'triggered' | 'monitoring' | 'paused' => {
    if (!rule.enabled) return 'paused';
    if (triggeredRuleIds.has(rule.id)) return 'triggered';
    return 'monitoring';
  };

  const statusBadge = (status: 'triggered' | 'monitoring' | 'paused') => {
    if (status === 'triggered')
      return (
        <Badge className="bg-destructive/10 text-destructive border-destructive/20 gap-1">
          <AlertTriangle className="h-3 w-3" />
          Triggered
        </Badge>
      );
    if (status === 'monitoring')
      return (
        <Badge className="bg-[hsl(142_76%_36%/0.1)] text-[hsl(142_76%_28%)] border-[hsl(142_76%_36%/0.2)] gap-1">
          <ShieldCheck className="h-3 w-3" />
          Normal
        </Badge>
      );
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <BellOff className="h-3 w-3" />
        Paused
      </Badge>
    );
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">Monitoring</p>
            <h1 className="text-2xl font-montserrat font-semibold text-balance tracking-tight">Alerts</h1>
            <p className="text-muted-foreground text-sm text-pretty">
              Review triggered severity alerts and manage your monitoring rules
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/alert-settings">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Link>
          </Button>
        </div>

        {/* Triggered alerts section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] uppercase tracking-widest font-semibold text-muted-foreground">Active Alerts</h2>
            {triggeredAlerts.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleAcknowledgeAll}
                className="text-muted-foreground"
              >
                <CheckCheck className="h-4 w-4 mr-1.5" />
                Dismiss all
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-5 w-3/4 bg-muted mb-2" />
                    <Skeleton className="h-4 w-1/2 bg-muted" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : triggeredAlerts.length === 0 ? (
            <Card>
              <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
                <ShieldCheck className="h-9 w-9 text-muted-foreground" />
                <div className="space-y-1">
                  <p className="font-medium">All clear</p>
                  <p className="text-sm text-muted-foreground">
                    No severity alerts are currently active
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {triggeredAlerts.map((alert) => {
                const rule = alert.alert_rules ?? getRuleById(alert.alert_rule_id);
                return (
                  <Card key={alert.id} className="border-[hsl(25_80%_38%/0.3)] bg-[hsl(25_95%_53%/0.04)]">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <AlertTriangle className="h-5 w-5 text-[hsl(38_80%_36%)] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {rule?.label && (
                              <span className="font-medium">{rule.label}</span>
                            )}
                            {rule && (
                              <Badge
                                className={
                                  SEVERITY_BADGE_CLASSES[rule.severity_threshold]
                                }
                              >
                                {SEVERITY_LABELS[rule.severity_threshold]}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground text-pretty">
                            {alert.match_count} analyses at or above{' '}
                            {rule ? SEVERITY_LABELS[rule.severity_threshold] : 'threshold'} found in
                            the last {rule?.time_window_days ?? '—'} days
                          </p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            Triggered {formatRelativeTime(alert.triggered_at)}
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAcknowledge(alert.id)}
                          className="shrink-0"
                        >
                          Dismiss
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* All rules section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] uppercase tracking-widest font-semibold text-muted-foreground">Monitoring Rules</h2>
            <span className="text-sm text-muted-foreground">
              {alertRules.filter((r) => r.enabled).length} active
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-5">
                    <Skeleton className="h-4 w-2/3 bg-muted mb-2" />
                    <Skeleton className="h-4 w-1/3 bg-muted" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : alertRules.length === 0 ? (
            <Card>
              <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
                <Bell className="h-9 w-9 text-muted-foreground" />
                <div className="space-y-1">
                  <p className="font-medium">No rules configured</p>
                  <p className="text-sm text-muted-foreground">
                    Set up alert rules to start monitoring your health trends
                  </p>
                </div>
                <Button asChild>
                  <Link to="/alert-settings">Configure Alerts</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {alertRules.map((rule) => {
                const status = ruleStatus(rule);
                return (
                  <Card key={rule.id}>
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {rule.label && (
                              <span className="font-medium text-sm">{rule.label}</span>
                            )}
                            <Badge className={SEVERITY_BADGE_CLASSES[rule.severity_threshold]}>
                              {SEVERITY_LABELS[rule.severity_threshold]}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {rule.time_window_days}d
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              min {rule.min_count}
                            </Badge>
                            {statusBadge(status)}
                          </div>
                          <p className="text-xs text-muted-foreground text-pretty">
                            Alert when ≥{rule.min_count} analyses reach{' '}
                            {SEVERITY_LABELS[rule.severity_threshold]} or above within{' '}
                            {rule.time_window_days} days
                          </p>
                        </div>
                        <Switch
                          checked={rule.enabled}
                          onCheckedChange={() => handleToggleEnabled(rule)}
                          aria-label="Toggle rule"
                          className="shrink-0"
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <div className="flex justify-end gap-3">
          <Button variant="outline" asChild>
            <Link to="/alert-settings">Manage Rules</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/stats">Back to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
