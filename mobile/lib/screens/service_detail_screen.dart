import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../models/salon_service.dart';
import '../state/app_state.dart';
import '../utils/error_formatter.dart';
import '../utils/formatters.dart';
import '../widgets/lafeya_network_image.dart';
import 'booking_screen.dart';

class ServiceDetailScreen extends StatelessWidget {
  final AppState appState;
  final SalonServiceItem service;

  const ServiceDetailScreen({
    super.key,
    required this.appState,
    required this.service,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: appState,
      builder: (context, _) {
        final isFav = appState.favoriteIds.contains(service.id);

        return Scaffold(
          appBar: AppBar(
            title: const Text('Detail Layanan'),
            actions: [
              IconButton(
                onPressed: () async {
                  try {
                    final next = await appState.toggleFavorite(service);
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          next
                              ? '${service.name} disimpan ke Favorit'
                              : '${service.name} dihapus dari Favorit',
                        ),
                      ),
                    );
                  } catch (err) {
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        backgroundColor: LafeyaColors.destructiveRed,
                        content: Text(
                          ErrorFormatter.format(err, 'Gagal menyimpan favorit.'),
                        ),
                      ),
                    );
                  }
                },
                icon: Icon(
                  isFav ? Icons.favorite : Icons.favorite_border,
                  color: isFav ? LafeyaColors.dustyRose : LafeyaColors.softBrown,
                ),
              ),
            ],
          ),
          body: ListView(
            padding: const EdgeInsets.only(bottom: 110),
            children: [
              Stack(
                children: [
                  LafeyaNetworkImage(
                    imageUrl: service.image,
                    width: double.infinity,
                    height: 260,
                  ),
                  if (service.bestSeller)
                    Positioned(
                      top: 16,
                      left: 16,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: LafeyaColors.goldAccent,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: const Text(
                          'BEST SELLER',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1,
                            color: LafeyaColors.softBrown,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      service.category.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.2,
                        color: LafeyaColors.dustyRose,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      service.name,
                      style: LafeyaTheme.displayFont(fontSize: 26),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        _MetaPill(
                          icon: Icons.star,
                          iconColor: LafeyaColors.goldAccent,
                          label: '${service.rating.toStringAsFixed(1)} Rating',
                        ),
                        const SizedBox(width: 10),
                        _MetaPill(
                          icon: Icons.schedule,
                          iconColor: LafeyaColors.dustyRose,
                          label: LafeyaFormatters.duration(service.duration),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'Tentang Perawatan',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      service.description.isNotEmpty
                          ? service.description
                          : 'Perawatan salon premium LAFEYA dengan produk berkualitas dan ditangani stylist berpengalaman.',
                      style: const TextStyle(
                        fontSize: 14,
                        height: 1.6,
                        color: LafeyaColors.mutedBrown,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          bottomNavigationBar: Container(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 22),
            decoration: const BoxDecoration(
              color: LafeyaColors.surfaceWhite,
              border: Border(top: BorderSide(color: LafeyaColors.borderCream)),
            ),
            child: SafeArea(
              top: false,
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Harga Layanan',
                          style: TextStyle(
                            fontSize: 11,
                            color: LafeyaColors.mutedBrown,
                          ),
                        ),
                        Text(
                          LafeyaFormatters.rupiah(service.price),
                          style: LafeyaTheme.displayFont(
                            fontSize: 22,
                            color: LafeyaColors.dustyRose,
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton.icon(
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => BookingScreen(
                            appState: appState,
                            initialService: service,
                          ),
                        ),
                      );
                    },
                    style: FilledButton.styleFrom(
                      backgroundColor: LafeyaColors.dustyRose,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 24,
                        vertical: 14,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),
                    icon: const Icon(Icons.calendar_today_outlined, size: 16),
                    label: const Text('Reservasi'),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _MetaPill extends StatelessWidget {
  final IconData icon;
  final Color iconColor;
  final String label;

  const _MetaPill({
    required this.icon,
    required this.iconColor,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: LafeyaColors.secondaryRose,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: iconColor),
          const SizedBox(width: 6),
          Text(
            label,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}
