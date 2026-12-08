import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../models/booking.dart';
import '../models/branch.dart';
import '../models/salon_service.dart';
import '../state/app_state.dart';
import '../utils/formatters.dart';
import '../widgets/lafeya_network_image.dart';
import 'booking_screen.dart';
import 'service_detail_screen.dart';

class HomeScreen extends StatelessWidget {
  final AppState appState;
  final VoidCallback onNavigateToCatalog;
  final VoidCallback onNavigateToTicket;
  final VoidCallback onNavigateToProfile;

  const HomeScreen({
    super.key,
    required this.appState,
    required this.onNavigateToCatalog,
    required this.onNavigateToTicket,
    required this.onNavigateToProfile,
  });

  void _openBooking(
    BuildContext context, {
    SalonServiceItem? preselectedService,
    Branch? preselectedBranch,
  }) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => BookingScreen(
          appState: appState,
          initialService: preselectedService,
          initialBranch: preselectedBranch,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final profile = appState.profile;
    final displayName = profile?.displayName ?? 'Tamu';
    final activeBooking = appState.activeBooking;
    final bestSellers =
        appState.services.where((s) => s.bestSeller).toList();
    final featuredServices =
        bestSellers.isNotEmpty ? bestSellers : appState.services.take(6).toList();

    return RefreshIndicator(
      color: LafeyaColors.dustyRose,
      onRefresh: () async {
        await Future.wait([
          appState.loadCatalog(),
          if (appState.isAuthenticated) appState.loadBookings(),
        ]);
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${LafeyaFormatters.greeting()},',
                      style: const TextStyle(
                        fontSize: 13,
                        color: LafeyaColors.mutedBrown,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      displayName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: LafeyaTheme.displayFont(fontSize: 26),
                    ),
                  ],
                ),
              ),
              GestureDetector(
                onTap: onNavigateToProfile,
                child: Container(
                  width: 44,
                  height: 44,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LafeyaColors.terracottaGradient,
                  ),
                  clipBehavior: Clip.antiAlias,
                  alignment: Alignment.center,
                  child: (profile?.avatarUrl ?? '').isNotEmpty
                      ? LafeyaNetworkImage(
                          imageUrl: profile!.avatarUrl,
                          width: 44,
                          height: 44,
                          fallbackIcon: Icons.person,
                        )
                      : Text(
                          displayName.isNotEmpty ? displayName[0] : 'L',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 16,
                          ),
                        ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),

          if (appState.bookingsError != null) ...[
            _ErrorBanner(message: appState.bookingsError!),
            const SizedBox(height: 16),
          ],

          if (appState.loadingBookings && appState.bookings.isEmpty)
            const _LoadingCard(height: 150)
          else if (activeBooking != null)
            _ActiveBookingCard(
              booking: activeBooking,
              onTapTicket: onNavigateToTicket,
            )
          else
            _HeroBookingBanner(
              onReserve: () => _openBooking(context),
            ),

