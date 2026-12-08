import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../state/app_state.dart';
import '../utils/error_formatter.dart';
import '../widgets/service_card.dart';
import 'booking_screen.dart';
import 'service_detail_screen.dart';

class FavoritesScreen extends StatelessWidget {
  final AppState appState;

  const FavoritesScreen({super.key, required this.appState});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: appState,
      builder: (context, _) {
        final favs = appState.favoriteServices;

        return Scaffold(
          appBar: AppBar(title: const Text('Layanan Favorit')),
          body: RefreshIndicator(
            color: LafeyaColors.dustyRose,
            onRefresh: appState.loadFavorites,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
              children: [
                if (appState.favoritesError != null) ...[
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: LafeyaColors.destructiveRed.withOpacity(0.08),
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: Text(
                      appState.favoritesError!,
                      style: const TextStyle(
                        fontSize: 12,
                        color: LafeyaColors.destructiveRed,
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                ],
                if (favs.isEmpty)
                  const Card(
                    child: Padding(
                      padding: EdgeInsets.all(32),
                      child: Column(
                        children: [
                          Icon(
                            Icons.favorite_border,
                            size: 44,
                            color: LafeyaColors.dustyRose,
                          ),
                          SizedBox(height: 12),
                          Text(
                            'Belum Ada Layanan Favorit',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          SizedBox(height: 6),
                          Text(
                            'Tekan ikon hati pada Katalog Layanan untuk menyimpan perawatan favorit Anda.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 13,
                              color: LafeyaColors.mutedBrown,
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                else
                  ...favs.map(
                    (service) => Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: ServiceCard(
                        service: service,
                        isFavorite: true,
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
                        onReserve: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => BookingScreen(
                                appState: appState,
                                initialService: service,
                              ),
                            ),
                          );
                        },
                        onToggleFavorite: () async {
                          try {
                            await appState.toggleFavorite(service);
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  '${service.name} dihapus dari Favorit',
                                ),
                              ),
                            );
                          } catch (err) {
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                backgroundColor: LafeyaColors.destructiveRed,
                                content: Text(
                                  ErrorFormatter.format(
                                    err,
                                    'Gagal memperbarui favorit.',
                                  ),
                                ),
                              ),
                            );
                          }
                        },
                      ),
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
