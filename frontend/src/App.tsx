import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';

// Lazy-load pages for code splitting
import LandingPage from '@/pages/Landing';
import AuthSlidingPage from '@/pages/auth/AuthSlidingPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPassword';
import DashboardLayout from '@/layouts/DashboardLayout';
import DashboardPage from '@/pages/dashboard/Dashboard';
import SoundLibraryPage from '@/pages/dashboard/SoundLibrary';
import AddSoundPage from '@/pages/dashboard/AddSound';
import SoundDetailsPage from '@/pages/dashboard/SoundDetails';
import DetectionHistoryPage from '@/pages/dashboard/DetectionHistory';
import ActionsPage from '@/pages/dashboard/Actions';
import DesktopAgentPage from '@/pages/dashboard/DesktopAgent';
import SettingsPage from '@/pages/dashboard/Settings';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route element={<AuthSlidingPage />}>
              <Route path="/login" />
              <Route path="/register" />
            </Route>
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Protected dashboard routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="sounds" element={<SoundLibraryPage />} />
              <Route path="add-sound" element={<AddSoundPage />} />
              <Route path="sounds/:id" element={<SoundDetailsPage />} />
              <Route path="history" element={<DetectionHistoryPage />} />
              <Route path="actions" element={<ActionsPage />} />
              <Route path="agent" element={<DesktopAgentPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
