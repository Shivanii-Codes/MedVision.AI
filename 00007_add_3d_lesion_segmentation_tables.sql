
-- 3D Volumetric scan data
CREATE TABLE scan_volumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_record_id text,
  title text NOT NULL DEFAULT 'Untitled Scan',
  modality text NOT NULL DEFAULT 'CT' CHECK (modality IN ('CT','MRI','PET','SPECT')),
  slice_count integer NOT NULL DEFAULT 0,
  slices jsonb NOT NULL DEFAULT '[]',
  heatmap_data jsonb NOT NULL DEFAULT '{}',
  volumetric_data jsonb NOT NULL DEFAULT '{}',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE scan_volumes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own scan_volumes"
  ON scan_volumes FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Lesion tracking sessions
CREATE TABLE lesion_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesion_id text NOT NULL,
  lesion_label text NOT NULL DEFAULT 'Lesion',
  anatomical_location text,
  modality text NOT NULL DEFAULT 'CT' CHECK (modality IN ('CT','MRI','PET','SPECT')),
  scan_date date NOT NULL DEFAULT CURRENT_DATE,
  size_mm numeric(8,2),
  volume_mm3 numeric(10,2),
  density_hu numeric(8,2),
  change_pct numeric(8,2),
  scan_image_url text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE lesion_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own lesion_sessions"
  ON lesion_sessions FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
ALTER PUBLICATION supabase_realtime ADD TABLE lesion_sessions;

-- Interactive segmentation annotations
CREATE TABLE segmentations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_record_id text,
  scan_image_url text,
  annotations jsonb NOT NULL DEFAULT '[]',
  ai_refinement jsonb NOT NULL DEFAULT '{}',
  label text,
  tool_used text DEFAULT 'point' CHECK (tool_used IN ('point','scribble','mixed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE segmentations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own segmentations"
  ON segmentations FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
