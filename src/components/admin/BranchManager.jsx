import { useState, useEffect } from 'react';
import { fetchBranches, createBranch, updateBranch, deleteBranch } from '@/services/salonService';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/use-toast';
import ImageUpload from './ImageUpload';
import { Plus, Pencil, Trash2, Loader2, MapPin } from 'lucide-react';

export default function BranchManager() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({});

    const load = async () => {
        setLoading(true);
        try {
            const data = await fetchBranches({ includeInactive: true });
            setItems(data);
        } catch (e) {
            toast({ title: 'Gagal memuat cabang', description: e?.message, variant: 'destructive' });
            setItems([]);
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const openAdd = () => {
        setEditing(null);
        setForm({ name: '', address: '', distance: '', phone: '', hours: '', image: '' });
        setOpen(true);
    };

    const openEdit = (item) => {
        setEditing(item);
        setForm({
            name: item.name || '', address: item.address || '', distance: item.distance || '',
            phone: item.phone || '', hours: item.hours || '', image: item.image || '',
        });
        setOpen(true);
    };

    const save = async () => {
        if (!form.name || !form.address) {
            toast({ title: 'Data belum lengkap', description: 'Nama dan alamat wajib diisi.', variant: 'destructive' });
            return;
        }
        setSaving(true);
        try {
            const payload = { name: form.name, address: form.address, distance: form.distance, phone: form.phone, hours: form.hours, image: form.image };
            if (editing) await updateBranch(editing.id, payload);
            else await createBranch(payload);
            toast({ title: editing ? 'Cabang diperbarui' : 'Cabang ditambahkan' });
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
            await deleteBranch(item.id);
            toast({ title: 'Cabang dihapus' });
            load();
        } catch (e) {
            toast({ title: 'Gagal menghapus', description: e?.message, variant: 'destructive' });
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

    return (
        <div>
            <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">{items.length} cabang</p>
                <Button onClick={openAdd} size="sm" className="rounded-full"><Plus className="w-4 h-4 mr-1" /> Tambah</Button>
            </div>

            {items.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                    <p className="text-sm">Belum ada cabang. Klik "Tambah" untuk menambahkan.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3.5 p-3.5 sm:p-4 bg-card rounded-2xl border border-border/50 soft-shadow">
                            <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-muted">
                                {item.image && <img src={item.image} alt="" className="w-full h-full object-cover" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-sm font-semibold text-foreground truncate">{item.name}</h3>
                                <p className="text-xs text-muted-foreground line-clamp-2">{item.address}</p>
                                {item.distance && <span className="inline-flex items-center gap-1 mt-0.5 text-xs font-semibold text-primary"><MapPin className="w-3 h-3" />{item.distance}</span>}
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
                    <DialogHeader><DialogTitle className="font-display text-xl">{editing ? 'Edit Cabang' : 'Tambah Cabang'}</DialogTitle></DialogHeader>
                    <div className="space-y-4 pt-1">
                        <ImageUpload value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} label="Foto Cabang (opsional)" folder="branches" />
                        <div><Label className="text-xs font-semibold">Nama Cabang *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Cth: LAFEYA Senopati" className="mt-1.5" /></div>
                        <div><Label className="text-xs font-semibold">Alamat *</Label><textarea value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="Alamat lengkap" rows={3} className="w-full mt-1.5 px-4 py-2.5 rounded-2xl bg-background border border-border/60 text-sm resize-none focus:outline-none focus:border-primary" /></div>
                        <div><Label className="text-xs font-semibold">Jarak / Lokasi</Label><Input value={form.distance} onChange={(e) => setForm((f) => ({ ...f, distance: e.target.value }))} placeholder="Cth: 2.1 km" className="mt-1.5" /></div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs font-semibold">Telepon</Label><Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+62 21 ..." className="mt-1.5" /></div>
                            <div><Label className="text-xs font-semibold">Jam Buka</Label><Input value={form.hours} onChange={(e) => setForm((f) => ({ ...f, hours: e.target.value }))} placeholder="09:00 - 21:00" className="mt-1.5" /></div>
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
