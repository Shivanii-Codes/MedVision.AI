
-- Alert rules table
CREATE TABLE alert_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  severity_threshold text NOT NULL CHECK (severity_threshold IN ('mild','moderate','severe','critical')),
  min_count integer NOT NULL CHECK (min_count > 0),
  time_window_days integer NOT NULL CHECK (time_window_days IN (7, 14, 30)),
  enabled boolean NOT NULL DEFAULT true,
  label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Triggered alerts table
CREATE TABLE triggered_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  alert_rule_id uuid NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
  triggered_at timestamptz NOT NULL DEFAULT now(),
  match_count integer NOT NULL,
  acknowledged boolean NOT NULL DEFAULT false,
  acknowledged_at timestamptz
);

-- Enable RLS
ALTER TABLE alert_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE triggered_alerts ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION can_manage_alert_rule(rule_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM alert_rules WHERE id = rule_id AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION can_manage_triggered_alert(ta_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM triggered_alerts WHERE id = ta_id AND user_id = auth.uid()
  );
$$;

-- RLS policies for alert_rules
CREATE POLICY "users_select_own_alert_rules" ON alert_rules
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "users_insert_own_alert_rules" ON alert_rules
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "users_update_own_alert_rules" ON alert_rules
  FOR UPDATE TO authenticated USING (can_manage_alert_rule(id));

CREATE POLICY "users_delete_own_alert_rules" ON alert_rules
  FOR DELETE TO authenticated USING (can_manage_alert_rule(id));

-- RLS policies for triggered_alerts
CREATE POLICY "users_select_own_triggered_alerts" ON triggered_alerts
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "users_insert_own_triggered_alerts" ON triggered_alerts
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "users_update_own_triggered_alerts" ON triggered_alerts
  FOR UPDATE TO authenticated USING (can_manage_triggered_alert(id));

CREATE POLICY "users_delete_own_triggered_alerts" ON triggered_alerts
  FOR DELETE TO authenticated USING (can_manage_triggered_alert(id));

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER alert_rules_updated_at
  BEFORE UPDATE ON alert_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
