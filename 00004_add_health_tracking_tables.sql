
-- Patient notes
CREATE TABLE patient_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_record_id uuid REFERENCES analysis_records(id) ON DELETE CASCADE,
  note_text text NOT NULL CHECK (char_length(note_text) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Appointments
CREATE TABLE appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_record_id uuid REFERENCES analysis_records(id) ON DELETE SET NULL,
  title text NOT NULL,
  appointment_date date NOT NULL,
  appointment_time time NOT NULL,
  doctor_name text,
  location text,
  notes text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Medications
CREATE TABLE medications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  dosage text NOT NULL,
  frequency text NOT NULL,
  start_date date NOT NULL,
  end_date date,
  instructions text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Dose records
CREATE TABLE dose_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  medication_id uuid NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  taken_at timestamptz NOT NULL DEFAULT now(),
  notes text
);

-- Symptoms
CREATE TABLE symptoms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_record_id uuid REFERENCES analysis_records(id) ON DELETE SET NULL,
  description text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('mild','moderate','severe','critical')),
  symptom_date date NOT NULL DEFAULT CURRENT_DATE,
  body_area text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Image annotations
CREATE TABLE image_annotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_record_id uuid NOT NULL REFERENCES analysis_records(id) ON DELETE CASCADE,
  annotations jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, analysis_record_id)
);

-- EMR integration config
CREATE TABLE emr_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  endpoint_url text,
  api_key_hint text,
  system_name text,
  connection_status text NOT NULL DEFAULT 'disconnected' CHECK (connection_status IN ('connected','disconnected','error')),
  last_tested_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Saved reports table
CREATE TABLE saved_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_record_id uuid REFERENCES analysis_records(id) ON DELETE SET NULL,
  title text NOT NULL,
  condition_type text,
  report_type text NOT NULL DEFAULT 'analysis' CHECK (report_type IN ('analysis','stats')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE dose_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE symptoms ENABLE ROW LEVEL SECURITY;
ALTER TABLE image_annotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE emr_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_reports ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION own_patient_note(note_id uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM patient_notes WHERE id = note_id AND user_id = auth.uid()); $$;
CREATE OR REPLACE FUNCTION own_appointment(appt_id uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM appointments WHERE id = appt_id AND user_id = auth.uid()); $$;
CREATE OR REPLACE FUNCTION own_medication(med_id uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM medications WHERE id = med_id AND user_id = auth.uid()); $$;
CREATE OR REPLACE FUNCTION own_dose_record(dr_id uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM dose_records WHERE id = dr_id AND user_id = auth.uid()); $$;
CREATE OR REPLACE FUNCTION own_symptom(sym_id uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM symptoms WHERE id = sym_id AND user_id = auth.uid()); $$;
CREATE OR REPLACE FUNCTION own_annotation(ann_id uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM image_annotations WHERE id = ann_id AND user_id = auth.uid()); $$;
CREATE OR REPLACE FUNCTION own_saved_report(rep_id uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT EXISTS(SELECT 1 FROM saved_reports WHERE id = rep_id AND user_id = auth.uid()); $$;

-- RLS policies — patient_notes
CREATE POLICY "select_own_notes" ON patient_notes FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_notes" ON patient_notes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "update_own_notes" ON patient_notes FOR UPDATE TO authenticated USING (own_patient_note(id));
CREATE POLICY "delete_own_notes" ON patient_notes FOR DELETE TO authenticated USING (own_patient_note(id));

-- RLS policies — appointments
CREATE POLICY "select_own_appointments" ON appointments FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_appointments" ON appointments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "update_own_appointments" ON appointments FOR UPDATE TO authenticated USING (own_appointment(id));
CREATE POLICY "delete_own_appointments" ON appointments FOR DELETE TO authenticated USING (own_appointment(id));

-- RLS policies — medications
CREATE POLICY "select_own_medications" ON medications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_medications" ON medications FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "update_own_medications" ON medications FOR UPDATE TO authenticated USING (own_medication(id));
CREATE POLICY "delete_own_medications" ON medications FOR DELETE TO authenticated USING (own_medication(id));

-- RLS policies — dose_records
CREATE POLICY "select_own_dose_records" ON dose_records FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_dose_records" ON dose_records FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete_own_dose_records" ON dose_records FOR DELETE TO authenticated USING (own_dose_record(id));

-- RLS policies — symptoms
CREATE POLICY "select_own_symptoms" ON symptoms FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_symptoms" ON symptoms FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "update_own_symptoms" ON symptoms FOR UPDATE TO authenticated USING (own_symptom(id));
CREATE POLICY "delete_own_symptoms" ON symptoms FOR DELETE TO authenticated USING (own_symptom(id));

-- RLS policies — image_annotations
CREATE POLICY "select_own_annotations" ON image_annotations FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_annotations" ON image_annotations FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "update_own_annotations" ON image_annotations FOR UPDATE TO authenticated USING (own_annotation(id));
CREATE POLICY "delete_own_annotations" ON image_annotations FOR DELETE TO authenticated USING (own_annotation(id));

-- RLS policies — emr_config
CREATE POLICY "select_own_emr_config" ON emr_config FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_emr_config" ON emr_config FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "update_own_emr_config" ON emr_config FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "delete_own_emr_config" ON emr_config FOR DELETE TO authenticated USING (user_id = auth.uid());

-- RLS policies — saved_reports
CREATE POLICY "select_own_saved_reports" ON saved_reports FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "insert_own_saved_reports" ON saved_reports FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete_own_saved_reports" ON saved_reports FOR DELETE TO authenticated USING (own_saved_report(id));

-- updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER patient_notes_updated_at BEFORE UPDATE ON patient_notes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER appointments_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER medications_updated_at BEFORE UPDATE ON medications FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER symptoms_updated_at BEFORE UPDATE ON symptoms FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER image_annotations_updated_at BEFORE UPDATE ON image_annotations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER emr_config_updated_at BEFORE UPDATE ON emr_config FOR EACH ROW EXECUTE FUNCTION update_updated_at();
