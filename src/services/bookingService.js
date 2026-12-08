import { requireSupabase, supabase } from '@/lib/supabase';

export async function fetchMyBookings(userId) {
    const client = requireSupabase();
    let query = client
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

    if (userId) {
        query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

export async function fetchAllBookings({ date, status } = {}) {
    const client = requireSupabase();
    let query = client
        .from('bookings')
        .select('*, profiles(full_name, email, phone)')
        .order('booking_date', { ascending: false })
        .order('booking_time', { ascending: true })
        .limit(200);

    if (date) query = query.eq('booking_date', date);
    if (status && status !== 'all') query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

export async function getAvailableSlots({ branchId, stylistId, bookingDate }) {
    if (!supabase || !branchId || !bookingDate) {
        return { is_closed: false, close_reason: '', unavailable_slots: [] };
    }
    const { data, error } = await supabase.rpc('get_available_slots', {
        p_branch_id: branchId,
        p_stylist_id: stylistId || null,
        p_booking_date: bookingDate,
    });
    if (error) throw error;
    return data || { is_closed: false, close_reason: '', unavailable_slots: [] };
}

export async function createBooking({
    branchId,
    serviceId,
    stylistId,
    bookingDate,
    bookingTime,
    notes = '',
}) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('create_booking_atomic', {
        p_branch_id: branchId,
        p_service_id: serviceId,
        p_stylist_id: stylistId,
        p_booking_date: bookingDate,
        p_booking_time: bookingTime,
        p_notes: notes,
    });
    if (error) throw error;
    return data;
}

export async function updateQueueStatus(bookingId, queueStatus, status = null) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('update_queue_status', {
        p_booking_id: bookingId,
        p_queue_status: queueStatus,
        p_status: status,
    });
    if (error) throw error;
    return data;
}

export async function checkInBooking({ bookingId = null, qrPayload = null } = {}) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('checkin_booking', {
        p_booking_id: bookingId,
        p_qr_payload: qrPayload,
    });

    if (error) {
        // Safe compatibility fallback only when migration 005 RPC is not yet installed
        if (error.code === 'PGRST202' && bookingId) {
            return await updateQueueStatus(bookingId, 'ready', 'active');
        }
        throw error;
    }

    return data;
}

export async function completeTreatment(bookingId) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('complete_booking_treatment', {
        p_booking_id: bookingId,
    });

    if (error) {
        if (error.code === 'PGRST202') {
            return await updateQueueStatus(bookingId, 'completed', 'completed');
        }
        throw error;
    }

    return data;
}

export async function cancelBooking(bookingId) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('cancel_my_booking', {
        p_booking_id: bookingId,
    });
    if (error) throw error;
    return data;
}

export async function rescheduleBooking(bookingId, newDate, newTime) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('reschedule_my_booking', {
        p_booking_id: bookingId,
        p_new_date: newDate,
        p_new_time: newTime,
    });
    if (error) throw error;
    return data;
}

export function subscribeBookings(userId, onChange) {
    if (!supabase) return () => {};
    const channelName = userId ? `bookings-user-${userId}` : 'bookings-admin';
    const filter = userId ? `user_id=eq.${userId}` : undefined;

    const channel = supabase
        .channel(channelName)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'bookings',
                ...(filter ? { filter } : {}),
            },
            () => {
                onChange?.();
            }
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
}
