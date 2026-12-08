import { useState, useEffect } from 'react';
import { fetchStylists, fetchBranches, createStylist, updateStylist, deleteStylist } from '@/services/salonService';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/use-toast';
import ImageUpload from './ImageUpload';
import { Plus, Pencil, Trash2, Loader2, Star } from 'lucide-react';

export default function StylistManager() {
    const [items, setItems] = useState([]);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({});

    const load = async () => {
        setLoading(true);
        try {
            const [stData, brData] = await Promise.all([
                fetchStylists({ includeInactive: true }),
                fetchBranches({ includeInactive: true }),
            ]);
            setItems(stData);
            setBranches(brData);
        } catch (e) {
            toast({ title: 'Gagal memuat stylist', description: e?.message, variant: 'destructive' });
            setItems([]);
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const openAdd = () => {
        setEditing(null);
        setForm({ name: '', specialization: '', categories: '', branch_id: '', rating: '4.8', reviews: '0', image: '' });
        setOpen(true);
    };

    const openEdit = (item) => {
        setEditing(item);
        const catStr = Array.isArray(item.categories) ? item.categories.join(', ') : (item.categories || '');
        setForm({
            name: item.name || '', specialization: item.specialization || '',
            categories: catStr, branch_id: item.branch_id || '',
            rating: String(item.rating || '4.8'),
            reviews: String(item.reviews || '0'), image: item.image || '',
        });
        setOpen(true);
    };

    const save = async () => {
        if (!form.name || !form.specialization) {
            toast({ title: 'Data belum lengkap', description: 'Nama dan spesialisasi wajib diisi.', variant: 'destructive' });
            return;
        }
        setSaving(true);
        try {
            const payload = {
                name: form.name,
                specialization: form.specialization,
                categories: form.categories,
                branch_id: form.branch_id || null,
                rating: Number(form.rating) || 4.8,
                reviews: Number(form.reviews) || 0,
                image: form.image,
            };
            if (editing) await updateStylist(editing.id, payload);
            else await createStylist(payload);
            toast({ title: editing ? 'Stylist diperbarui' : 'Stylist ditambahkan' });
            setOpen(false);
            load();
        } catch (err) {
            toast({ title: 'Gagal menyimpan', description: err?.message || '', variant: 'destructive' });
        }
        setSaving(false);
    };

    const remove = async (item) => {
        if (!confirm(`Hapus "${item.name}"?`)) return;
        try {
            await deleteStylist(item.id);
            toast({ title: 'Stylist dihapus' });
            load();
        } catch (e) {
            toast({ title: 'Gagal menghapus', description: e?.message, variant: 'destructive' });
        }
    };

    const getInitials = (name) => (name || '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

    return (
        <div>
            <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">{items.length} stylist</p>
                <Button onClick={openAdd} size="sm" className="rounded-full"><Plus className="w-4 h-4 mr-1" /> Tambah</Button>
            </div>

            {items.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                    <p className="text-sm">Belum ada stylist. Klik "Tambah" untuk menambahkan.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3.5 p-3.5 sm:p-4 bg-card rounded-2xl border border-border/50 soft-shadow">
                            <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-muted flex items-center justify-center">
                                {item.image ? <img src={item.image} alt="" className="w-full h-full object-cover" /> : <span className="terracotta-gradient w-full h-full flex items-center justify-center text-white font-display font-semibold text-sm">{getInitials(item.name)}</span>}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-sm font-semibold text-foreground truncate">{item.name}</h3>
                                <p className="text-xs text-muted-foreground truncate">{item.specialization}</p>
                                <div className="flex items-center gap-1 mt-0.5">
                                    <Star className="w-3 h-3 fill-accent text-accent" />
                                    <span className="text-xs font-semibold text-foreground">{item.rating}</span>
                                    <span className="text-xs text-muted-foreground">· {item.reviews} ulasan</span>
                                </div>
                            </div>
                            <div className="flex gap-1.5 shrink-0">
                                <button type="button" onClick={() => openEdit(item)} className="w-9 h-9 rounded-full bg-muted flex items-center justify-center hover:bg-muted/70 transition-colors"><Pencil className="w-3.5 h-3.5 text-foreground/70" /></button>
                                <button type="button" onClick={() => remove(item)} className="w-9 h-9 rounded-full bg-destructive/10 flex items-center justify-center hover:bg-destructive/20 transition-colors"><Trash2 className="w-3.5 h-3.5 text-destructive" /></button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader><DialogTitle className="font-display text-xl">{editing ? 'Edit Stylist' : 'Tambah Stylist'}</DialogTitle></DialogHeader>
                    <div className="space-y-4 pt-1">
                        <ImageUpload value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} label="Foto Stylist (opsional)" folder="stylists" />
                        <div><Label className="text-xs font-semibold">Nama *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Cth: Putri Maharani" className="mt-1.5" /></div>
                        <div><Label className="text-xs font-semibold">Spesialisasi *</Label><Input value={form.specialization} onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))} placeholder="Cth: Hair Styling Specialist" className="mt-1.5" /></div>
                        <div>
                            <Label className="text-xs font-semibold">Cabang (opsional)</Label>
                            <select
                                value={form.branch_id || ''}
                                onChange={(e) => setForm((f) => ({ ...f, branch_id: e.target.value }))}
                                className="w-full h-11 mt-1.5 px-4 rounded-2xl bg-background border border-border/60 text-sm focus:outline-none focus:border-primary"
                            >
                                <option value="">Semua Cabang</option>
                                {branches.map((b) => (
                                    <option key={b.id} value={b.id}>{b.name}</option>
                                ))}
                            </select>
                        </div>
                        <div><Label className="text-xs font-semibold">Kategori (pisahkan dengan koma)</Label><Input value={form.categories} onChange={(e) => setForm((f) => ({ ...f, categories: e.target.value }))} placeholder="Cth: Hair Styling, Color & Glow" className="mt-1.5" /></div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs font-semibold">Rating</Label><Input type="number" step="0.1" value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))} placeholder="4.8" className="mt-1.5" /></div>
                            <div><Label className="text-xs font-semibold">Jumlah Ulasan</Label><Input type="number" value={form.reviews} onChange={(e) => setForm((f) => ({ ...f, reviews: e.target.value }))} placeholder="0" className="mt-1.5" /></div>
                        </div>
                        <div className="flex gap-2.5 pt-3 border-t border-border/40">
                            <Button variant="outline" onClick={() => setOpen(false)} className="flex-1 rounded-full">Batal</Button>
                            <Button onClick={save} disabled={saving} className="flex-1 rounded-full">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Simpan'}</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
