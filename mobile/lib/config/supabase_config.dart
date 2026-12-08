import 'dart:convert';
import 'package:supabase_flutter/supabase_flutter.dart';

class SupabaseConfig {
  SupabaseConfig._();

  static const String _urlPrimary = String.fromEnvironment('SUPABASE_URL');
  static const String _urlVite = String.fromEnvironment('VITE_SUPABASE_URL');
  static const String _keyPrimary = String.fromEnvironment('SUPABASE_ANON_KEY');
  static const String _keyVite = String.fromEnvironment('VITE_SUPABASE_ANON_KEY');

  static const String oauthRedirectUrl = 'com.lafeya.mobile://login-callback';

  static String get url {
    final candidate = _urlPrimary.trim().isNotEmpty ? _urlPrimary : _urlVite;
    return candidate.trim();
  }

  static String get publishableKey {
    final candidate = _keyPrimary.trim().isNotEmpty ? _keyPrimary : _keyVite;
    return candidate.trim();
  }

  static bool isForbiddenSecretKey(String key) {
    final trimmed = key.trim();
    if (trimmed.isEmpty) return false;
    if (trimmed.startsWith('sb_secret_')) return true;

    if (trimmed.startsWith('eyJ')) {
      final parts = trimmed.split('.');
      if (parts.length == 3) {
        try {
          final normalized = base64Url.normalize(parts[1]);
          final decoded = utf8.decode(base64Url.decode(normalized));
          final payload = jsonDecode(decoded);
          if (payload is Map<String, dynamic> &&
              payload['role'] == 'service_role') {
            return true;
          }
        } catch (_) {
          return false;
        }
      }
    }
    return false;
  }

  static bool get hasForbiddenKey => isForbiddenSecretKey(publishableKey);

  static bool get hasValidUrl {
    final value = url;
    if (value.isEmpty) return false;
    final lower = value.toLowerCase();
    return (lower.startsWith('https://') || lower.startsWith('http://')) &&
        !value.contains('YOUR_PROJECT_ID');
  }

  static bool get hasValidKey {
    final key = publishableKey;
    return key.isNotEmpty &&
        !key.contains('YOUR_SUPABASE_') &&
        !hasForbiddenKey;
  }

  static bool get isConfigured => hasValidUrl && hasValidKey;

  static String? get configurationError {
    if (hasForbiddenKey) {
      return 'Konfigurasi ditolak: Secret Key (sb_secret_ / service_role) tidak boleh digunakan di aplikasi mobile. Gunakan Publishable Key.';
    }
    if (!isConfigured) {
      return 'Konfigurasi Supabase belum diisi. Jalankan aplikasi dengan --dart-define-from-file=../.env atau set SUPABASE_URL & SUPABASE_ANON_KEY.';
    }
    return null;
  }

  static bool _initialized = false;

  static Future<void> initialize() async {
    final error = configurationError;
    if (error != null) {
      throw StateError(error);
    }
    if (_initialized) return;

    await Supabase.initialize(
      url: url,
      publishableKey: publishableKey,
      authOptions: const FlutterAuthClientOptions(
        authFlowType: AuthFlowType.pkce,
      ),
    );
    _initialized = true;
  }

  static SupabaseClient get client => Supabase.instance.client;
}
