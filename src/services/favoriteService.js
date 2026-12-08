import { requireSupabase, supabase } from '@/lib/supabase';

export async function fetchFavoriteIds(userId) {
    if (!supabase || !userId) return [];
    const { data, error } = await supabase
        .from('favorites')
        .select('service_id')
        .eq('user_id', userId);
    if (error) throw error;
    return [...new Set((data || []).map((row) => row.service_id))];
}

export async function toggleFavoriteInDb(userId, serviceId, currentlyFavorite) {
    const client = requireSupabase();
    if (!userId || !serviceId) {
        throw new Error('Data pengguna atau layanan tidak lengkap.');
    }

    if (currentlyFavorite) {
        const { error } = await client
            .from('favorites')
            .delete()
            .eq('user_id', userId)
            .eq('service_id', serviceId);
        if (error) throw error;
        return false;
    }

    const { error } = await client
        .from('favorites')
        .insert({ user_id: userId, service_id: serviceId });

    if (error) {
        // Handle PostgreSQL unique_violation idempotently so no duplicate error leaks to UI
        if (error.code === '23505') {
            return true;
        }
        throw error;
    }
    return true;
}
