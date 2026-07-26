export type ImageType = 'xray' | 'ct' | 'mri' | 'ultrasound';

export type SeverityLevel = 'normal' | 'mild' | 'moderate' | 'severe' | 'critical';

export type SeverityThreshold = 'mild' | 'moderate' | 'severe' | 'critical';

export type UserRole = 'user' | 'admin';

export interface AlertRule {
  id: string;
  user_id: string;
  severity_threshold: SeverityThreshold;
  min_count: number;
  time_window_days: 7 | 14 | 30;
  enabled: boolean;
  label: string | null;
  created_at: string;
  updated_at: string;
}

export interface TriggeredAlert {
  id: string;
  user_id: string;
  alert_rule_id: string;
  triggered_at: string;
  match_count: number;
  acknowledged: boolean;
  acknowledged_at: string | null;
  alert_rules?: AlertRule;
}

export interface Profile {
  id: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface AnalysisRecord {
  id: string;
  user_id: string;
  image_url: string;
  image_type: ImageType;
  detection_results: {
    findings: string[];
    conditions: string[];
  };
  severity: SeverityLevel;
  recommendations: string;
  created_at: string;
}

export interface AnalysisResult {
  detectionResults: {
    findings: string[];
    conditions: string[];
  };
  severity: string;
  recommendations: string;
}

// Patient Notes
export interface PatientNote {
  id: string;
  user_id: string;
  analysis_record_id: string | null;
  note_text: string;
  created_at: string;
  updated_at: string;
}

// Appointments
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  user_id: string;
  analysis_record_id: string | null;
  title: string;
  appointment_date: string;
  appointment_time: string;
  doctor_name: string | null;
  location: string | null;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

// Medications
export interface Medication {
  id: string;
  user_id: string;
  name: string;
  dosage: string;
  frequency: string;
  start_date: string;
  end_date: string | null;
  instructions: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DoseRecord {
  id: string;
  user_id: string;
  medication_id: string;
  taken_at: string;
  notes: string | null;
}

// Symptoms
export interface Symptom {
  id: string;
  user_id: string;
  analysis_record_id: string | null;
  description: string;
  severity: SeverityThreshold;
  symptom_date: string;
  body_area: string | null;
  created_at: string;
  updated_at: string;
}

// Image annotations
export interface AnnotationShape {
  id: string;
  type: 'rect' | 'circle' | 'arrow' | 'text';
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  label: string;
  color: string;
}

export interface ImageAnnotation {
  id: string;
  user_id: string;
  analysis_record_id: string;
  annotations: AnnotationShape[];
  created_at: string;
  updated_at: string;
}

// EMR Integration
export interface EMRConfig {
  id: string;
  user_id: string;
  endpoint_url: string | null;
  api_key_hint: string | null;
  system_name: string | null;
  connection_status: 'connected' | 'disconnected' | 'error';
  last_tested_at: string | null;
  created_at: string;
  updated_at: string;
}

// Saved Reports
export interface SavedReport {
  id: string;
  user_id: string;
  analysis_record_id: string | null;
  title: string;
  condition_type: string | null;
  report_type: 'analysis' | 'stats';
  notes: string | null;
  created_at: string;
}

// Patient Profile
export interface PatientProfile {
  id: string;
  user_id: string;
  full_name: string;
  date_of_birth: string | null;
  blood_type: string;
  allergies: string;
  chronic_conditions: string;
  emergency_contact: string;
  primary_physician: string;
  created_at: string;
  updated_at: string;
}

// Critical Alert
export type CriticalAlertType = 'analysis_critical' | 'symptom_critical' | 'vitals_threshold';

export interface CriticalAlert {
  id: string;
  user_id: string;
  alert_type: CriticalAlertType;
  severity_level: SeverityLevel;
  patient_info: string;
  source_id: string | null;
  source_table: string;
  description: string;
  acknowledged: boolean;
  acknowledged_at: string | null;
  triggered_at: string;
  created_at: string;
}

// Push subscription
export interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth_key: string;
  created_at: string;
  updated_at: string;
}

// Vitals
export type VitalStatus = 'normal' | 'moderate' | 'critical';

export interface VitalReading {
  id: string;
  user_id: string;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  heart_rate: number | null;
  spo2: number | null;
  temperature: number | null;
  respiratory_rate: number | null;
  weight: number | null;
  status: VitalStatus;
  notes: string;
  recorded_at: string;
  created_at: string;
}

