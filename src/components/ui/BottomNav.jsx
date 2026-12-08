import { NavLink } from 'react-router-dom';
import { Home as HomeIcon, Search, Ticket as TicketIcon, User as UserIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
    { to: '/', label: 'Beranda', icon: HomeIcon, end: true },
    { to: '/katalog', label: 'Katalog', icon: Search },
    { to: '/tiket', label: 'Tiket', icon: TicketIcon },
    { to: '/profil', label: 'Profil', icon: UserIcon },
];

export default function BottomNav() {
    return (
        <nav className="md:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
            <div className="bg-card/90 backdrop-blur-xl border border-border/50 rounded-[1.75rem] shadow-[0_-6px_30px_-10px_rgba(45,35,34,0.16)] px-2 py-2 flex items-center justify-around">
                {items.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={end}
                        className="flex-1"
                    >
                        {({ isActive }) => (
                            <div className={cn(
                                'flex flex-col items-center gap-1 py-2 rounded-2xl transition-all duration-300',
                                isActive ? 'text-primary' : 'text-muted-foreground'
                            )}>
                                <span className={cn(
                                    'flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300',
                                    isActive ? 'bg-primary/10 scale-105' : 'bg-transparent'
                                )}>
                                    <Icon className="w-[1.15rem] h-[1.15rem]" strokeWidth={isActive ? 2.5 : 1.8} />
                                </span>
                                <span className="text-[10.5px] font-semibold tracking-tight">{label}</span>
                            </div>
                        )}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
