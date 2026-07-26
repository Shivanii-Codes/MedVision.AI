
-- Vitals tracking table
CREATE TABLE vitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Blood pressure
  bp_systolic integer,
  bp_diastolic integer,
  -- Scalar vitals
  heart_rate integer,
  spo2 numeric(5,2),
  temperature numeric(5,2),
  respiratory_rate integer,
  weight numeric(6,2),
  -- Status per reading (computed at insert time based on thresholds)
  status text NOT NULL DEFAULT 'normal' CHECK (status IN ('normal','moderate','critical')),
  notes text,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE vitals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own vitals"
  ON vitals FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

ALTER PUBLICATION supabase_realtime ADD TABLE vitals;
