import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { AlertRule, TriggeredAlert, SeverityLevel } from '@/types/types';

// Numeric severity rank for comparison
const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  normal: 0,
  mild: 1,
  moderate: 2,
  severe: 3,
  critical: 4,
};

interface AlertsContextValue {
  triggeredCount: number;
  triggeredAlerts: TriggeredAlert[];
  alertRules: AlertRule[];
  isLoading: boolean;
  evaluateAlerts: () => Promise<void>;
  acknowledgeAlert: (alertId: string) => Promise<void>;
  refetch: () => Promise<void>;
}

const AlertsContext = createContext<AlertsContextValue>({
  triggeredCount: 0,
  triggeredAlerts: [],
  alertRules: [],
  isLoading: false,
  evaluateAlerts: async () => {},
  acknowledgeAlert: async () => {},
  refetch: async () => {},
});

export function AlertsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [alertRules, setAlertRules] = useState<AlertRule[]>([]);
  const [triggeredAlerts, setTriggeredAlerts] = useState<TriggeredAlert[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user) {
      setAlertRules([]);
      setTriggeredAlerts([]);
      return;
    }

    setIsLoading(true);
    try {
      const [rulesRes, alertsRes] = await Promise.all([
        supabase
          .from('alert_rules')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('triggered_alerts')
          .select('*, alert_rules(*)')
          .eq('user_id', user.id)
          .eq('acknowledged', false)
          .order('triggered_at', { ascending: false }),
      ]);

      setAlertRules(Array.isArray(rulesRes.data) ? rulesRes.data : []);
      setTriggeredAlerts(Array.isArray(alertsRes.data) ? alertsRes.data : []);
    } catch (err) {
      console.error('AlertsContext fetchData error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Evaluate all enabled alert rules against current analysis_records
  const evaluateAlerts = useCallback(async () => {
    if (!user) return;

    try {
      // Fetch all enabled rules
      const { data: rules } = await supabase
        .from('alert_rules')
        .select('*')
        .eq('user_id', user.id)
        .eq('enabled', true);

      if (!rules || rules.length === 0) return;

      // Fetch existing non-acknowledged triggered alerts to avoid duplicates
      const { data: existing } = await supabase
        .from('triggered_alerts')
        .select('alert_rule_id')
        .eq('user_id', user.id)
        .eq('acknowledged', false);

      const alreadyTriggeredRuleIds = new Set(
        (existing || []).map((a) => a.alert_rule_id)
      );

      const now = new Date();

      for (const rule of rules as AlertRule[]) {
        // Skip if already triggered and unacknowledged
        if (alreadyTriggeredRuleIds.has(rule.id)) continue;

        // Define rolling window start
        const windowStart = new Date(now);
        windowStart.setDate(windowStart.getDate() - rule.time_window_days);

        // Fetch analysis records within window
        const { data: records } = await supabase
          .from('analysis_records')
          .select('severity')
          .eq('user_id', user.id)
          .gte('created_at', windowStart.toISOString());

        if (!records) continue;

        // Count analyses at or above threshold
        const thresholdLevel = SEVERITY_ORDER[rule.severity_threshold];
        const matchCount = records.filter(
          (r) => SEVERITY_ORDER[r.severity as SeverityLevel] >= thresholdLevel
        ).length;

        // Trigger if match_count >= min_count
        if (matchCount >= rule.min_count) {
          await supabase.from('triggered_alerts').insert({
            user_id: user.id,
            alert_rule_id: rule.id,
            match_count: matchCount,
            acknowledged: false,
          });
        }
      }

      // Refresh state after evaluation
      await fetchData();
    } catch (err) {
      console.error('evaluateAlerts error:', err);
    }
  }, [user, fetchData]);

  const acknowledgeAlert = useCallback(
    async (alertId: string) => {
      await supabase
        .from('triggered_alerts')
        .update({ acknowledged: true, acknowledged_at: new Date().toISOString() })
        .eq('id', alertId)
        .eq('user_id', user?.id ?? '');

      setTriggeredAlerts((prev) => prev.filter((a) => a.id !== alertId));
    },
    [user]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const triggeredCount = triggeredAlerts.length;

  return (
    <AlertsContext.Provider
      value={{
        triggeredCount,
        triggeredAlerts,
        alertRules,
        isLoading,
        evaluateAlerts,
        acknowledgeAlert,
        refetch: fetchData,
      }}
    >
      {children}
    </AlertsContext.Provider>
  );
}

export function useAlerts() {
  return useContext(AlertsContext);
}
