import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { LanguageProvider } from './context/LanguageContext';
import { PublicLayout } from './layouts/PublicLayout';
import { CustomerDashboardLayout } from './layouts/CustomerDashboardLayout';
import { AdminDashboardLayout } from './layouts/AdminDashboardLayout';

// Public Pages
import { HomePage } from './pages/HomePage';
import { AboutUsPage } from './pages/AboutUsPage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { ConstructionPage } from './pages/ConstructionPage';
import { OurProjectsPage } from './pages/OurProjectsPage';
import { LoanAssistancePage } from './pages/LoanAssistancePage';
import { KhbAssistancePage } from './pages/KhbAssistancePage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { MyEnquiriesPage } from './pages/MyEnquiriesPage';

import { RequireAuth } from './components/common/RequireAuth';

// Dashboard Pages
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SettingsProvider>
          <LanguageProvider>
            <BrowserRouter>
              <Routes>
            {/* Public Layout Routes - All pages navigatable without login */}
            <Route element={<PublicLayout />}>
              {/* 1. Home */}
              <Route path="/" element={<HomePage />} />

              {/* 2. Real Estate */}
              <Route path="/real-estate" element={<PropertiesPage />} />
              <Route path="/properties" element={<PropertiesPage />} />
              <Route path="/properties/:id" element={<PropertyDetailPage />} />

              {/* 3. Construction */}
              <Route path="/construction" element={<ConstructionPage />} />

              {/* 4. Our Projects */}
              <Route path="/our-projects" element={<OurProjectsPage />} />
              <Route path="/projects" element={<OurProjectsPage />} />

              {/* 5. KHB Property Services - Update*/}
              <Route path="/khb-property-services" element={<KhbAssistancePage />} />
              <Route path="/khbassistance" element={<KhbAssistancePage />} />
            
              {/* 6. Loans Made Easy */}
              <Route path="/loans-made-easy" element={<LoanAssistancePage />} />
              <Route path="/loans" element={<LoanAssistancePage />} />

              {/* 7. Contact Us */}
              <Route path="/contact" element={<ContactPage />} />

              {/* Protected Customer Flow Route */}
              <Route
                path="/my-enquiries"
                element={
                  <RequireAuth allowedRoles={['customer', 'admin']}>
                    <MyEnquiriesPage />
                  </RequireAuth>
                }
              />
              <Route path="/about" element={<AboutUsPage />} />
              <Route path="/about-us" element={<AboutUsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Customer Dashboard Routes (Protected) */}
            <Route
              path="/dashboard"
              element={
                <RequireAuth allowedRoles={['customer', 'admin']}>
                  <CustomerDashboardLayout />
                </RequireAuth>
              }
            >
              <Route index element={<CustomerDashboardPage />} />
              <Route path="properties" element={<CustomerDashboardPage />} />
              <Route path="enquiries" element={<CustomerDashboardPage />} />
              <Route path="notifications" element={<CustomerDashboardPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>

            {/* Admin Isolated Login */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Admin Console Protected Routes (Strict Admin-Only Guard) */}
            <Route
              path="/admin"
              element={
                <RequireAuth allowedRoles={['admin']} redirectTo="/admin/login">
                  <AdminDashboardLayout />
                </RequireAuth>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="enquiries" element={<AdminDashboardPage />} />
              <Route path="users" element={<AdminDashboardPage />} />
              <Route path="settings" element={<AdminDashboardPage />} />
              <Route path="audit" element={<AdminDashboardPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
          </LanguageProvider>
        </SettingsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
