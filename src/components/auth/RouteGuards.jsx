import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { getExplicitReturnTo } from '@/lib/authReturnTo';
import { getDefaultRouteForRole, resolvePostLoginRedirect } from '@/lib/roleRouting';

export function AuthLoadingScreen({ message = 'Memeriksa sesi akun Anda...' }) {
    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl terracotta-gradient soft-shadow mb-4">
                <Sparkles className="w-7 h-7 text-white" strokeWidth={1.5} />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">LAFEYA</h1>
            <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>{message}</span>
            </div>
        </div>
    );
}

export function ProtectedRoute({ children, allowedRoles }) {
    const location = useLocation();
    const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();

    if (isLoadingAuth || !authChecked) {
        return <AuthLoadingScreen />;
    }

    if (!isAuthenticated) {
        const currentTarget = `${location.pathname}${location.search}`;
        const shouldKeepReturnTo =
            currentTarget &&
            currentTarget !== '/' &&
            !currentTarget.startsWith('/login') &&
            !currentTarget.startsWith('/register');
        const loginTarget = shouldKeepReturnTo
            ? `/login?returnTo=${encodeURIComponent(currentTarget)}`
            : '/login';
        return <Navigate to={loginTarget} replace />;
    }

    const role = user?.role || 'user';
    if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
        return <Navigate to={getDefaultRouteForRole(role)} replace />;
    }

    return children;
}

export function GuestOnlyRoute({ children }) {
    const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();

    if (isLoadingAuth || !authChecked) {
        return <AuthLoadingScreen />;
    }

    if (isAuthenticated) {
        const target = resolvePostLoginRedirect(user?.role || 'user', getExplicitReturnTo());
        return <Navigate to={target} replace />;
    }

    return children;
}
