
-- Patient profiles table
CREATE TABLE patient_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  date_of_birth date,
  blood_type text DEFAULT '',
  allergies text DEFAULT '',
  chronic_conditions text DEFAULT '',
  emergency_contact text DEFAULT '',
  primary_physician text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE patient_profiles ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION can_access_patient_profile(profile_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT auth.uid() = profile_user_id;
$$;

CREATE POLICY "patient_profiles_select" ON patient_profiles
  FOR SELECT TO authenticated
  USING (can_access_patient_profile(user_id));

CREATE POLICY "patient_profiles_insert" ON patient_profiles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "patient_profiles_update" ON patient_profiles
  FOR UPDATE TO authenticated
  USING (can_access_patient_profile(user_id));

CREATE POLICY "patient_profiles_delete" ON patient_profiles
  FOR DELETE TO authenticated
  USING (can_access_patient_profile(user_id));

-- Critical alerts table
CREATE TABLE critical_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  alert_type text NOT NULL,
  severity_level text NOT NULL,
  patient_info text DEFAULT '',
  source_id uuid,
  source_table text DEFAULT '',
  description text DEFAULT '',
  acknowledged boolean NOT NULL DEFAULT false,
  acknowledged_at timestamptz,
  triggered_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE critical_alerts ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION can_access_critical_alert(alert_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT auth.uid() = alert_user_id;
$$;

CREATE POLICY "critical_alerts_select" ON critical_alerts
  FOR SELECT TO authenticated
  USING (can_access_critical_alert(user_id));

CREATE POLICY "critical_alerts_insert" ON critical_alerts
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "critical_alerts_update" ON critical_alerts
  FOR UPDATE TO authenticated
  USING (can_access_critical_alert(user_id));

-- Push subscriptions table
CREATE TABLE push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION can_access_push_subscription(sub_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT auth.uid() = sub_user_id;
$$;

CREATE POLICY "push_subscriptions_select" ON push_subscriptions
  FOR SELECT TO authenticated
  USING (can_access_push_subscription(user_id));

CREATE POLICY "push_subscriptions_insert" ON push_subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "push_subscriptions_delete" ON push_subscriptions
  FOR DELETE TO authenticated
  USING (can_access_push_subscription(user_id));

-- Enable realtime for critical_alerts
ALTER PUBLICATION supabase_realtime ADD TABLE critical_alerts;

-- Triggers using existing update_updated_at_column function
CREATE TRIGGER patient_profiles_updated_at
  BEFORE UPDATE ON patient_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER push_subscriptions_updated_at
  BEFORE UPDATE ON push_subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
