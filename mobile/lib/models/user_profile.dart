class NotificationPrefs {
  final bool reservation;
  final bool queue;
  final bool promo;

  const NotificationPrefs({
    this.reservation = true,
    this.queue = true,
    this.promo = false,
  });

  factory NotificationPrefs.fromJson(Map<String, dynamic>? json) {
    if (json == null) return const NotificationPrefs();
    return NotificationPrefs(
      reservation: json['reservation'] as bool? ?? true,
      queue: json['queue'] as bool? ?? true,
      promo: json['promo'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => {
        'reservation': reservation,
        'queue': queue,
        'promo': promo,
      };

  NotificationPrefs copyWith({
    bool? reservation,
    bool? queue,
    bool? promo,
  }) {
    return NotificationPrefs(
      reservation: reservation ?? this.reservation,
      queue: queue ?? this.queue,
      promo: promo ?? this.promo,
    );
  }
}

class UserProfile {
  final String id;
  final String email;
  final String fullName;
  final String phone;
  final String avatarUrl;
  final String role;
  final NotificationPrefs notificationPrefs;

  const UserProfile({
    required this.id,
    this.email = '',
    this.fullName = '',
    this.phone = '',
    this.avatarUrl = '',
    this.role = 'user',
    this.notificationPrefs = const NotificationPrefs(),
  });

  String get displayName {
    if (fullName.trim().isNotEmpty) {
      final t = fullName.trim();
      return t[0].toUpperCase() + t.substring(1);
    }
    if (email.contains('@')) {
      final base = email.split('@').first.replaceAll(RegExp(r'[._]'), ' ').trim();
      if (base.isNotEmpty) {
        return base[0].toUpperCase() + base.substring(1);
      }
    }
    return 'Tamu';
  }

  String get roleLabel {
    switch (role) {
      case 'owner':
        return 'LAFEYA Owner';
      case 'admin':
        return 'LAFEYA Admin';
      case 'staff':
        return 'LAFEYA Staff';
      default:
        return 'LAFEYA Member';
    }
  }

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    final rawPrefs = json['notification_prefs'];
    return UserProfile(
      id: (json['id'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      fullName: (json['full_name'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      avatarUrl: (json['avatar_url'] ?? '').toString(),
      role: (json['role'] ?? 'user').toString(),
      notificationPrefs: rawPrefs is Map<String, dynamic>
          ? NotificationPrefs.fromJson(rawPrefs)
          : const NotificationPrefs(),
    );
  }
}
