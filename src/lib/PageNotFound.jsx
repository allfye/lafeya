import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { getDefaultRouteForRole, isAdminOrOwnerRole } from '@/lib/roleRouting';

export default function PageNotFound() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const pageName = location.pathname.substring(1);
    const homeTarget = isAuthenticated ? getDefaultRouteForRole(user?.role || 'user') : '/login';

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background">
            <div className="max-w-md w-full">
                <div className="text-center space-y-6">
                    <div className="space-y-2">
                        <h1 className="text-7xl font-light text-muted-foreground/40">404</h1>
                        <div className="h-0.5 w-16 bg-border mx-auto"></div>
                    </div>

                    <div className="space-y-3">
                        <h2 className="font-display text-2xl font-medium text-foreground">
                            Halaman Tidak Ditemukan
                        </h2>
                        <p className="text-muted-foreground leading-relaxed text-sm">
                            Halaman <span className="font-medium text-foreground">"{pageName}"</span> tidak tersedia di aplikasi LAFEYA.
                        </p>
                    </div>

                    {isAuthenticated && isAdminOrOwnerRole(user?.role) && (
                        <div className="mt-6 p-4 bg-card rounded-2xl border border-border text-left">
                            <p className="text-xs font-semibold text-primary">Info Admin</p>
                            <p className="text-xs text-muted-foreground mt-1">
                                Pastikan rute halaman sudah didaftarkan di router aplikasi.
                            </p>
                        </div>
                    )}

                    <div className="pt-4">
                        <button
                            onClick={() => navigate(homeTarget)}
                            className="inline-flex items-center px-6 py-2.5 text-sm font-semibold text-primary-foreground bg-primary rounded-full hover:bg-primary/90 transition-colors"
                        >
                            {isAuthenticated ? 'Kembali ke Dashboard' : 'Ke Halaman Masuk'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
