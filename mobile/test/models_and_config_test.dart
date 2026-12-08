import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:lafeya_mobile/config/supabase_config.dart';
import 'package:lafeya_mobile/models/booking.dart';
import 'package:lafeya_mobile/models/salon_service.dart';
import 'package:lafeya_mobile/models/user_profile.dart';
import 'package:lafeya_mobile/utils/formatters.dart';

void main() {
  group('SupabaseConfig security guard', () {
    test('rejects sb_secret_ keys', () {
      expect(SupabaseConfig.isForbiddenSecretKey('sb_secret_abc123'), isTrue);
    });

    test('rejects service_role JWT', () {
      final header = base64Url.encode(utf8.encode('{"alg":"HS256"}'));
      final payload =
          base64Url.encode(utf8.encode('{"role":"service_role"}'));
      final fakeJwt = '$header.$payload.sig';
      expect(SupabaseConfig.isForbiddenSecretKey(fakeJwt), isTrue);
    });

    test('accepts sb_publishable_ keys', () {
      expect(
        SupabaseConfig.isForbiddenSecretKey('sb_publishable_public123'),
        isFalse,
      );
    });
  });

  group('LAFEYA models and formatters', () {
    test('parses SalonServiceItem and Booking from Supabase JSON', () {
      final service = SalonServiceItem.fromJson({
        'id': 'svc-1',
        'name': 'Bridal Updo Styling',
        'category': 'Hair Styling',
        'price': 850000,
        'duration': 90,
        'rating': 5.0,
        'best_seller': true,
      });
      expect(service.name, 'Bridal Updo Styling');
      expect(service.bestSeller, isTrue);

      final booking = Booking.fromJson({
        'id': 'bk-1',
        'user_id': 'usr-1',
        'branch_name': 'LAFEYA Senopati',
        'service_name': 'Bridal Updo Styling',
        'service_price': 850000,
        'stylist_name': 'Kirana Lestari',
        'booking_date': '2026-12-20',
        'booking_time': '10:00',
        'total_price': 850000,
        'queue_number': 'A-007',
        'queue_status': 'waiting',
      });
      expect(booking.qrPayload, 'LAFEYA-CHECKIN-A-007-bk-1');
      expect(booking.isActiveTicket, isTrue);

      final profile = UserProfile.fromJson({
        'id': 'usr-1',
        'email': 'client@lafeya.id',
        'full_name': 'alya putri',
        'role': 'user',
      });
      expect(profile.displayName, 'Alya putri');
      expect(profile.roleLabel, 'LAFEYA Member');
    });

    test('formats duration and rupiah', () {
      expect(LafeyaFormatters.duration(45), '45 menit');
      expect(LafeyaFormatters.duration(90), '1 jam 30 menit');
      expect(LafeyaFormatters.rupiah(350000), contains('350.000'));
    });
  });
}
