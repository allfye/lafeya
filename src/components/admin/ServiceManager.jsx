import { useState, useEffect } from 'react';
import { fetchServices, createService, updateService, deleteService } from '@/services/salonService';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import ImageUpload from './ImageUpload';
import { formatRupiah, formatDuration } from '@/data/salonData';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';

export default function ServiceManager() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({});

    const load = async () => {
        setLoading(true);
        try {
            const data = await fetchServices({ includeInactive: true });
            setItems(data);
        } catch (e) {
            toast({ title: 'Gagal memuat layanan', description: e?.message, variant: 'destructive' });
            setItems([]);
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const openAdd = () => {
        setEditing(null);
        setForm({ name: '', category: '', description: '', price: '', duration: '', image: '', rating: '4.8', best_seller: false, sort_order: 0 });
        setOpen(true);
    };

    const openEdit = (item) => {
        setEditing(item);
        setForm({
            name: item.name || '', category: item.category || '', description: item.description || '',
            price: String(item.price || ''), duration: String(item.duration || ''),
            image: item.image || '', rating: String(item.rating || '4.8'),
            best_seller: item.best_seller ?? item.bestSeller ?? false, sort_order: item.sort_order || 0,
        });
        setOpen(true);
    };

    const save = async () => {
        if (!form.name || !form.category || !form.price || !form.duration) {
            toast({ title: 'Data belum lengkap', description: 'Nama, kategori, harga, dan durasi wajib diisi.', variant: 'destructive' });
            return;
        }
        setSaving(true);
        try {
            const payload = {
                name: form.name, category: form.category, description: form.description,
                price: Number(form.price), duration: Number(form.duration), image: form.image,
                rating: Number(form.rating) || 4.8, best_seller: Boolean(form.best_seller),
                sort_order: Number(form.sort_order) || 0,
            };
            if (editing) await updateService(editing.id, payload);
            else await createService(payload);
            toast({ title: editing ? 'Layanan diperbarui' : 'Layanan ditambahkan' });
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
            await deleteService(item.id);
            toast({ title: 'Layanan dihapus' });
            load();
        } catch (e) {
            toast({ title: 'Gagal menghapus', description: e?.message, variant: 'destructive' });
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

    return (
        <div>
            <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">{items.length} layanan</p>
                <Button onClick={openAdd} size="sm" className="rounded-full"><Plus className="w-4 h-4 mr-1" /> Tambah</Button>
            </div>

            {items.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                    <p className="text-sm">Belum ada layanan. Klik "Tambah" untuk menambahkan.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3.5 p-3.5 sm:p-4 bg-card rounded-2xl border border-border/50 soft-shadow">
                            <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-muted">
                                {item.image && <img src={item.image} alt="" className="w-full h-full object-cover" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-primary/70">{item.category}</p>
                                <h3 className="text-sm font-semibold text-foreground truncate">{item.name}</h3>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-xs font-semibold text-primary">{formatRupiah(item.price)}</span>
                                    <span className="text-xs text-muted-foreground">· {formatDuration(item.duration)}</span>
                                    {(item.best_seller ?? item.bestSeller) && <span className="text-[9px] font-bold uppercase text-accent">Best</span>}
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
                    <DialogHeader><DialogTitle className="font-display text-xl">{editing ? 'Edit Layanan' : 'Tambah Layanan'}</DialogTitle></DialogHeader>
                    <div className="space-y-4 pt-1">
                        <ImageUpload value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} label="Foto Layanan" folder="services" />
                        <div><Label className="text-xs font-semibold">Nama Layanan *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Cth: Precision Cut & Blow Dry" className="mt-1.5" /></div>
                        <div><Label className="text-xs font-semibold">Kategori *</Label><Input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Cth: Hair Styling" className="mt-1.5" /></div>
                        <div><Label className="text-xs font-semibold">Deskripsi</Label><textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Deskripsi singkat layanan" rows={3} className="w-full mt-1.5 px-4 py-2.5 rounded-2xl bg-background border border-border/60 text-sm resize-none focus:outline-none focus:border-primary" /></div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs font-semibold">Harga (Rp) *</Label><Input type="number" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} placeholder="350000" className="mt-1.5" /></div>
                            <div><Label className="text-xs font-semibold">Durasi (menit) *</Label><Input type="number" value={form.duration} onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))} placeholder="60" className="mt-1.5" /></div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs font-semibold">Rating</Label><Input type="number" step="0.1" value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))} placeholder="4.8" className="mt-1.5" /></div>
                            <div><Label className="text-xs font-semibold">Urutan</Label><Input type="number" value={form.sort_order} onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))} placeholder="0" className="mt-1.5" /></div>
                        </div>
                        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/30">
                            <Label className="text-xs font-semibold cursor-pointer">Best Seller</Label>
                            <Switch checked={form.best_seller} onCheckedChange={(v) => setForm((f) => ({ ...f, best_seller: v }))} />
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
