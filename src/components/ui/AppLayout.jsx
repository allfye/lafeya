import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home as HomeIcon, Search, Ticket as TicketIcon, User as UserIcon, CalendarPlus, Settings, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { getDefaultRouteForRole, isStaffOrAdminRole } from '@/lib/roleRouting';
import { cn } from '@/lib/utils';
import BottomNav from './BottomNav';

const navItems = [
    { to: '/', label: 'Beranda', icon: HomeIcon, end: true },
    { to: '/katalog', label: 'Katalog Layanan', icon: Search },
    { to: '/tiket', label: 'Tiket Antrean', icon: TicketIcon },
    { to: '/profil', label: 'Profil Saya', icon: UserIcon },
];

export default function AppLayout() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const role = user?.role || 'user';
    const isStaffOrAdmin = isStaffOrAdminRole(role);
    const adminPath = role === 'owner' ? '/owner' : getDefaultRouteForRole(role);
    const name = user?.full_name || (user?.email ? user.email.split('@')[0].replace(/[._]/g, ' ') : 'Tamu');
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 md:left-0 bg-card/85 backdrop-blur-xl border-r border-border/50 z-40 px-5 py-7">
                {/* Brand */}
                <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="flex items-center gap-3 text-left px-2 mb-8 group"
                >
                    <div className="w-11 h-11 rounded-2xl terracotta-gradient soft-shadow flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <Sparkles className="w-5 h-5 text-white" strokeWidth={1.6} />
                    </div>
                    <div className="min-w-0">
                        <span className="font-display text-2xl font-semibold tracking-tight text-foreground block leading-none">
                            LAFEYA
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground mt-1 block">
                            Salon Reservation
                        </span>
                    </div>
                </button>

                {/* Primary Reservation CTA */}
                <button
                    type="button"
                    onClick={() => navigate('/booking')}
                    className="w-full h-11 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 soft-shadow hover:bg-primary/90 active:scale-[0.98] transition-all mb-6"
                >
                    <CalendarPlus className="w-4 h-4" />
                    <span>Reservasi Baru</span>
                </button>

                {/* Navigation Links */}
                <nav className="flex-1 space-y-1.5">
                    {navItems.map(({ to, label, icon: Icon, end }) => (
                        <NavLink key={to} to={to} end={end}>
                            {({ isActive }) => (
                                <div
                                    className={cn(
                                        'flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all',
                                        isActive
                                            ? 'bg-primary/10 text-primary'
                                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                                    )}
                                >
                                    <Icon className="w-[1.15rem] h-[1.15rem] shrink-0" strokeWidth={isActive ? 2.4 : 1.8} />
                                    <span className="truncate">{label}</span>
                                </div>
                            )}
                        </NavLink>
                    ))}

                    {isStaffOrAdmin && (
                        <NavLink to={adminPath}>
                            {({ isActive }) => (
                                <div
                                    className={cn(
                                        'flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all mt-2',
                                        isActive
                                            ? 'bg-primary/10 text-primary'
                                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                                    )}
                                >
                                    <Settings className="w-[1.15rem] h-[1.15rem] shrink-0" strokeWidth={isActive ? 2.4 : 1.8} />
                                    <span className="truncate">{role === 'owner' ? 'Dashboard Owner' : 'Kelola Salon'}</span>
                                </div>
                            )}
                        </NavLink>
                    )}
                </nav>

                {/* User Footer Card */}
                <div className="pt-4 mt-4 border-t border-border/50">
                    <button
                        type="button"
                        onClick={() => navigate(isAuthenticated ? '/profil' : '/login')}
                        className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-background/80 border border-border/50 hover:border-primary/40 transition-all text-left"
                    >
                        <div className="w-10 h-10 rounded-full terracotta-gradient flex items-center justify-center text-white text-sm font-semibold shrink-0 overflow-hidden">
                            {user?.avatar_url ? (
                                <img src={user.avatar_url} alt={displayName} className="w-full h-full object-cover" />
                            ) : (
                                displayName.charAt(0)
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                                {isAuthenticated
                                    ? (role === 'owner' ? 'Owner' : role === 'admin' ? 'Admin' : role === 'staff' ? 'Pegawai' : 'Member')
                                    : 'Masuk / Daftar'}
                            </p>
                        </div>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 md:pl-64 lg:pl-72 min-w-0">
                <main className="w-full max-w-5xl mx-auto min-h-screen md:pt-5 pb-28 md:pb-12">
                    <Outlet />
                </main>
            </div>

            {/* Mobile Floating Bottom Navigation */}
            <BottomNav />
        </div>
    );
}
