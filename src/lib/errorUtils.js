export function getFriendlyErrorMessage(error, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
    const raw = typeof error === 'string' ? error : error?.message || '';
    const code = error?.code || '';

    if (code === '42501' || /permission denied for table (\w+)/i.test(raw)) {
        const match = raw.match(/permission denied for table (\w+)/i);
        const table = match?.[1] ? ` "${match[1]}"` : '';
        return `Izin akses tabel${table} ditolak oleh database (42501). Jalankan migration 005 di Supabase SQL Editor.`;
    }

    if (code === 'PGRST202' || /could not find the function/i.test(raw)) {
        return 'Fungsi database belum tersedia di Supabase. Jalankan migration terbaru di SQL Editor.';
    }

    if (code === '23505') {
        return 'Data tersebut sudah tersimpan sebelumnya.';
    }

    if (/failed to fetch|networkerror|load failed/i.test(raw)) {
        return 'Gagal terhubung ke server Supabase. Periksa koneksi internet Anda dan coba lagi.';
    }

    return raw || fallback;
}

export function logAndFormatError(context, error, fallback) {
    console.error(`[LAFEYA:${context}]`, error);
    return getFriendlyErrorMessage(error, fallback);
}
