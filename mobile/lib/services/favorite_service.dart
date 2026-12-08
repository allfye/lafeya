import 'package:supabase_flutter/supabase_flutter.dart';
import '../config/supabase_config.dart';

class FavoriteService {
  SupabaseClient get _client => SupabaseConfig.client;

  Future<Set<String>> fetchFavoriteIds(String userId) async {
    if (userId.isEmpty) return {};

    final rows = await _client
        .from('favorites')
        .select('service_id')
        .eq('user_id', userId);

    return (rows as List<dynamic>)
        .map((row) => (row as Map)['service_id']?.toString() ?? '')
        .where((id) => id.isNotEmpty)
        .toSet();
  }

  Future<bool> toggleFavorite({
    required String userId,
    required String serviceId,
    required bool currentlyFavorite,
  }) async {
    if (userId.isEmpty || serviceId.isEmpty) {
      throw ArgumentError('Data pengguna atau layanan tidak lengkap.');
    }

    if (currentlyFavorite) {
      await _client
          .from('favorites')
          .delete()
          .eq('user_id', userId)
          .eq('service_id', serviceId);
      return false;
    }

    try {
      await _client.from('favorites').insert({
        'user_id': userId,
        'service_id': serviceId,
      });
      return true;
    } on PostgrestException catch (err) {
      if (err.code == '23505') {
        return true;
      }
      rethrow;
    }
  }
}
