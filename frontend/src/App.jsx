import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './theme/theme';
import Background from './components/layout/Background.jsx';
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
const ChangePasswordPage = lazy(() => import('./pages/ChangePasswordPage'));

const DashboardPage = lazy(() => import('./pages/app/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/app/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/app/SettingsPage'));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminRolesPage = lazy(() => import('./pages/admin/AdminRolesPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));
const AdminLogsPage = lazy(() => import('./pages/admin/AdminLogsPage'));

const DialogExamplesPage = lazy(() => import('./pages/public/samples/DialogExamplesPage'));
const UIExamplePage = lazy(() => import('./pages/public/samples/UIExamplePage'));
const PopoverExamplePage = lazy(() => import('./pages/public/samples/PopoverExamplesPage'));
const MenuExamplePage = lazy(() => import('./pages/public/samples/MenuExamplesPage'));
const UsersTablePage = lazy(() => import('./pages/public/samples/UsersTableExamplePage'));
const BackgroundFXExamplePage = lazy(() => import('./pages/public/samples/BackgroundFXExamplePage.jsx'));
const DashboardExamplePage = lazy(() => import('./pages/public/samples/DashboardExamplePage.jsx'));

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
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* 2) Login - sin header ni footer */}
        <Route element={<GuestGuard />}>
          <Route element={<LoginLayout />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>
        </Route>

        {/* 3) Rutas autenticadas - usuarios normales */}
        <Route element={<AuthGuard />}>

          <Route element={<LoginLayout />}>
            <Route path="/change-password" element={<ChangePasswordPage />} />
          </Route>

          <Route element={<UserLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* 4) Rutas admin - usuarios con rol admin */}
          <Route element={<AdminGuard />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="roles" element={<AdminRolesPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="logs" element={<AdminLogsPage />} />
              <Route path="dialog-examples" element={<DialogExamplesPage />} />
              <Route path="ui-example" element={<UIExamplePage />} />
              <Route path="popover-example" element={<PopoverExamplePage />} />
              <Route path="menu-example" element={<MenuExamplePage />} />
              <Route path="table-example" element={<UsersTablePage />} />
              <Route path="background-fx-example" element={<BackgroundFXExamplePage />} />
              <Route path="dashboard-example" element={<DashboardExamplePage />} />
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
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ThemeProvider>
        <Background />
        <AppRoutes />
      </ThemeProvider>
    </BrowserRouter>
  );
}
