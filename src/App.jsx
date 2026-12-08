import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { AuthLoadingScreen, ProtectedRoute, GuestOnlyRoute } from '@/components/auth/RouteGuards';
import ScrollToTop from '@/components/ui/ScrollToTop';
import AppLayout from '@/components/ui/AppLayout';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import AuthCallback from '@/pages/AuthCallback';
import Mfa from '@/pages/Mfa';
import Home from '@/pages/Home';
import Catalog from '@/pages/Catalog';
import Booking from '@/pages/Booking';
import Ticket from '@/pages/Ticket';
import Profile from '@/pages/Profile';
import Admin from '@/pages/Admin';

const AuthenticatedApp = () => {
    const { isAuthenticated, isLoadingAuth, isLoadingPublicSettings, authChecked } = useAuth();

    // Show clean branded loading screen while checking auth session
    if (isLoadingPublicSettings || isLoadingAuth || !authChecked) {
        return <AuthLoadingScreen />;
    }

    // Render routes protected by auth and role guards
    return (
        <Routes>
            <Route path="/login" element={<GuestOnlyRoute><Login /></GuestOnlyRoute>} />
            <Route path="/register" element={<GuestOnlyRoute><Register /></GuestOnlyRoute>} />
            <Route path="/forgot-password" element={<GuestOnlyRoute><ForgotPassword /></GuestOnlyRoute>} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/mfa" element={<Mfa />} />

            <Route
                element={
                    <ProtectedRoute>
                        <AppLayout />
                    </ProtectedRoute>
                }
            >
                <Route path="/" element={<Home />} />
                <Route path="/katalog" element={<Catalog />} />
                <Route path="/tiket" element={<Ticket />} />
                <Route path="/profil" element={<Profile />} />
            </Route>

            <Route
                path="/booking"
                element={
                    <ProtectedRoute>
                        <Booking />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin"
                element={
                    <ProtectedRoute allowedRoles={['admin', 'staff', 'owner']}>
                        <Admin />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/owner"
                element={
                    <ProtectedRoute allowedRoles={['owner']}>
                        <Admin dashboardTitle="Dashboard Owner" />
                    </ProtectedRoute>
                }
            />

            <Route
                path="*"
                element={isAuthenticated ? <PageNotFound /> : <Navigate to="/login" replace />}
            />
        </Routes>
    );
};


function App() {

    return (
        <AuthProvider>
            <QueryClientProvider client={queryClientInstance}>
                <Router>
                    <ScrollToTop />
                    <AuthenticatedApp />
                </Router>
                <Toaster />
            </QueryClientProvider>
        </AuthProvider>
    )
}

export default App