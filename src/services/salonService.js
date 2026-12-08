import { requireSupabase } from '@/lib/supabase';

const mapService = (row) => ({
    ...row,
    price: Number(row.price || 0),
    duration: Number(row.duration || 0),
    rating: Number(row.rating || 4.8),
    bestSeller: Boolean(row.best_seller),
});

const mapStylist = (row) => ({
    ...row,
    rating: Number(row.rating || 4.8),
    reviews: Number(row.reviews || 0),
    categories: Array.isArray(row.categories)
        ? row.categories
        : typeof row.categories === 'string'
        ? row.categories.split(',').map((c) => c.trim()).filter(Boolean)
        : [],
});

export async function fetchBranches({ includeInactive = false } = {}) {
    const supabase = requireSupabase();
    let query = supabase.from('branches').select('*').order('created_at', { ascending: true });
    if (!includeInactive) {
        query = query.eq('is_active', true);
    }
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

export async function createBranch(payload) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.from('branches').insert(payload).select().single();
    if (error) throw error;
    return data;
}

export async function updateBranch(id, payload) {
    const supabase = requireSupabase();
    const { data, error } = await supabase
        .from('branches')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function deleteBranch(id) {
    const supabase = requireSupabase();
    const { error } = await supabase.from('branches').delete().eq('id', id);
    if (error) throw error;
}

export async function fetchServices({ includeInactive = false } = {}) {
    const supabase = requireSupabase();
    let query = supabase
        .from('services')
        .select('*')
        .order('sort_order', { ascending: false })
        .order('created_at', { ascending: false });
    if (!includeInactive) {
        query = query.eq('is_active', true);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapService);
}

export async function createService(payload) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.from('services').insert(payload).select().single();
    if (error) throw error;
    return mapService(data);
}

export async function updateService(id, payload) {
    const supabase = requireSupabase();
    const { data, error } = await supabase
        .from('services')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
    if (error) throw error;
    return mapService(data);
}

export async function deleteService(id) {
    const supabase = requireSupabase();
    const { error } = await supabase.from('services').delete().eq('id', id);
    if (error) throw error;
}

export async function fetchStylists({ includeInactive = false } = {}) {
    const supabase = requireSupabase();
    let query = supabase.from('stylists').select('*').order('created_at', { ascending: true });
    if (!includeInactive) {
        query = query.eq('is_active', true);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapStylist);
}

export async function createStylist(payload) {
    const supabase = requireSupabase();
    const categoriesArray = Array.isArray(payload.categories)
        ? payload.categories
        : typeof payload.categories === 'string'
        ? payload.categories.split(',').map((c) => c.trim()).filter(Boolean)
        : [];
    const { data, error } = await supabase
        .from('stylists')
        .insert({ ...payload, categories: categoriesArray })
        .select()
        .single();
    if (error) throw error;
    return mapStylist(data);
}

export async function updateStylist(id, payload) {
    const supabase = requireSupabase();
    const categoriesArray = Array.isArray(payload.categories)
        ? payload.categories
        : typeof payload.categories === 'string'
        ? payload.categories.split(',').map((c) => c.trim()).filter(Boolean)
        : [];
    const { data, error } = await supabase
        .from('stylists')
        .update({ ...payload, categories: categoriesArray })
        .eq('id', id)
        .select()
        .single();
    if (error) throw error;
    return mapStylist(data);
}

export async function deleteStylist(id) {
    const supabase = requireSupabase();
    const { error } = await supabase.from('stylists').delete().eq('id', id);
    if (error) throw error;
}

export async function fetchSchedules(branchId) {
    const supabase = requireSupabase();
    let query = supabase
        .from('branch_schedules')
        .select('*, branches(name), stylists(name)')
        .order('schedule_date', { ascending: true });
    if (branchId) {
        query = query.eq('branch_id', branchId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

export async function createSchedule(payload) {
    const supabase = requireSupabase();
    const { data, error } = await supabase
        .from('branch_schedules')
        .insert(payload)
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function deleteSchedule(id) {
    const supabase = requireSupabase();
    const { error } = await supabase.from('branch_schedules').delete().eq('id', id);
    if (error) throw error;
}

export async function uploadSalonMedia(file, folder = 'catalog') {
    const supabase = requireSupabase();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const cleanName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const filePath = `${folder}/${cleanName}`;

    const { error: uploadError } = await supabase.storage
        .from('salon-media')
        .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
        });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('salon-media').getPublicUrl(filePath);
    return { file_url: data.publicUrl, path: filePath };
}
