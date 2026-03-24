import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from './lib/queryClient';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { ModeratorRoute } from './components/layout/ModeratorRoute';
import { AdminRoute } from './components/layout/AdminRoute';
import { HomePage } from './pages/HomePage';
import { CategoryPage } from './pages/CategoryPage';
import { ThreadPage } from './pages/ThreadPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ResendVerificationPage } from './pages/ResendVerificationPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ReportsPage } from './pages/moderation/ReportsPage';
import { BanPage } from './pages/moderation/BanPage';
import { ReportDetailsPage } from './pages/moderation/ReportDetailsPage';
import { CategoriesAdminPage } from './pages/admin/CategoriesAdminPage';
import { RolesAdminPage } from './pages/admin/RolesAdminPage';
import { AccountPage } from './pages/AccountPage';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/resend-verification" element={<ResendVerificationPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/c/:slug" element={<CategoryPage />} />
            <Route path="/t/:id" element={<ThreadPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/account" element={<AccountPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />

              <Route element={<ModeratorRoute />}>
                <Route path="/moderation/reports" element={<ReportsPage />} />
                <Route path="/moderation/reports/:id" element={<ReportDetailsPage />} />
              </Route>

              <Route element={<AdminRoute />}>
                <Route path="/admin/categories" element={<CategoriesAdminPage />} />
                <Route path="/admin/roles" element={<RolesAdminPage />} />
                <Route path="/moderation/users/:id/ban" element={<BanPage />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster />
    </QueryClientProvider>
  </React.StrictMode>,
);
