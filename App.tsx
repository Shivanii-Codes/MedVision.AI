import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import { Header } from '@/components/layouts/Header';
import { CriticalAlertBanner } from '@/components/CriticalAlertBanner';

import { routes } from './routes';

import { AuthProvider } from '@/contexts/AuthContext';
import { AlertsProvider } from '@/contexts/AlertsContext';
import { RouteGuard } from '@/components/common/RouteGuard';
import SplashScreen from '@/components/SplashScreen';
import Onboarding from '@/components/Onboarding';

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(() => {
    // Show splash on every fresh page load (not persisted)
    return true;
  });
  const [showOnboarding, setShowOnboarding] = useState(false);

  const handleSplashDone = () => {
    setShowSplash(false);
    const hasOnboarded = localStorage.getItem('mia_onboarded');
    if (!hasOnboarded) setShowOnboarding(true);
  };

  const handleOnboardingDone = () => {
    localStorage.setItem('mia_onboarded', '1');
    setShowOnboarding(false);
  };

  if (showSplash) return <SplashScreen onComplete={handleSplashDone} />;
  if (showOnboarding) return <Onboarding onComplete={handleOnboardingDone} />;

  return (
    <Router>
      <AuthProvider>
        <AlertsProvider>
        <RouteGuard>
          <IntersectObserver />
          <div className="flex flex-col min-h-screen">
            <Header />
            <CriticalAlertBanner />
            <main className="flex-grow">
              <Routes>
                {routes.map((route, index) => (
                  <Route
                    key={index}
                    path={route.path}
                    element={route.element}
                  />
                ))}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
          <Toaster />
        </RouteGuard>
        </AlertsProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;
