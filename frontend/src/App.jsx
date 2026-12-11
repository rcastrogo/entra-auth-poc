import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './theme/theme';
import { GuestGuard, AuthGuard, AdminGuard } from './routes/guards';

import PublicLayout from './layouts/PublicLayout';
import LoginLayout from './layouts/LoginLayout';
import UserLayout from './layouts/UserLayout';
import AdminLayout from './layouts/AdminLayout';


import { LoadingPage } from './pages/LoadingPage';


// Lazy load pages
const HomePage = lazy(() => import('./pages/public/HomePage'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const FeaturesPage = lazy(() => import('./pages/public/FeaturesPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));

const LoginPage = lazy(() => import('./pages/Login'));

const DashboardPage = lazy(() => import('./pages/app/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/app/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/app/SettingsPage'));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));
const AdminLogsPage = lazy(() => import('./pages/admin/AdminLogsPage'));

function AppRoutes() {
  return (
    <Suspense fallback={<LoadingPage />}>
      <Routes>
        {/* 1) Rutas públicas */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* 2) Login - sin header ni footer */}
        <Route element={<GuestGuard />}>
          <Route element={<LoginLayout />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>
        </Route>

        {/* 3) Rutas autenticadas - usuarios normales */}
        <Route element={<AuthGuard />}>

          <Route element={<UserLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* 4) Rutas admin - usuarios con rol admin */}
          <Route element={<AdminGuard />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="logs" element={<AdminLogsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider>
          <div className="bg" aria-hidden="true" />
          <div className="bgGrain" aria-hidden="true" />
          <AppRoutes />
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
