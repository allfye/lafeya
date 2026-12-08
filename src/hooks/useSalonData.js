import { useState, useEffect, useCallback } from 'react';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchServices, fetchStylists, fetchBranches } from '@/services/salonService';

export function useSalonData({ includeInactive = false } = {}) {
    const [services, setServices] = useState([]);
    const [stylists, setStylists] = useState([]);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const reload = useCallback(async () => {
        if (!isSupabaseConfigured) {
            setServices([]);
            setStylists([]);
            setBranches([]);
            setLoading(false);
            setError('Konfigurasi Supabase (.env) belum diisi.');
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const [svcData, stData, brData] = await Promise.all([
                fetchServices({ includeInactive }),
                fetchStylists({ includeInactive }),
                fetchBranches({ includeInactive }),
            ]);
            setServices(svcData);
            setStylists(stData);
            setBranches(brData);
        } catch (err) {
            console.error('Gagal memuat data salon dari Supabase:', err);
            setError(err?.message || 'Gagal memuat data salon dari Supabase.');
        } finally {
            setLoading(false);
        }
    }, [includeInactive]);

    useEffect(() => {
        reload();
    }, [reload]);

    return { services, stylists, branches, loading, error, reload };
}
