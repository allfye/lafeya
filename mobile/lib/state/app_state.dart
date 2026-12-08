import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../config/supabase_config.dart';
import '../models/booking.dart';
import '../models/branch.dart';
import '../models/salon_service.dart';
import '../models/stylist.dart';
import '../models/user_profile.dart';
import '../services/auth_service.dart';
import '../services/booking_service.dart';
import '../services/favorite_service.dart';
import '../services/salon_service.dart';
import '../utils/error_formatter.dart';

class AppState extends ChangeNotifier {
  final AuthService authService;
  final SalonService salonService;
  final FavoriteService favoriteService;
  final BookingService bookingService;

  AppState({
    AuthService? authService,
    SalonService? salonService,
    FavoriteService? favoriteService,
    BookingService? bookingService,
  })  : authService = authService ?? AuthService(),
        salonService = salonService ?? SalonService(),
        favoriteService = favoriteService ?? FavoriteService(),
        bookingService = bookingService ?? BookingService();

  StreamSubscription<AuthState>? _authSub;
  RealtimeChannel? _bookingChannel;

  Session? session;
  UserProfile? profile;
  bool loadingAuth = true;
  String? profileError;

  List<Branch> branches = const [];
  List<SalonServiceItem> services = const [];
  List<Stylist> stylists = const [];
  bool loadingCatalog = false;
  String? catalogError;

  List<Booking> bookings = const [];
  bool loadingBookings = false;
  String? bookingsError;

  Set<String> favoriteIds = <String>{};
  String? favoritesError;
  final Set<String> _togglingFavoriteIds = <String>{};

  bool get isAuthenticated => session?.user != null;
  String? get userId => session?.user.id;

  Booking? get activeBooking {
    for (final b in bookings) {
      if (b.isActiveTicket) return b;
    }
    return null;
  }

  List<SalonServiceItem> get favoriteServices =>
      services.where((s) => favoriteIds.contains(s.id)).toList();

  Future<void> initialize() async {
    if (!SupabaseConfig.isConfigured) {
      loadingAuth = false;
      notifyListeners();
      return;
    }

    session = authService.currentSession;
    await loadCatalog();

    if (session != null) {
      await _onAuthenticatedSession(session!);
    }

    loadingAuth = false;
    notifyListeners();

    _authSub?.cancel();
    _authSub = authService.onAuthStateChange.listen((data) async {
      final nextSession = data.session;
      session = nextSession;

      if (nextSession != null) {
        await _onAuthenticatedSession(nextSession);
      } else {
        await _clearUserData();
      }
      loadingAuth = false;
      notifyListeners();
    });
  }

  Future<void> _onAuthenticatedSession(Session activeSession) async {
    final uid = activeSession.user.id;
    await Future.wait([
      loadProfile(uid),
      loadBookings(uid),
      loadFavorites(uid),
    ]);
    _subscribeBookings(uid);
  }

  Future<void> _clearUserData() async {
    await bookingService.unsubscribe(_bookingChannel);
    _bookingChannel = null;
    profile = null;
    profileError = null;
    bookings = const [];
    bookingsError = null;
    favoriteIds = <String>{};
    favoritesError = null;
  }

  void _subscribeBookings(String uid) {
    bookingService.unsubscribe(_bookingChannel);
    _bookingChannel = bookingService.subscribeUserBookings(uid, () {
      loadBookings(uid);
    });
  }

  Future<void> loadCatalog() async {
    loadingCatalog = true;
    catalogError = null;
    notifyListeners();

    try {
      final results = await Future.wait([
        salonService.fetchBranches(),
        salonService.fetchServices(),
        salonService.fetchStylists(),
      ]);
      branches = results[0] as List<Branch>;
      services = results[1] as List<SalonServiceItem>;
      stylists = results[2] as List<Stylist>;
    } catch (err) {
      catalogError = ErrorFormatter.format(err, 'Gagal memuat data katalog.');
    } finally {
      loadingCatalog = false;
      notifyListeners();
    }
  }

  Future<void> loadProfile([String? overrideUid]) async {
    final uid = overrideUid ?? userId;
    if (uid == null) return;
    profileError = null;

    try {
      final loaded = await authService.getProfile(uid);
      if (loaded != null) {
        profile = loaded;
      } else {
        final authUser = session?.user;
        profile = UserProfile(
          id: uid,
          email: authUser?.email ?? '',
          fullName:
              authUser?.userMetadata?['full_name']?.toString() ?? '',
          avatarUrl:
              authUser?.userMetadata?['avatar_url']?.toString() ?? '',
        );
      }
    } catch (err) {
      profileError = ErrorFormatter.format(err, 'Gagal memuat profil.');
    }
    notifyListeners();
  }

  Future<void> loadBookings([String? overrideUid]) async {
    final uid = overrideUid ?? userId;
    if (uid == null) return;

    loadingBookings = true;
    bookingsError = null;
    notifyListeners();

    try {
      bookings = await bookingService.fetchMyBookings(uid);
    } catch (err) {
      bookingsError = ErrorFormatter.format(err, 'Gagal memuat reservasi.');
    } finally {
      loadingBookings = false;
      notifyListeners();
    }
  }

  Future<void> loadFavorites([String? overrideUid]) async {
    final uid = overrideUid ?? userId;
    if (uid == null) return;
    favoritesError = null;

    try {
      favoriteIds = await favoriteService.fetchFavoriteIds(uid);
    } catch (err) {
      favoritesError =
          ErrorFormatter.format(err, 'Gagal memuat layanan favorit.');
    }
    notifyListeners();
  }

  Future<bool> toggleFavorite(SalonServiceItem service) async {
    final uid = userId;
    if (uid == null) {
      throw StateError('Silakan masuk terlebih dahulu untuk menyimpan favorit.');
    }
    if (_togglingFavoriteIds.contains(service.id)) {
      return favoriteIds.contains(service.id);
    }

    _togglingFavoriteIds.add(service.id);
    final wasFav = favoriteIds.contains(service.id);
    final optimistic = Set<String>.from(favoriteIds);
    if (wasFav) {
      optimistic.remove(service.id);
    } else {
      optimistic.add(service.id);
    }
    favoriteIds = optimistic;
    favoritesError = null;
    notifyListeners();

    try {
      final savedState = await favoriteService.toggleFavorite(
        userId: uid,
        serviceId: service.id,
        currentlyFavorite: wasFav,
      );
      return savedState;
    } catch (err) {
      final rollback = Set<String>.from(favoriteIds);
      if (wasFav) {
        rollback.add(service.id);
      } else {
        rollback.remove(service.id);
      }
      favoriteIds = rollback;
      favoritesError = ErrorFormatter.format(err, 'Gagal menyimpan favorit.');
      notifyListeners();
      rethrow;
    } finally {
      _togglingFavoriteIds.remove(service.id);
    }
  }

  Future<void> signOut() async {
    await authService.signOut();
    await _clearUserData();
    session = null;
    notifyListeners();
  }

  @override
  void dispose() {
    _authSub?.cancel();
    bookingService.unsubscribe(_bookingChannel);
    super.dispose();
  }
}
