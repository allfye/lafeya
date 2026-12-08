import { useRef, useState } from 'react';
import { uploadSalonMedia } from '@/services/salonService';
import { toast } from '@/components/ui/use-toast';
import { Image as ImageIcon, Loader2 } from 'lucide-react';

export default function ImageUpload({ value, onChange, label = 'Foto', folder = 'catalog' }) {
    const inputRef = useRef(null);
    const [uploading, setUploading] = useState(false);

    const handleFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const { file_url } = await uploadSalonMedia(file, folder);
            onChange(file_url);
        } catch (err) {
            toast({
                title: 'Gagal upload foto',
                description: err?.message || 'Pastikan Anda memiliki akses admin/staff dan bucket salon-media aktif.',
                variant: 'destructive',
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div>
            {label && <p className="text-xs font-semibold text-foreground mb-2">{label}</p>}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="relative w-20 h-20 rounded-2xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden bg-muted/30 hover:border-primary/50 transition-colors shrink-0"
                >
                    {value ? (
                        <img src={value} alt="" className="w-full h-full object-cover" />
                    ) : uploading ? (
                        <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
                    ) : (
                        <div className="flex flex-col items-center gap-1 text-muted-foreground">
                            <ImageIcon className="w-5 h-5" />
                            <span className="text-[10px] font-medium">Upload</span>
                        </div>
                    )}
                </button>
                {value && (
                    <button type="button" onClick={() => onChange('')} className="text-xs text-destructive font-medium">
                        Hapus foto
                    </button>
                )}
                <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </div>
        </div>
    );
}
