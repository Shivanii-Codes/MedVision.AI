import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResultsPage from './pages/ResultsPage';
import HistoryPage from './pages/HistoryPage';
import ComparisonPage from './pages/ComparisonPage';
import StatsDashboardPage from './pages/StatsDashboardPage';
import AlertsPage from './pages/AlertsPage';
import AlertSettingsPage from './pages/AlertSettingsPage';
import ImageGalleryPage from './pages/ImageGalleryPage';
import ReportManagementPage from './pages/ReportManagementPage';
import AppointmentsPage from './pages/AppointmentsPage';
import MedicationsPage from './pages/MedicationsPage';
import SymptomsPage from './pages/SymptomsPage';
import DataBackupPage from './pages/DataBackupPage';
import EMRIntegrationPage from './pages/EMRIntegrationPage';
import PatientProfilePage from './pages/PatientProfilePage';
import CriticalAlertsDashboard from './pages/CriticalAlertsDashboard';
import VitalsTrackingPage from './pages/VitalsTrackingPage';
import ViewerPage from './pages/ViewerPage';
import LesionTrackingPage from './pages/LesionTrackingPage';
import SegmentationPage from './pages/SegmentationPage';
import ConsultationPage from './pages/ConsultationPage';
import SmartReportPage from './pages/SmartReportPage';
import type { ReactNode } from 'react';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  /** Accessible without login. Routes without this flag require authentication. Has no effect when RouteGuard is not in use. */
  public?: boolean;
}

export const routes: RouteConfig[] = [
  { name: 'Home', path: '/', element: <HomePage /> },
  { name: 'Login', path: '/login', element: <LoginPage />, public: true },
  { name: 'Register', path: '/register', element: <RegisterPage />, public: true },
  { name: 'Results', path: '/results', element: <ResultsPage /> },
  { name: 'History', path: '/history', element: <HistoryPage /> },
  { name: 'Comparison', path: '/compare', element: <ComparisonPage /> },
  { name: 'Statistics', path: '/stats', element: <StatsDashboardPage /> },
  { name: 'Alerts', path: '/alerts', element: <AlertsPage /> },
  { name: 'Alert Settings', path: '/alert-settings', element: <AlertSettingsPage /> },
  { name: 'Image Gallery', path: '/gallery', element: <ImageGalleryPage /> },
  { name: 'Reports', path: '/reports', element: <ReportManagementPage /> },
  { name: 'Smart Report', path: '/reports/generate', element: <SmartReportPage /> },
  { name: 'Appointments', path: '/appointments', element: <AppointmentsPage /> },
  { name: 'Medications', path: '/medications', element: <MedicationsPage /> },
  { name: 'Symptoms', path: '/symptoms', element: <SymptomsPage /> },
  { name: 'Data Backup', path: '/backup', element: <DataBackupPage /> },
  { name: 'EMR Integration', path: '/emr', element: <EMRIntegrationPage /> },
  { name: 'Patient Profile', path: '/patient-profile', element: <PatientProfilePage /> },
  { name: 'Critical Alerts', path: '/critical-alerts', element: <CriticalAlertsDashboard /> },
  { name: 'Vitals', path: '/vitals', element: <VitalsTrackingPage /> },
  { name: '3D Viewer', path: '/viewer', element: <ViewerPage /> },
  { name: 'Lesion Tracking', path: '/lesion-tracking', element: <LesionTrackingPage /> },
  { name: 'Segmentation', path: '/segmentation', element: <SegmentationPage /> },
  { name: 'Consultation', path: '/consultation', element: <ConsultationPage /> },
];
