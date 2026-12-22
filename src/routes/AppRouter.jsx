import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import Loader from '@/components/ui/Loader';
import usePermission from '@/hooks/usePermission';
import useAuth from '@/hooks/useAuth';

const DashboardHome = lazy(() => import('@/pages/DashboardHome'));
const PharmacyDashboard = lazy(() => import('@/pages/PharmacyDashboard'));
const UsersPage = lazy(() => import('@/pages/UsersPage'));
const PatientsPage = lazy(() => import('@/pages/PatientsPage'));
const AppointmentsPage = lazy(() => import('@/pages/AppointmentsPage'));
const SchedulesPage = lazy(() => import('@/pages/SchedulesPage'));
const ConsultationsPage = lazy(() => import('@/pages/ConsultationsPage'));
const ProceduresPage = lazy(() => import('@/pages/ProceduresPage'));
const MedicinesPage = lazy(() => import('@/pages/MedicinesPage'));
const InventoryPage = lazy(() => import('@/pages/InventoryPage'));
const SuppliersPage = lazy(() => import('@/pages/SuppliersPage'));
const PurchasesPage = lazy(() => import('@/pages/PurchasesPage'));
const BillingPage = lazy(() => import('@/pages/BillingPage'));
const PrescriptionsPage = lazy(() => import('@/pages/PrescriptionsPage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const AccessControlPage = lazy(() => import('@/pages/AccessControlPage'));
const DepartmentsPage = lazy(() => import('@/pages/DepartmentsPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const Unauthorized = lazy(() => import('@/pages/Unauthorized'));
const NotFound = lazy(() => import('@/pages/NotFound'));

/**
 * Dashboard index: pharmacists get the pharmacy dashboard (stock, expiry, medicine sales);
 * other users with dashboard.view get the analytics dashboard;
 * everyone else gets a minimal welcome (avoids an /unauthorized loop after login).
 */
const DashboardIndex = () => {
  const { hasPermission, hasAnyPermission } = usePermission();
  const { user, role } = useAuth();
  if (role === 'Pharmacist' && hasAnyPermission(['inventory.view', 'medicines.view'])) return <PharmacyDashboard />;
  if (hasPermission('dashboard.view')) return <DashboardHome />;
  return (
    <div className="py-10 text-center space-y-2">
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
        Welcome{user?.name ? `, ${user.name}` : ''}
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Use the sidebar to open the modules available to your role.
      </p>
    </div>
  );
};

export const AppRouter = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={<Loader fullPage label="Loading Cosmoplanet Aesthetics..." />}>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Protected Application Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardIndex />} />
              <Route path="profile" element={<ProfilePage />} />
              {/* Every signed-in user sees the notifications addressed to them */}
              <Route path="notifications" element={<NotificationsPage />} />

              {/* Permission Guarded Routes */}
              <Route
                path="pharmacy"
                element={
                  <ProtectedRoute permission="inventory.view">
                    <PharmacyDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="patients"
                element={
                  <ProtectedRoute permission="patients.view">
                    <PatientsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="appointments"
                element={
                  <ProtectedRoute permission="appointments.view">
                    <AppointmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="schedules"
                element={
                  <ProtectedRoute permission={['appointments.view', 'consultations.view', 'users.view', 'schedules.manage', 'schedules.leave']}>
                    <SchedulesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="consultations"
                element={
                  <ProtectedRoute permission="consultations.view">
                    <ConsultationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="procedures"
                element={
                  <ProtectedRoute permission="procedures.view">
                    <ProceduresPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="prescriptions"
                element={
                  <ProtectedRoute permission="prescriptions.dispense">
                    <PrescriptionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="billing"
                element={
                  <ProtectedRoute permission="billing.view">
                    <BillingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="medicines"
                element={
                  <ProtectedRoute permission="medicines.view">
                    <MedicinesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="inventory"
                element={
                  <ProtectedRoute permission="inventory.view">
                    <InventoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="purchases"
                element={
                  <ProtectedRoute permission="purchases.view">
                    <PurchasesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="suppliers"
                element={
                  <ProtectedRoute permission="suppliers.view">
                    <SuppliersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="reports"
                element={
                  <ProtectedRoute permission="reports.view">
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="users"
                element={
                  <ProtectedRoute permission="users.view">
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="departments"
                element={
                  <ProtectedRoute permission="departments.manage">
                    <DepartmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="access-control"
                element={
                  <ProtectedRoute permission="roles.manage">
                    <AccessControlPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="settings"
                element={
                  <ProtectedRoute permission={['settings.view', 'settings.manage']}>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default AppRouter;
