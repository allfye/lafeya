import { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateLong } from '@/data/salonData';
import { cn } from '@/lib/utils';

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_NAMES = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

function toYmd(dateObj) {
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export default function SalonDatePicker({
    value,
    onChange,
    maxDaysAhead = 60,
    placeholder = 'Pilih tanggal reservasi',
}) {
    const todayDate = useMemo(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }, []);

    const maxDate = useMemo(() => {
        const d = new Date(todayDate);
        d.setDate(d.getDate() + maxDaysAhead);
        return d;
    }, [todayDate, maxDaysAhead]);

    const initialMonth = useMemo(() => {
        if (value) {
            const [y, m] = value.split('-').map(Number);
            if (y && m) return new Date(y, m - 1, 1);
        }
        return new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
    }, [value, todayDate]);

    const [open, setOpen] = useState(false);
    const [viewMonth, setViewMonth] = useState(initialMonth);

    const todayStr = toYmd(todayDate);
    const maxStr = toYmd(maxDate);
    const tomorrowDate = useMemo(() => {
        const d = new Date(todayDate);
        d.setDate(d.getDate() + 1);
        return d;
    }, [todayDate]);
    const tomorrowStr = toYmd(tomorrowDate);

    const calendarCells = useMemo(() => {
        const year = viewMonth.getFullYear();
        const month = viewMonth.getMonth();
        const firstDayOfWeek = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
            cells.push(null);
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const d = new Date(year, month, day);
            const dateStr = toYmd(d);
            const isPast = dateStr < todayStr;
            const isBeyondMax = dateStr > maxStr;
            cells.push({
                day,
                dateStr,
                isToday: dateStr === todayStr,
                disabled: isPast || isBeyondMax,
            });
        }
        return cells;
    }, [viewMonth, todayStr, maxStr]);

    const canPrevMonth =
        viewMonth.getFullYear() > todayDate.getFullYear() ||
        (viewMonth.getFullYear() === todayDate.getFullYear() &&
            viewMonth.getMonth() > todayDate.getMonth());

    const canNextMonth =
        viewMonth.getFullYear() < maxDate.getFullYear() ||
        (viewMonth.getFullYear() === maxDate.getFullYear() &&
            viewMonth.getMonth() < maxDate.getMonth());

    const handleSelectDate = (dateStr) => {
        onChange?.(dateStr);
        setOpen(false);
    };

    const goPrevMonth = () => {
        if (!canPrevMonth) return;
        setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
    };

    const goNextMonth = () => {
        if (!canNextMonth) return;
        setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
    };

    return (
        <div className="w-full">
            {/* Trigger Field — sejajar dan konsisten ukuran & radius */}
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                className={cn(
                    'w-full h-12 px-4 rounded-2xl border bg-card flex items-center justify-between gap-3 text-left transition-all',
                    open
                        ? 'border-primary ring-2 ring-primary/15 soft-shadow'
                        : 'border-border/60 hover:border-primary/40'
                )}
            >
                <span className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <CalendarIcon className="w-4 h-4" />
                    </span>
                    <span
                        className={cn(
                            'text-sm truncate',
                            value ? 'font-semibold text-foreground' : 'text-muted-foreground'
                        )}
                    >
                        {value ? formatDateLong(value) : placeholder}
                    </span>
                </span>
                <ChevronDown
                    className={cn(
                        'w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200',
                        open && 'rotate-180 text-primary'
                    )}
                />
            </button>

            {/* Quick pick pills */}
            <div className="flex items-center gap-2 mt-2.5">
                {[
                    { label: 'Hari Ini', dateStr: todayStr },
                    { label: 'Besok', dateStr: tomorrowStr },
                ].map((quick) => (
                    <button
                        key={quick.dateStr}
                        type="button"
                        onClick={() => {
                            const [y, m] = quick.dateStr.split('-').map(Number);
                            setViewMonth(new Date(y, m - 1, 1));
                            handleSelectDate(quick.dateStr);
                        }}
                        className={cn(
                            'px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all',
                            value === quick.dateStr
                                ? 'bg-primary text-primary-foreground border-primary soft-shadow'
                                : 'bg-card text-foreground/80 border-border/60 hover:border-primary/40'
                        )}
                    >
                        {quick.label}
                    </button>
                ))}
            </div>

            {/* In-flow Calendar Panel — tepat di bawah kolom tanggal, tidak keluar container */}
            {open && (
                <div className="mt-3 w-full rounded-3xl bg-card border border-border/60 soft-shadow p-4 sm:p-5 animate-fade-in">
                    {/* Month Navigation */}
                    <div className="flex items-center justify-between mb-4">
                        <button
                            type="button"
                            onClick={goPrevMonth}
                            disabled={!canPrevMonth}
                            aria-label="Bulan sebelumnya"
                            className="w-9 h-9 rounded-full border border-border/60 bg-background flex items-center justify-center text-foreground hover:border-primary/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <p className="font-display text-sm sm:text-base font-semibold text-foreground">
                            {MONTH_NAMES[viewMonth.getMonth()]} {viewMonth.getFullYear()}
                        </p>
                        <button
                            type="button"
                            onClick={goNextMonth}
                            disabled={!canNextMonth}
                            aria-label="Bulan berikutnya"
                            className="w-9 h-9 rounded-full border border-border/60 bg-background flex items-center justify-center text-foreground hover:border-primary/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Weekday Headers */}
                    <div className="grid grid-cols-7 gap-1 mb-1.5">
                        {DAY_HEADERS.map((d) => (
                            <div
                                key={d}
                                className="h-8 flex items-center justify-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                            >
                                {d}
                            </div>
                        ))}
                    </div>

                    {/* Calendar Grid */}
                    <div className="grid grid-cols-7 gap-1">
                        {calendarCells.map((cell, idx) => {
                            if (!cell) {
                                return <div key={`empty-${idx}`} className="h-10" />;
                            }
                            const isSelected = value === cell.dateStr;
                            return (
                                <button
                                    key={cell.dateStr}
                                    type="button"
                                    disabled={cell.disabled}
                                    onClick={() => handleSelectDate(cell.dateStr)}
                                    className={cn(
                                        'h-10 w-full rounded-xl text-xs sm:text-sm font-medium flex flex-col items-center justify-center relative transition-all',
                                        isSelected
                                            ? 'bg-primary text-primary-foreground font-semibold soft-shadow'
                                            : cell.disabled
                                            ? 'text-muted-foreground/35 bg-muted/30 cursor-not-allowed line-through'
                                            : cell.isToday
                                            ? 'bg-primary/10 text-primary font-semibold border border-primary/30 hover:bg-primary/15'
                                            : 'text-foreground hover:bg-secondary hover:text-primary'
                                    )}
                                >
                                    <span>{cell.day}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap items-center justify-center gap-4 mt-4 pt-3 border-t border-border/40 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-card border border-border" />
                            Tersedia
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                            Dipilih
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-muted-foreground/30" />
                            Tidak Tersedia
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
