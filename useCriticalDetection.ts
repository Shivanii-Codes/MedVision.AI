import { useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { usePushNotifications } from './usePushNotifications';
import type { CriticalAlertType, SeverityLevel } from '@/types/types';

interface LogCriticalParams {
  alertType: CriticalAlertType;
  severityLevel: SeverityLevel;
  description: string;
  sourceId?: string;
  sourceTable?: string;
  patientInfo?: string;
}

/**
 * Hook to log a critical health event to Supabase + send a local push notification.
 * Call this whenever analysis or symptom severity is 'critical' or 'severe'.
 */
export function useCriticalDetection() {
  const { user } = useAuth();
  const { sendLocalNotification, permission } = usePushNotifications();

  const logCritical = useCallback(
    async ({
      alertType,
      severityLevel,
      description,
      sourceId,
      sourceTable = '',
      patientInfo = '',
    }: LogCriticalParams) => {
      if (!user) return;

      // Persist to DB
      await supabase.from('critical_alerts').insert({
        user_id: user.id,
        alert_type: alertType,
        severity_level: severityLevel,
        description,
        source_id: sourceId ?? null,
        source_table: sourceTable,
        patient_info: patientInfo,
        acknowledged: false,
      });

      // Fire local push notification if permission granted
      if (permission === 'granted') {
        const titleMap: Record<CriticalAlertType, string> = {
          analysis_critical: '⚠️ Critical Analysis Result',
          symptom_critical: '⚠️ Critical Symptom Logged',
          vitals_threshold: '⚠️ Vitals Threshold Exceeded',
        };
        sendLocalNotification(titleMap[alertType], description);
      }
    },
    [user, permission, sendLocalNotification]
  );

  return { logCritical };
}