          const SizedBox(height: 26),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Signature Treatments',
                style: LafeyaTheme.displayFont(fontSize: 20),
              ),
              TextButton(
                onPressed: onNavigateToCatalog,
                child: const Text(
                  'Lihat Semua >',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: LafeyaColors.dustyRose,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),

          if (appState.loadingCatalog && appState.services.isEmpty)
            const _LoadingCard(height: 210)
          else if (appState.catalogError != null)
            _ErrorBanner(message: appState.catalogError!)
          else if (featuredServices.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Text(
                  'Belum ada layanan tersedia di database.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: LafeyaColors.mutedBrown),
                ),
              ),
            )
          else
            SizedBox(
              height: 238,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: featuredServices.length,
                separatorBuilder: (_, __) => const SizedBox(width: 12),
                itemBuilder: (context, index) {
                  final service = featuredServices[index];
                  return SizedBox(
                    width: 210,
                    child: Card(
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        onTap: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ServiceDetailScreen(
                                appState: appState,
                                service: service,
                              ),
                            ),
                          );
                        },
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Stack(
                              children: [
                                LafeyaNetworkImage(
                                  imageUrl: service.image,
                                  width: 210,
                                  height: 112,
                                ),
                                if (service.bestSeller)
                                  Positioned(
                                    top: 8,
                                    left: 8,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 3,
                                      ),
                                      decoration: BoxDecoration(
                                        color: LafeyaColors.goldAccent,
                                        borderRadius:
                                            BorderRadius.circular(999),
                                      ),
                                      child: const Text(
                                        'BEST SELLER',
                                        style: TextStyle(
                                          fontSize: 9,
                                          fontWeight: FontWeight.w700,
                                          color: LafeyaColors.softBrown,
                                        ),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                            Padding(
                              padding: const EdgeInsets.all(12),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    service.category.toUpperCase(),
                                    style: const TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                      color: LafeyaColors.dustyRose,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    service.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: LafeyaTheme.displayFont(fontSize: 15),
                                  ),
                                  const SizedBox(height: 4),
                                  Row(
                                    children: [
                                      const Icon(
                                        Icons.star,
                                        size: 12,
                                        color: LafeyaColors.goldAccent,
                                      ),
                                      const SizedBox(width: 3),
                                      Text(
                                        service.rating.toStringAsFixed(1),
                                        style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                      Text(
                                        ' · ${LafeyaFormatters.duration(service.duration)}',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          color: LafeyaColors.mutedBrown,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    LafeyaFormatters.rupiah(service.price),
                                    style: LafeyaTheme.displayFont(
                                      fontSize: 15,
                                      color: LafeyaColors.dustyRose,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),

          if (appState.branches.isNotEmpty) ...[
            const SizedBox(height: 26),
            Text(
              'Cabang LAFEYA',
              style: LafeyaTheme.displayFont(fontSize: 20),
            ),
            const SizedBox(height: 4),
            const Text(
              'Pilih lokasi salon terdekat untuk kunjungan Anda',
              style: TextStyle(fontSize: 12, color: LafeyaColors.mutedBrown),
            ),
            const SizedBox(height: 12),
            ...appState.branches.map(
              (branch) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(24),
                    onTap: () => _openBooking(context, preselectedBranch: branch),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        children: [
                          LafeyaNetworkImage(
                            imageUrl: branch.image,
                            width: 58,
                            height: 58,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  branch.name,
                                  style: LafeyaTheme.displayFont(fontSize: 15),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  branch.address,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: LafeyaColors.mutedBrown,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.location_on_outlined,
                                      size: 13,
                                      color: LafeyaColors.dustyRose,
                                    ),
                                    const SizedBox(width: 3),
                                    Text(
                                      branch.distance.isNotEmpty
                                          ? '${branch.distance} · ${branch.hours}'
                                          : branch.hours,
                                      style: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w600,
                                        color: LafeyaColors.dustyRose,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          const Icon(
                            Icons.chevron_right,
                            color: LafeyaColors.mutedBrown,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _HeroBookingBanner extends StatelessWidget {
  final VoidCallback onReserve;

  const _HeroBookingBanner({required this.onReserve});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(28),
        gradient: LafeyaColors.terracottaGradient,
      ),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.auto_awesome, color: Colors.white, size: 28),
          const SizedBox(height: 10),
          Text(
            'Waktunya Merawat Diri',
            style: LafeyaTheme.displayFont(
              fontSize: 22,
              color: Colors.white,
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Reservasi perawatan premium & rasakan pengalaman salon LAFEYA.',
            style: TextStyle(fontSize: 13, color: Colors.white70, height: 1.45),
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: onReserve,
            style: FilledButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: LafeyaColors.dustyRose,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(999),
              ),
            ),
            icon: const Icon(Icons.calendar_today_outlined, size: 16),
            label: const Text(
              'Reservasi Sekarang',
              style: TextStyle(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

class _ActiveBookingCard extends StatelessWidget {
  final Booking booking;
  final VoidCallback onTapTicket;

  const _ActiveBookingCard({
    required this.booking,
    required this.onTapTicket,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'RESERVASI AKTIF',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1,
                    color: LafeyaColors.dustyRose,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: LafeyaColors.goldAccent.withOpacity(0.18),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    booking.queueStatusLabel,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: LafeyaColors.softBrown,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                LafeyaNetworkImage(
                  imageUrl: booking.serviceImage,
                  width: 68,
                  height: 68,
                  borderRadius: BorderRadius.circular(16),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        booking.serviceName,
                        style: LafeyaTheme.displayFont(fontSize: 16),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'dengan ${booking.stylistName}',
                        style: const TextStyle(
                          fontSize: 12,
                          color: LafeyaColors.mutedBrown,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${LafeyaFormatters.dateLong(booking.bookingDate)} · ${booking.bookingTime}',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const Divider(height: 22),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: LafeyaColors.dustyRose.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    booking.queueNumber,
                    style: LafeyaTheme.displayFont(
                      fontSize: 15,
                      color: LafeyaColors.dustyRose,
                    ),
                  ),
                ),
                TextButton.icon(
                  onPressed: onTapTicket,
                  icon: const Icon(Icons.qr_code_2, size: 18),
                  label: const Text('Lihat Tiket Antrean'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _LoadingCard extends StatelessWidget {
  final double height;
  const _LoadingCard({required this.height});

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      decoration: BoxDecoration(
        color: LafeyaColors.surfaceWhite,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: LafeyaColors.borderCream),
      ),
      alignment: Alignment.center,
      child: const CircularProgressIndicator(color: LafeyaColors.dustyRose),
    );
  }
}

class _ErrorBanner extends StatelessWidget {
  final String message;
  const _ErrorBanner({required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: LafeyaColors.destructiveRed.withOpacity(0.08),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: LafeyaColors.destructiveRed.withOpacity(0.25)),
      ),
      child: Text(
        message,
        style: const TextStyle(fontSize: 12, color: LafeyaColors.destructiveRed),
      ),
    );
  }
}
