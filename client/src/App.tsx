import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/public/LandingPage';
import {
  StudentLoginPage,
  StudentRegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  AdminLoginPage,
} from './pages/public/AuthPages';
import { OnboardingPage } from './pages/student/OnboardingPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { PrepHubPage } from './pages/student/PrepHubPage';
import { AssessmentsPage } from './pages/student/AssessmentsPage';
import { MockInterviewPage } from './pages/student/MockInterviewPage';
import { ResumeStudioPage } from './pages/student/ResumeStudioPage';
import { RoadmapPage } from './pages/student/RoadmapPage';
import { CodingArenaPage } from './pages/student/CodingArenaPage';
import { CompanyPrepPage, JobDiscoveryPage } from './pages/student/CompaniesAndJobsPages';
import { MentorPage, ReadinessPage, ProfilePage } from './pages/student/MentorReadinessProfilePages';
import {
  AdminDashboardPage,
  AdminStudentsPage,
  AdminContentPage,
  AdminJobsPage,
  AdminReportsPage,
} from './pages/admin/AdminPages';

function ProtectedRoute({
  role,
  children,
}: {
  role: 'student' | 'admin';
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050814] text-slate-400 text-sm">
        Loading workspace...
      </div>
    );
  }
  if (!user) {
    return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<StudentLoginPage />} />
              <Route path="/register" element={<StudentRegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Onboarding */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute role="student">
                    <OnboardingPage />
                  </ProtectedRoute>
                }
              />

              {/* Student Workspace */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><StudentDashboard /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/prep"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><PrepHubPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessments"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><AssessmentsPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interviews"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><MockInterviewPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resume"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><ResumeStudioPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/roadmap"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><RoadmapPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/coding"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><CodingArenaPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/companies"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><CompanyPrepPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/jobs"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><JobDiscoveryPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mentor"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><MentorPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/readiness"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><ReadinessPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute role="student">
                    <AppShell><ProfilePage /></AppShell>
                  </ProtectedRoute>
                }
              />

              {/* Admin Workspace */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <AppShell><AdminDashboardPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/students"
                element={
                  <ProtectedRoute role="admin">
                    <AppShell><AdminStudentsPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/content"
                element={
                  <ProtectedRoute role="admin">
                    <AppShell><AdminContentPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/jobs"
                element={
                  <ProtectedRoute role="admin">
                    <AppShell><AdminJobsPage /></AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute role="admin">
                    <AppShell><AdminReportsPage /></AppShell>
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
