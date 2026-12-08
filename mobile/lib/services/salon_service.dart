import 'package:supabase_flutter/supabase_flutter.dart';
import '../config/supabase_config.dart';
import '../models/branch.dart';
import '../models/salon_service.dart';
import '../models/stylist.dart';

class SalonService {
  SupabaseClient get _client => SupabaseConfig.client;

  Future<List<Branch>> fetchBranches() async {
    final rows = await _client
        .from('branches')
        .select()
        .eq('is_active', true)
        .order('created_at', ascending: true);

    return (rows as List<dynamic>)
        .map((row) => Branch.fromJson(Map<String, dynamic>.from(row as Map)))
        .toList();
  }

  Future<List<SalonServiceItem>> fetchServices() async {
    final rows = await _client
        .from('services')
        .select()
        .eq('is_active', true)
        .order('sort_order', ascending: false)
        .order('created_at', ascending: false);

    return (rows as List<dynamic>)
        .map(
          (row) => SalonServiceItem.fromJson(
            Map<String, dynamic>.from(row as Map),
          ),
        )
        .toList();
  }

  Future<List<Stylist>> fetchStylists() async {
    final rows = await _client
        .from('stylists')
        .select()
        .eq('is_active', true)
        .order('created_at', ascending: true);

    return (rows as List<dynamic>)
        .map((row) => Stylist.fromJson(Map<String, dynamic>.from(row as Map)))
        .toList();
  }
}
