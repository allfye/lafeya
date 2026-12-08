import 'package:supabase_flutter/supabase_flutter.dart';

class ErrorFormatter {
  ErrorFormatter._();

  static String format(Object error, [String fallback = 'Terjadi kesalahan.']) {
    if (error is AuthException) {
      final msg = error.message;
      final lower = msg.toLowerCase();
      if (lower.contains('invalid login credentials')) {
        return 'Email atau password salah. Silakan periksa kembali.';
      }
      if (lower.contains('email not confirmed')) {
        return 'Email belum terverifikasi. Silakan periksa kotak masuk email Anda.';
      }
      if (lower.contains('user already registered')) {
        return 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.';
      }
      if (lower.contains('rate limit') ||
          lower.contains('too many requests') ||
          lower.contains('over_email_send_rate_limit')) {
        return 'Terlalu banyak permintaan. Mohon tunggu beberapa saat lalu coba lagi.';
      }
      if (lower.contains('provider is not enabled')) {
        return 'Login Google belum diaktifkan di Supabase Dashboard (Authentication -> Providers -> Google).';
      }
      return msg.isNotEmpty ? msg : fallback;
    }

    if (error is PostgrestException) {
      if (error.code == '42501') {
        return 'Akses ditolak oleh policy database Supabase (permission denied).';
      }
      return error.message.isNotEmpty ? error.message : fallback;
    }

    final raw = error.toString().replaceFirst('Exception: ', '').trim();
    return raw.isNotEmpty ? raw : fallback;
  }
}
