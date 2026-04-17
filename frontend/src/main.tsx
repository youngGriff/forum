import React, { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from './lib/queryClient';
import { lazyNamed } from './lib/lazy';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { ModeratorRoute } from './components/layout/ModeratorRoute';
import { AdminRoute } from './components/layout/AdminRoute';
import './index.css';

const HomePage = lazyNamed(() => import('./pages/HomePage'), 'HomePage');
const SearchPage = lazyNamed(() => import('./pages/SearchPage'), 'SearchPage');
const PublicUserProfilePage = lazyNamed(
  () => import('./pages/PublicUserProfilePage'),
  'PublicUserProfilePage',
);
const PublicUserActivityPage = lazyNamed(
  () => import('./pages/PublicUserActivityPage'),
  'PublicUserActivityPage',
);
const CategoryPage = lazyNamed(() => import('./pages/CategoryPage'), 'CategoryPage');
const ThreadPage = lazyNamed(() => import('./pages/ThreadPage'), 'ThreadPage');
const LoginPage = lazyNamed(() => import('./pages/LoginPage'), 'LoginPage');
const RegisterPage = lazyNamed(() => import('./pages/RegisterPage'), 'RegisterPage');
const VerifyEmailPage = lazyNamed(() => import('./pages/VerifyEmailPage'), 'VerifyEmailPage');
const ForgotPasswordPage = lazyNamed(
  () => import('./pages/ForgotPasswordPage'),
  'ForgotPasswordPage',
);
const ResetPasswordPage = lazyNamed(() => import('./pages/ResetPasswordPage'), 'ResetPasswordPage');
const ResendVerificationPage = lazyNamed(
  () => import('./pages/ResendVerificationPage'),
  'ResendVerificationPage',
);
const NotificationsPage = lazyNamed(() => import('./pages/NotificationsPage'), 'NotificationsPage');
const ReportsPage = lazyNamed(() => import('./pages/moderation/ReportsPage'), 'ReportsPage');
const ModerationAuditPage = lazyNamed(
  () => import('./pages/moderation/ModerationAuditPage'),
  'ModerationAuditPage',
);
const BanPage = lazyNamed(() => import('./pages/moderation/BanPage'), 'BanPage');
const ReportDetailsPage = lazyNamed(
  () => import('./pages/moderation/ReportDetailsPage'),
  'ReportDetailsPage',
);
const CategoriesAdminPage = lazyNamed(
  () => import('./pages/admin/CategoriesAdminPage'),
  'CategoriesAdminPage',
);
const RolesAdminPage = lazyNamed(() => import('./pages/admin/RolesAdminPage'), 'RolesAdminPage');
const AccountPage = lazyNamed(() => import('./pages/AccountPage'), 'AccountPage');
const SavedPostsPage = lazyNamed(() => import('./pages/SavedPostsPage'), 'SavedPostsPage');

const RouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#0f1014] text-white/70">
    Loading...
  </div>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/resend-verification" element={<ResendVerificationPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/u/:username" element={<PublicUserProfilePage />} />
              <Route path="/u/:username/activity" element={<PublicUserActivityPage />} />
              <Route path="/c/:slug" element={<CategoryPage />} />
              <Route path="/t/:id" element={<ThreadPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/account" element={<AccountPage />} />
                <Route path="/saved-posts" element={<SavedPostsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />

                <Route element={<ModeratorRoute />}>
                  <Route path="/moderation/reports" element={<ReportsPage />} />
                  <Route path="/moderation/reports/:id" element={<ReportDetailsPage />} />
                  <Route path="/moderation/audit" element={<ModerationAuditPage />} />
                </Route>

                <Route element={<AdminRoute />}>
                  <Route path="/admin/categories" element={<CategoriesAdminPage />} />
                  <Route path="/admin/roles" element={<RolesAdminPage />} />
                  <Route path="/moderation/users/:id/ban" element={<BanPage />} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster />
    </QueryClientProvider>
  </React.StrictMode>,
);
