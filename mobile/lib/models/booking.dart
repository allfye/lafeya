class Booking {
  final String id;
  final String userId;
  final String? branchId;
  final String? serviceId;
  final String? stylistId;

  final String branchName;
  final String branchAddress;
  final String serviceName;
  final String serviceCategory;
  final int servicePrice;
  final int serviceDuration;
  final String serviceImage;
  final String stylistName;
  final String stylistSpecialization;
  final String stylistImage;

  final String bookingDate;
  final String bookingTime;
  final int totalPrice;

  final String status;
  final String queueNumber;
  final int queuePosition;
  final int estimatedWaitMinutes;
  final String queueStatus;
  final String notes;
  final String? checkedInAt;
  final String? completedAt;
  final String? createdAt;

  const Booking({
    required this.id,
    required this.userId,
    this.branchId,
    this.serviceId,
    this.stylistId,
    required this.branchName,
    this.branchAddress = '',
    required this.serviceName,
    this.serviceCategory = '',
    required this.servicePrice,
    this.serviceDuration = 60,
    this.serviceImage = '',
    required this.stylistName,
    this.stylistSpecialization = '',
    this.stylistImage = '',
    required this.bookingDate,
    required this.bookingTime,
    required this.totalPrice,
    this.status = 'active',
    required this.queueNumber,
    this.queuePosition = 1,
    this.estimatedWaitMinutes = 0,
    this.queueStatus = 'waiting',
    this.notes = '',
    this.checkedInAt,
    this.completedAt,
    this.createdAt,
  });

  bool get isCompleted => status == 'completed' || queueStatus == 'completed';
  bool get isCancelled => status == 'cancelled';
  bool get isActiveTicket => status == 'active' && queueStatus != 'completed';

  String get qrPayload => 'LAFEYA-CHECKIN-$queueNumber-$id';

  String get queueStatusLabel {
    switch (queueStatus) {
      case 'in_progress':
        return 'Dipanggil';
      case 'ready':
        return 'Check-in';
      case 'completed':
        return 'Selesai';
      default:
        return 'Dalam Antrean';
    }
  }

  factory Booking.fromJson(Map<String, dynamic> json) {
    return Booking(
      id: (json['id'] ?? '').toString(),
      userId: (json['user_id'] ?? '').toString(),
      branchId: json['branch_id']?.toString(),
      serviceId: json['service_id']?.toString(),
      stylistId: json['stylist_id']?.toString(),
      branchName: (json['branch_name'] ?? '').toString(),
      branchAddress: (json['branch_address'] ?? '').toString(),
      serviceName: (json['service_name'] ?? '').toString(),
      serviceCategory: (json['service_category'] ?? '').toString(),
      servicePrice: (json['service_price'] as num?)?.toInt() ?? 0,
      serviceDuration: (json['service_duration'] as num?)?.toInt() ?? 60,
      serviceImage: (json['service_image'] ?? '').toString(),
      stylistName: (json['stylist_name'] ?? '').toString(),
      stylistSpecialization: (json['stylist_specialization'] ?? '').toString(),
      stylistImage: (json['stylist_image'] ?? '').toString(),
      bookingDate: (json['booking_date'] ?? '').toString(),
      bookingTime: (json['booking_time'] ?? '').toString(),
      totalPrice: (json['total_price'] as num?)?.toInt() ?? 0,
      status: (json['status'] ?? 'active').toString(),
      queueNumber: (json['queue_number'] ?? 'A-001').toString(),
      queuePosition: (json['queue_position'] as num?)?.toInt() ?? 1,
      estimatedWaitMinutes:
          (json['estimated_wait_minutes'] as num?)?.toInt() ?? 0,
      queueStatus: (json['queue_status'] ?? 'waiting').toString(),
      notes: (json['notes'] ?? '').toString(),
      checkedInAt: json['checked_in_at']?.toString(),
      completedAt: json['completed_at']?.toString(),
      createdAt: json['created_at']?.toString(),
    );
  }
}

class AvailableSlotsResult {
  final bool isClosed;
  final String closeReason;
  final List<String> unavailableSlots;

  const AvailableSlotsResult({
    this.isClosed = false,
    this.closeReason = '',
    this.unavailableSlots = const [],
  });

  factory AvailableSlotsResult.fromJson(Map<String, dynamic> json) {
    final rawSlots = json['unavailable_slots'];
    final List<String> slots = rawSlots is List
        ? rawSlots.map((e) => e.toString()).toList()
        : const [];

    return AvailableSlotsResult(
      isClosed: json['is_closed'] as bool? ?? false,
      closeReason: (json['close_reason'] ?? '').toString(),
      unavailableSlots: slots,
    );
  }
}
