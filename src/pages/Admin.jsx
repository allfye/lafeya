import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { getRoleLabel, isStaffOrAdminRole } from '@/lib/roleRouting';
import ServiceManager from '@/components/admin/ServiceManager';
import StylistManager from '@/components/admin/StylistManager';
import BranchManager from '@/components/admin/BranchManager';
import BookingManager from '@/components/admin/BookingManager';
import ScheduleManager from '@/components/admin/ScheduleManager';
import { ChevronLeft, Scissors, Users, MapPin, Ticket, Calendar, Home, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';

const allTabs = [
    { id: 'bookings', label: 'Antrean', icon: Ticket, roles: ['admin', 'staff', 'owner'] },
    { id: 'schedules', label: 'Jadwal', icon: Calendar, roles: ['admin', 'staff', 'owner'] },
    { id: 'services', label: 'Layanan', icon: Scissors, roles: ['admin', 'owner'] },
    { id: 'stylists', label: 'Stylist', icon: Users, roles: ['admin', 'owner'] },
    { id: 'branches', label: 'Cabang', icon: MapPin, roles: ['admin', 'owner'] },
];

export default function Admin({ dashboardTitle }) {
    const navigate = useNavigate();
    const { user, isAuthenticated, isLoadingAuth, profileError, logout } = useAuth();
    const role = user?.role || 'user';
    const roleLabel = getRoleLabel(role);
    const availableTabs = allTabs.filter((t) => t.roles.includes(role));
    const [tab, setTab] = useState('bookings');

    if (isLoadingAuth) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center max-w-md mx-auto">
                <h1 className="font-display text-xl font-semibold mb-2">Login Diperlukan</h1>
                <p className="text-sm text-muted-foreground mb-6">Masuk dengan akun admin atau pegawai salon untuk mengakses halaman ini.</p>
                <button type="button" onClick={() => navigate('/login?returnTo=/admin')} className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold">Masuk Sekarang</button>
            </div>
        );
    }

    if (profileError) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center max-w-md mx-auto">
                <h1 className="font-display text-xl font-semibold mb-2 text-destructive">Gagal Memverifikasi Hak Akses</h1>
                <p className="text-sm text-muted-foreground mb-6">{profileError}</p>
                <button type="button" onClick={() => navigate('/')} className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold">Kembali ke Beranda</button>
            </div>
        );
    }

    if (!isStaffOrAdminRole(role)) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center max-w-md mx-auto">
                <h1 className="font-display text-xl font-semibold mb-2">Akses Ditolak</h1>
                <p className="text-sm text-muted-foreground mb-6">Halaman ini khusus untuk admin, owner, atau pegawai salon.</p>
                <button type="button" onClick={() => navigate('/')} className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold">Kembali ke Beranda</button>
            </div>
        );
    }

    const activeTab = availableTabs.some((t) => t.id === tab) ? tab : availableTabs[0]?.id;
    const activeTabObj = availableTabs.find((t) => t.id === activeTab);
    const panelTitle = dashboardTitle || (role === 'owner' ? 'Dashboard Owner' : 'Kelola Salon');

    return (
        <div className="min-h-screen bg-background">
            {/* Mobile Sticky Header */}
            <header className="md:hidden sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border/40 px-4 pt-10 pb-3">
                <div className="flex items-center gap-3 mb-3.5">
                    <button type="button" onClick={() => navigate('/')} aria-label="Kembali" className="w-9 h-9 rounded-full bg-card border border-border/60 flex items-center justify-center shrink-0">
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">{roleLabel}</p>
                        <h1 className="font-display text-lg font-semibold leading-tight truncate">{panelTitle}</h1>
                    </div>
                    <button
                        type="button"
                        onClick={() => logout('/login')}
                        aria-label="Keluar"
                        className="w-9 h-9 rounded-full bg-card border border-border/60 flex items-center justify-center text-destructive hover:bg-destructive/10 shrink-0 transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {availableTabs.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setTab(id)}
                            className={cn(
                                'flex-1 min-w-[4.75rem] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-semibold transition-all whitespace-nowrap',
                                activeTab === id ? 'bg-primary text-primary-foreground soft-shadow' : 'bg-card text-foreground/70 border border-border/50'
                            )}
                        >
                            <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
                        </button>
                    ))}
                </div>
            </header>

            {/* Desktop + Mobile Container */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 md:py-8">
                <div className="md:grid md:grid-cols-[240px_1fr] md:gap-8 md:items-start">
                    {/* Desktop Sidebar */}
                    <aside className="hidden md:flex md:flex-col bg-card rounded-3xl border border-border/50 soft-shadow p-5 sticky top-8">
                        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/40">
                            <button
                                type="button"
                                onClick={() => navigate('/')}
                                aria-label="Kembali ke Beranda"
                                className="w-9 h-9 rounded-full bg-background border border-border/60 flex items-center justify-center hover:border-primary/40 transition-colors shrink-0"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <div className="min-w-0">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">{roleLabel}</p>
                                <h1 className="font-display text-lg font-semibold leading-tight truncate">{panelTitle}</h1>
                            </div>
                        </div>
                        <nav className="space-y-1.5">
                            {availableTabs.map(({ id, label, icon: Icon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setTab(id)}
                                    className={cn(
                                        'w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all text-left',
                                        activeTab === id
                                            ? 'bg-primary text-primary-foreground soft-shadow'
                                            : 'text-foreground/75 hover:bg-muted/60'
                                    )}
                                >
                                    <Icon className="w-4 h-4 shrink-0" />
                                    <span>{label}</span>
                                </button>
                            ))}
                        </nav>
                        <div className="mt-6 pt-4 border-t border-border/40 space-y-1.5">
                            <button
                                type="button"
                                onClick={() => navigate('/')}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
                            >
                                <Home className="w-4 h-4" /> Kembali ke Beranda
                            </button>
                            <button
                                type="button"
                                onClick={() => logout('/login')}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/5 rounded-xl transition-colors"
                            >
                                <LogOut className="w-4 h-4" /> Keluar
                            </button>
                        </div>
                    </aside>

                    {/* Content Area */}
                    <main className="py-5 md:py-0 pb-24 md:pb-12 min-w-0">
                        <div className="hidden md:flex items-center justify-between mb-5">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Dashboard {roleLabel}</p>
                                <h2 className="font-display text-2xl font-semibold text-foreground">{activeTabObj?.label}</h2>
                            </div>
                        </div>
                        {activeTab === 'bookings' && <BookingManager />}
                        {activeTab === 'schedules' && <ScheduleManager />}
                        {activeTab === 'services' && <ServiceManager />}
                        {activeTab === 'stylists' && <StylistManager />}
                        {activeTab === 'branches' && <BranchManager />}
                    </main>
                </div>
            </div>
        </div>
    );
}
