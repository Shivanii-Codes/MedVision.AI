-- Create image type enum
CREATE TYPE public.image_type AS ENUM ('xray', 'ct', 'mri', 'ultrasound');

-- Create severity enum
CREATE TYPE public.severity_level AS ENUM ('normal', 'mild', 'moderate', 'severe', 'critical');

-- Create analysis records table
CREATE TABLE public.analysis_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  image_type public.image_type NOT NULL,
  detection_results jsonb NOT NULL,
  severity public.severity_level NOT NULL,
  recommendations text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.analysis_records ENABLE ROW LEVEL SECURITY;

-- Analysis records policies
CREATE POLICY "Admins can view all records" ON public.analysis_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own records" ON public.analysis_records
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own records" ON public.analysis_records
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX idx_analysis_records_user_id ON public.analysis_records(user_id);
CREATE INDEX idx_analysis_records_created_at ON public.analysis_records(created_at DESC);

-- Create storage bucket for medical images
INSERT INTO storage.buckets (id, name, public)
VALUES ('medical-images', 'medical-images', true);

-- Storage policies for medical images
CREATE POLICY "Users can upload their own images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'medical-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can view images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'medical-images');