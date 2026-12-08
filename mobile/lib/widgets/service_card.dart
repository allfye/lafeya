import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../models/salon_service.dart';
import '../utils/formatters.dart';
import 'lafeya_network_image.dart';

class ServiceCard extends StatelessWidget {
  final SalonServiceItem service;
  final bool isFavorite;
  final VoidCallback onTap;
  final VoidCallback onReserve;
  final VoidCallback onToggleFavorite;

  const ServiceCard({
    super.key,
    required this.service,
    required this.isFavorite,
    required this.onTap,
    required this.onReserve,
    required this.onToggleFavorite,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                LafeyaNetworkImage(
                  imageUrl: service.image,
                  width: double.infinity,
                  height: 136,
                ),
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.transparent,
                          Colors.black.withOpacity(0.18),
                        ],
                      ),
                    ),
                  ),
                ),
                if (service.bestSeller)
                  Positioned(
                    top: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: LafeyaColors.goldAccent,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: const Text(
                        'BEST SELLER',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.8,
                          color: LafeyaColors.softBrown,
                        ),
                      ),
                    ),
                  ),
                Positioned(
                  top: 8,
                  right: 8,
                  child: Material(
                    color: LafeyaColors.surfaceWhite.withOpacity(0.92),
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: onToggleFavorite,
                      child: Padding(
                        padding: const EdgeInsets.all(8),
                        child: Icon(
                          isFavorite ? Icons.favorite : Icons.favorite_border,
                          size: 18,
                          color: isFavorite
                              ? LafeyaColors.dustyRose
                              : LafeyaColors.softBrown,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    service.category.toUpperCase(),
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.1,
                      color: LafeyaColors.dustyRose,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    service.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: LafeyaTheme.displayFont(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Row(
                    children: [
                      const Icon(
                        Icons.star,
                        size: 13,
                        color: LafeyaColors.goldAccent,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        service.rating.toStringAsFixed(1),
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(width: 10),
                      const Icon(
                        Icons.schedule,
                        size: 13,
                        color: LafeyaColors.mutedBrown,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        LafeyaFormatters.duration(service.duration),
                        style: const TextStyle(
                          fontSize: 12,
                          color: LafeyaColors.mutedBrown,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        LafeyaFormatters.rupiah(service.price),
                        style: LafeyaTheme.displayFont(
                          fontSize: 16,
                          color: LafeyaColors.dustyRose,
                        ),
                      ),
                      FilledButton(
                        onPressed: onReserve,
                        style: FilledButton.styleFrom(
                          backgroundColor: LafeyaColors.dustyRose,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 8,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(999),
                          ),
                          minimumSize: Size.zero,
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        child: const Text(
                          'Reservasi',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
