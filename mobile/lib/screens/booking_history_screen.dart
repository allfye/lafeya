import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../models/booking.dart';
import '../state/app_state.dart';
import '../utils/formatters.dart';
import '../widgets/lafeya_network_image.dart';
import 'booking_screen.dart';

enum _HistoryFilter { all, active, completed, cancelled }

class BookingHistoryScreen extends StatefulWidget {
  final AppState appState;

  const BookingHistoryScreen({super.key, required this.appState});

  @override
  State<BookingHistoryScreen> createState() => _BookingHistoryScreenState();
}

class _BookingHistoryScreenState extends State<BookingHistoryScreen> {
  _HistoryFilter _filter = _HistoryFilter.all;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.appState,
      builder: (context, _) {
        final filtered = widget.appState.bookings.where((b) {
          switch (_filter) {
            case _HistoryFilter.active:
              return !b.isCompleted && !b.isCancelled;
            case _HistoryFilter.completed:
              return b.isCompleted;
            case _HistoryFilter.cancelled:
              return b.isCancelled;
            case _HistoryFilter.all:
              return true;
          }
        }).toList();

        return Scaffold(
          appBar: AppBar(title: const Text('Riwayat Reservasi & Perawatan')),
          body: RefreshIndicator(
            color: LafeyaColors.dustyRose,
            onRefresh: widget.appState.loadBookings,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
              children: [
                SizedBox(
                  height: 38,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      _FilterChipItem(
                        label: 'Semua',
                        selected: _filter == _HistoryFilter.all,
                        onTap: () =>
                            setState(() => _filter = _HistoryFilter.all),
                      ),
                      const SizedBox(width: 8),
                      _FilterChipItem(
                        label: 'Aktif',
                        selected: _filter == _HistoryFilter.active,
                        onTap: () =>
                            setState(() => _filter = _HistoryFilter.active),
                      ),
                      const SizedBox(width: 8),
                      _FilterChipItem(
                        label: 'Selesai',
                        selected: _filter == _HistoryFilter.completed,
                        onTap: () =>
                            setState(() => _filter = _HistoryFilter.completed),
                      ),
                      const SizedBox(width: 8),
                      _FilterChipItem(
                        label: 'Dibatalkan',
                        selected: _filter == _HistoryFilter.cancelled,
                        onTap: () =>
                            setState(() => _filter = _HistoryFilter.cancelled),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                if (widget.appState.loadingBookings &&
                    widget.appState.bookings.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(40),
                    child: Center(
                      child: CircularProgressIndicator(
                        color: LafeyaColors.dustyRose,
                      ),
                    ),
                  )
                else if (filtered.isEmpty)
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(28),
                      child: Column(
                        children: [
                          const Icon(
                            Icons.history,
                            size: 40,
                            color: LafeyaColors.mutedBrown,
                          ),
                          const SizedBox(height: 10),
                          Text(
                            widget.appState.bookings.isEmpty
                                ? 'Belum ada riwayat reservasi.'
                                : 'Tidak ada reservasi untuk filter ini.',
                            style: const TextStyle(
                              fontSize: 13,
                              color: LafeyaColors.mutedBrown,
                            ),
                          ),
                          if (widget.appState.bookings.isEmpty) ...[
                            const SizedBox(height: 14),
                            ElevatedButton(
                              onPressed: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => BookingScreen(
                                      appState: widget.appState,
                                    ),
                                  ),
                                );
                              },
                              child: const Text('Buat Reservasi'),
                            ),
                          ],
                        ],
                      ),
                    ),
                  )
                else
                  ...filtered.map((booking) => _BookingItemCard(booking: booking)),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _FilterChipItem extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _FilterChipItem({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      label: Text(label),
      selected: selected,
      onSelected: (_) => onTap(),
      selectedColor: LafeyaColors.dustyRose,
      backgroundColor: LafeyaColors.surfaceWhite,
      labelStyle: TextStyle(
        fontSize: 12,
        fontWeight: FontWeight.w600,
        color: selected ? Colors.white : LafeyaColors.softBrown,
      ),
      shape: const StadiumBorder(),
      showCheckmark: false,
    );
  }
}

class _BookingItemCard extends StatelessWidget {
  final Booking booking;

  const _BookingItemCard({required this.booking});

  @override
  Widget build(BuildContext context) {
    final Color statusColor;
    final String statusText;
    if (booking.isCancelled) {
      statusColor = LafeyaColors.destructiveRed;
      statusText = 'Dibatalkan';
    } else if (booking.isCompleted) {
      statusColor = LafeyaColors.successGreen;
      statusText = 'Selesai';
    } else {
      statusColor = LafeyaColors.goldAccent;
      statusText = 'Aktif · ${booking.queueNumber}';
    }

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              LafeyaNetworkImage(
                imageUrl: booking.serviceImage,
                width: 56,
                height: 56,
                borderRadius: BorderRadius.circular(14),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      booking.serviceName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: LafeyaTheme.displayFont(fontSize: 15),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${LafeyaFormatters.dateLong(booking.bookingDate)} · ${booking.bookingTime}',
                      style: const TextStyle(
                        fontSize: 12,
                        color: LafeyaColors.mutedBrown,
                      ),
                    ),
                    Text(
                      '${booking.branchName} · ${booking.stylistName}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11,
                        color: LafeyaColors.mutedBrown,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    LafeyaFormatters.rupiah(booking.totalPrice),
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: LafeyaColors.dustyRose,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: statusColor.withOpacity(0.14),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      statusText,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: statusColor,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
