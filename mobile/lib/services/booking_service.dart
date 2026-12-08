import 'package:supabase_flutter/supabase_flutter.dart';
import '../config/supabase_config.dart';
import '../models/booking.dart';

class BookingService {
  SupabaseClient get _client => SupabaseConfig.client;

  Future<List<Booking>> fetchMyBookings(String userId) async {
    final rows = await _client
        .from('bookings')
        .select()
        .eq('user_id', userId)
        .order('created_at', ascending: false)
        .limit(50);

    return (rows as List<dynamic>)
        .map((row) => Booking.fromJson(Map<String, dynamic>.from(row as Map)))
        .toList();
  }

  Future<AvailableSlotsResult> getAvailableSlots({
    required String branchId,
    String? stylistId,
    required String bookingDate,
  }) async {
    if (branchId.isEmpty || bookingDate.isEmpty) {
      return const AvailableSlotsResult();
    }

    final result = await _client.rpc(
      'get_available_slots',
      params: {
        'p_branch_id': branchId,
        'p_stylist_id': stylistId,
        'p_booking_date': bookingDate,
      },
    );

    if (result is Map) {
      return AvailableSlotsResult.fromJson(Map<String, dynamic>.from(result));
    }
    return const AvailableSlotsResult();
  }

  Future<Booking> createBooking({
    required String branchId,
    required String serviceId,
    required String stylistId,
    required String bookingDate,
    required String bookingTime,
    String notes = '',
  }) async {
    final result = await _client.rpc(
      'create_booking_atomic',
      params: {
        'p_branch_id': branchId,
        'p_service_id': serviceId,
        'p_stylist_id': stylistId,
        'p_booking_date': bookingDate,
        'p_booking_time': bookingTime,
        'p_notes': notes,
      },
    );

    return Booking.fromJson(Map<String, dynamic>.from(result as Map));
  }

  Future<Booking> cancelBooking(String bookingId) async {
    final result = await _client.rpc(
      'cancel_my_booking',
      params: {'p_booking_id': bookingId},
    );
    return Booking.fromJson(Map<String, dynamic>.from(result as Map));
  }

  Future<Booking> rescheduleBooking({
    required String bookingId,
    required String newDate,
    required String newTime,
  }) async {
    final result = await _client.rpc(
      'reschedule_my_booking',
      params: {
        'p_booking_id': bookingId,
        'p_new_date': newDate,
        'p_new_time': newTime,
      },
    );
    return Booking.fromJson(Map<String, dynamic>.from(result as Map));
  }

  RealtimeChannel subscribeUserBookings(
    String userId,
    void Function() onChanged,
  ) {
    final channel = _client
        .channel('mobile-bookings-user-$userId')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'bookings',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'user_id',
            value: userId,
          ),
          callback: (_) => onChanged(),
        )
        .subscribe();

    return channel;
  }

  Future<void> unsubscribe(RealtimeChannel? channel) async {
    if (channel != null) {
      await _client.removeChannel(channel);
    }
  }
}
