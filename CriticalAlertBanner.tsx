import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { ShieldAlert, X } from 'lucide-react';
import type { CriticalAlert } from '@/types/types';

/**
 * Sticky banner shown at the top of a page when there are unacknowledged critical alerts.
 * Dismissing hides it for the session (doesn't acknowledge in DB).
 */
export function CriticalAlertBanner() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<CriticalAlert[]>([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchAlerts();

    // Realtime subscription
    const channel = supabase
      .channel('critical-alerts-banner')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'critical_alerts', filter: `user_id=eq.${user.id}` },
        () => { fetchAlerts(); setDismissed(false); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  async function fetchAlerts() {
    if (!user) return;
    const { data } = await supabase
      .from('critical_alerts')
      .select('*')
      .eq('user_id', user.id)
      .eq('acknowledged', false)
      .order('triggered_at', { ascending: false })
      .limit(5);
    setAlerts((data as CriticalAlert[]) ?? []);
  }

  if (!user || dismissed || alerts.length === 0) return null;

  const latest = alerts[0];

  return (
    <div className="w-full bg-destructive/10 border-b border-destructive/30 px-4 py-2.5">
      <div className="container mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldAlert className="h-4 w-4 text-destructive shrink-0" />
          <p className="text-sm font-medium text-destructive truncate">
            {alerts.length > 1
              ? `${alerts.length} critical health alerts require attention`
              : latest.description}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button asChild size="sm" variant="outline" className="h-7 text-xs border-destructive/40 text-destructive hover:bg-destructive/10">
            <Link to="/critical-alerts">View Alerts</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:bg-destructive/10"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss banner"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
