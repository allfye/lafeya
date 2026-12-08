import { useState, useEffect } from 'react';
import { fetchBranches, fetchStylists, fetchSchedules, createSchedule, deleteSchedule } from '@/services/salonService';
import { timeSlots } from '@/data/salonData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import SalonDatePicker from '@/components/ui/SalonDatePicker';
import { toast } from '@/components/ui/use-toast';
import { CalendarOff, Plus, Trash2, Loader2 } from 'lucide-react';

export default function ScheduleManager() {
    const [schedules, setSchedules] = useState([]);
    const [branches, setBranches] = useState([]);
    const [stylists, setStylists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [branchId, setBranchId] = useState('');
    const [stylistId, setStylistId] = useState('');
    const [scheduleDate, setScheduleDate] = useState('');
    const [isClosedFullDay, setIsClosedFullDay] = useState(false);
    const [blockedTime, setBlockedTime] = useState(timeSlots[0]);
    const [reason, setReason] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const [sch, br, st] = await Promise.all([
                fetchSchedules(),
                fetchBranches({ includeInactive: true }),
                fetchStylists({ includeInactive: true }),
            ]);
            setSchedules(sch);
            setBranches(br);
            setStylists(st);
            if (!branchId && br[0]?.id) setBranchId(br[0].id);
        } catch (err) {
            toast({ title: 'Gagal memuat jadwal', description: err?.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!branchId || !scheduleDate) {
            toast({ title: 'Cabang dan tanggal wajib diisi', variant: 'destructive' });
            return;
        }
        setSaving(true);
        try {
            await createSchedule({
                branch_id: branchId,
                stylist_id: stylistId || null,
                schedule_date: scheduleDate,
                is_closed_full_day: isClosedFullDay,
                blocked_time: isClosedFullDay ? null : blockedTime,
                reason,
            });
            toast({ title: 'Blokir jadwal ditambahkan' });
            setReason('');
            load();
        } catch (err) {
            toast({ title: 'Gagal menyimpan jadwal', description: err?.message, variant: 'destructive' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await deleteSchedule(id);
            toast({ title: 'Jadwal dibuka kembali' });
            load();
        } catch (err) {
            toast({ title: 'Gagal menghapus jadwal', description: err?.message, variant: 'destructive' });
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleAdd} className="lg:col-span-5 bg-card rounded-3xl border border-border/50 soft-shadow p-5 sm:p-6 space-y-4">
                <p className="font-display text-base font-semibold text-foreground">Tutup / Blokir Jadwal Slot</p>

                <div>
                    <Label className="text-xs font-semibold">Cabang *</Label>
                    <select
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        className="w-full h-11 mt-1.5 px-4 rounded-2xl bg-background border border-border/60 text-sm focus:outline-none focus:border-primary"
                    >
                        {branches.map((b) => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <Label className="text-xs font-semibold">Stylist (opsional)</Label>
                    <select
                        value={stylistId}
                        onChange={(e) => setStylistId(e.target.value)}
                        className="w-full h-11 mt-1.5 px-4 rounded-2xl bg-background border border-border/60 text-sm focus:outline-none focus:border-primary"
                    >
                        <option value="">Seluruh Cabang</option>
                        {stylists.map((st) => (
                            <option key={st.id} value={st.id}>{st.name}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <Label className="text-xs font-semibold mb-1.5 block">Tanggal *</Label>
                    <SalonDatePicker
                        value={scheduleDate}
                        onChange={setScheduleDate}
                        placeholder="Pilih tanggal blokir"
                    />
                </div>

                {!isClosedFullDay && (
                    <div>
                        <Label className="text-xs font-semibold">Jam</Label>
                        <select
                            value={blockedTime}
                            onChange={(e) => setBlockedTime(e.target.value)}
                            className="w-full h-11 mt-1.5 px-4 rounded-2xl bg-background border border-border/60 text-sm focus:outline-none focus:border-primary"
                        >
                            {timeSlots.map((t) => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    </div>
                )}

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/30">
                    <Label className="text-xs font-semibold cursor-pointer">Tutup Seharian</Label>
                    <Switch checked={isClosedFullDay} onCheckedChange={setIsClosedFullDay} />
                </div>

                <div>
                    <Label className="text-xs font-semibold">Alasan (opsional)</Label>
                    <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Cth: Libur Nasional / Cuti Stylist" className="mt-1.5" />
                </div>

                <Button type="submit" disabled={saving} className="w-full h-11 rounded-full">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-1" /> Blokir Jadwal</>}
                </Button>
            </form>

            <div className="lg:col-span-7 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground">{schedules.length} jadwal diblokir</p>
                {schedules.length === 0 ? (
                    <div className="bg-card rounded-3xl border border-border/50 p-8 text-center text-sm text-muted-foreground">
                        Belum ada jadwal yang diblokir.
                    </div>
                ) : (
                    schedules.map((s) => (
                        <div key={s.id} className="flex items-center gap-3.5 p-3.5 bg-card rounded-2xl border border-border/50 soft-shadow">
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                <CalendarOff className="w-4 h-4 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-foreground truncate">
                                    {s.branches?.name || 'Cabang'} {s.stylists?.name ? `· ${s.stylists.name}` : '· Semua Stylist'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {s.schedule_date} · {s.is_closed_full_day ? 'Tutup Seharian' : `Jam ${s.blocked_time}`}
                                </p>
                                {s.reason && <p className="text-[11px] text-muted-foreground/80 truncate">{s.reason}</p>}
                            </div>
                            <button type="button" onClick={() => handleDelete(s.id)} className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center hover:bg-destructive/20 shrink-0">
                                <Trash2 className="w-3.5 h-3.5 text-destructive" />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
