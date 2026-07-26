import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAlerts } from '@/contexts/AlertsContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Bell, BellOff } from 'lucide-react';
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

interface RuleForm {
  label: string;
  severity_threshold: SeverityThreshold;
  min_count: string;
  time_window_days: string;
  enabled: boolean;
}

const DEFAULT_FORM: RuleForm = {
  label: '',
  severity_threshold: 'moderate',
  min_count: '3',
  time_window_days: '14',
  enabled: true,
};

export default function AlertSettingsPage() {
  const { user } = useAuth();
  const { refetch } = useAlerts();
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [form, setForm] = useState<RuleForm>(DEFAULT_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchRules();
  }, [user]);

  const fetchRules = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('alert_rules')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRules(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('fetchRules error:', err);
      toast.error('Failed to load alert rules');
    } finally {
      setIsLoading(false);
    }
  };

  const openCreate = () => {
    setEditingRule(null);
    setForm(DEFAULT_FORM);
    setDialogOpen(true);
  };

  const openEdit = (rule: AlertRule) => {
    setEditingRule(rule);
    setForm({
      label: rule.label || '',
      severity_threshold: rule.severity_threshold,
      min_count: String(rule.min_count),
      time_window_days: String(rule.time_window_days),
      enabled: rule.enabled,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const minCount = parseInt(form.min_count);
    if (!minCount || minCount < 1) {
      toast.error('Minimum count must be at least 1');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        user_id: user!.id,
        label: form.label.trim() || null,
        severity_threshold: form.severity_threshold,
        min_count: minCount,
        time_window_days: parseInt(form.time_window_days) as 7 | 14 | 30,
        enabled: form.enabled,
      };

      if (editingRule) {
        const { error } = await supabase
          .from('alert_rules')
          .update(payload)
          .eq('id', editingRule.id);
        if (error) throw error;
        toast.success('Alert rule updated');
      } else {
        const { error } = await supabase.from('alert_rules').insert(payload);
        if (error) throw error;
        toast.success('Alert rule created');
      }

      setDialogOpen(false);
      await fetchRules();
      await refetch();
    } catch (err: any) {
      console.error('handleSave error:', err);
      toast.error('Failed to save alert rule');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEnabled = async (rule: AlertRule) => {
    try {
      const { error } = await supabase
        .from('alert_rules')
        .update({ enabled: !rule.enabled })
        .eq('id', rule.id);
      if (error) throw error;
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r))
      );
      await refetch();
    } catch (err: any) {
      console.error('toggleEnabled error:', err);
      toast.error('Failed to update alert rule');
    }
  };

  const handleDelete = async (ruleId: string) => {
    try {
      const { error } = await supabase
        .from('alert_rules')
        .delete()
        .eq('id', ruleId);
      if (error) throw error;
      setRules((prev) => prev.filter((r) => r.id !== ruleId));
      setDeleteId(null);
      await refetch();
      toast.success('Alert rule deleted');
    } catch (err: any) {
      console.error('handleDelete error:', err);
      toast.error('Failed to delete alert rule');
    }
  };

  const formatRule = (rule: AlertRule) =>
    `Alert when ≥${rule.min_count} analyses reach ${SEVERITY_LABELS[rule.severity_threshold]} or above within ${rule.time_window_days} days`;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">Notifications</p>
            <h1 className="text-2xl font-montserrat font-semibold text-balance tracking-tight">Alert Settings</h1>
            <p className="text-muted-foreground text-sm text-pretty">
              Configure automated alerts to be notified when severity trends worsen
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Alert
          </Button>
        </div>

        {/* Rules list */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-5 w-3/4 bg-muted mb-3" />
                  <Skeleton className="h-4 w-1/2 bg-muted" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : rules.length === 0 ? (
          <Card>
            <CardContent className="py-16 flex flex-col items-center gap-4 text-center">
              <Bell className="h-10 w-10 text-muted-foreground" />
              <div className="space-y-1">
                <p className="font-medium">No alert rules configured</p>
                <p className="text-sm text-muted-foreground">
                  Create your first alert to start monitoring severity trends
                </p>
              </div>
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4 mr-2" />
                Create Alert Rule
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {rules.map((rule) => (
              <Card key={rule.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {rule.label && (
                          <span className="font-medium">{rule.label}</span>
                        )}
                        <Badge className={SEVERITY_BADGE_CLASSES[rule.severity_threshold]}>
                          {SEVERITY_LABELS[rule.severity_threshold]}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {rule.time_window_days}d window
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          min {rule.min_count} analyses
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground text-pretty">
                        {formatRule(rule)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={() => handleToggleEnabled(rule)}
                        aria-label="Toggle alert rule"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(rule)}
                        className="h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(rule.id)}
                        className="h-8 w-8 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {!rule.enabled && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <BellOff className="h-3.5 w-3.5" />
                      Monitoring paused
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="outline" asChild>
            <Link to="/alerts">View Alerts</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/stats">Back to Dashboard</Link>
          </Button>
        </div>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRule ? 'Edit Alert Rule' : 'New Alert Rule'}</DialogTitle>
            <DialogDescription>
              Define when you want to be alerted about worsening severity trends
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label htmlFor="label">Label (optional)</Label>
              <Input
                id="label"
                placeholder="e.g. Watch for critical X-rays"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Severity Threshold</Label>
              <Select
                value={form.severity_threshold}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, severity_threshold: v as SeverityThreshold }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mild">Mild or above</SelectItem>
                  <SelectItem value="moderate">Moderate or above</SelectItem>
                  <SelectItem value="severe">Severe or above</SelectItem>
                  <SelectItem value="critical">Critical only</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Analyses at this severity level or higher will be counted
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min_count">Minimum Count</Label>
                <Input
                  id="min_count"
                  type="number"
                  min={1}
                  max={100}
                  value={form.min_count}
                  onChange={(e) => setForm((f) => ({ ...f, min_count: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">
                  Alert when this many analyses match
                </p>
              </div>

              <div className="space-y-2">
                <Label>Time Window</Label>
                <Select
                  value={form.time_window_days}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, time_window_days: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">Last 7 days</SelectItem>
                    <SelectItem value="14">Last 14 days</SelectItem>
                    <SelectItem value="30">Last 30 days</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Rolling evaluation period</p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <div className="space-y-0.5">
                <Label htmlFor="enabled-toggle">Enable this rule</Label>
                <p className="text-xs text-muted-foreground">
                  Monitoring is active when enabled
                </p>
              </div>
              <Switch
                id="enabled-toggle"
                checked={form.enabled}
                onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving…' : editingRule ? 'Update Rule' : 'Create Rule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader>
            <DialogTitle>Delete Alert Rule</DialogTitle>
            <DialogDescription>
              This will permanently delete the alert rule and all its triggered alerts. This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteId && handleDelete(deleteId)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
