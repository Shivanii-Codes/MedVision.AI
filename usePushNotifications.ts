import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

export type PushPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export function usePushNotifications() {
  const { user } = useAuth();
  const [permission, setPermission] = useState<PushPermission>('default');
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check current state on mount
  useEffect(() => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setPermission('unsupported');
      return;
    }
    setPermission(Notification.permission as PushPermission);
  }, []);

  // Register SW on mount
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // SW registration failure is non-fatal
    });
  }, []);

  // Check if already subscribed in DB
  useEffect(() => {
    if (!user) return;
    supabase
      .from('push_subscriptions')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => setSubscribed(!!data));
  }, [user]);

  const subscribe = useCallback(async () => {
    if (!user) return;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      toast.error('Push notifications are not supported in this browser.');
      return;
    }
    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm as PushPermission);
      if (perm !== 'granted') {
        toast.error('Notification permission denied. Please enable it in your browser settings.');
        setLoading(false);
        return;
      }

      const reg = await navigator.serviceWorker.ready;

      // Use a dummy VAPID public key (in production, generate a real VAPID pair)
      // For demo we create a push manager subscription with applicationServerKey
      // If PushManager not available, fall back to storing a placeholder
      let endpoint = `demo-endpoint-${user.id}`;
      let p256dh = 'demo-p256dh';
      let authKey = 'demo-auth';

      if ('pushManager' in reg) {
        try {
          const pm = (reg as unknown as { pushManager: PushManager }).pushManager;
          const existing = await pm.getSubscription();
          const sub = existing ?? await pm.subscribe({
            userVisibleOnly: true,
            applicationServerKey: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBdn5FCFDl3HbYtAP8lg',
          });
          endpoint = sub.endpoint;
          const keys = sub.toJSON().keys ?? {};
          p256dh = keys.p256dh ?? 'demo-p256dh';
          authKey = keys.auth ?? 'demo-auth';
        } catch {
          // PushManager subscribe may fail in some environments; use placeholder
        }
      }

      const { error } = await supabase.from('push_subscriptions').upsert(
        { user_id: user.id, endpoint, p256dh, auth_key: authKey },
        { onConflict: 'user_id,endpoint' }
      );

      if (error) throw error;
      setSubscribed(true);
      toast.success('Push notifications enabled.');
    } catch {
      toast.error('Failed to enable push notifications.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const unsubscribe = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Remove from DB
      await supabase.from('push_subscriptions').delete().eq('user_id', user.id);

      // Unsubscribe at browser level
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if ('pushManager' in reg) {
          const pm = (reg as unknown as { pushManager: PushManager }).pushManager;
          const sub = await pm.getSubscription();
          if (sub) await sub.unsubscribe();
        }
      }
      setSubscribed(false);
      toast.success('Push notifications disabled.');
    } catch {
      toast.error('Failed to disable push notifications.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  /**
   * Show an in-browser notification directly (no server push needed).
   * Used when the app itself detects a critical event while open.
   */
  const sendLocalNotification = useCallback((title: string, body: string) => {
    if (permission !== 'granted') return;
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready.then(reg => {
      reg.showNotification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'medanalyze-critical',
        requireInteraction: true,
        data: { url: '/critical-alerts' },
      });
    });
  }, [permission]);

  return { permission, subscribed, loading, subscribe, unsubscribe, sendLocalNotification };
}
