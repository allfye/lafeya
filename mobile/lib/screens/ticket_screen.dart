import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../config/app_theme.dart';
import '../models/booking.dart';
import '../state/app_state.dart';
import '../utils/error_formatter.dart';
import '../utils/formatters.dart';
import '../widgets/lafeya_network_image.dart';
import 'booking_screen.dart';

class TicketScreen extends StatelessWidget {
  final AppState appState;

  const TicketScreen({super.key, required this.appState});

  static const List<({String key, String label})> _queueSteps = [
    (key: 'waiting', label: 'Menunggu'),
    (key: 'in_progress', label: 'Dipanggil'),
    (key: 'ready', label: 'Check-in'),
    (key: 'completed', label: 'Selesai'),
  ];

  Future<void> _openRescheduleDialog(
    BuildContext context,
    Booking booking,
  ) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: LafeyaColors.surfaceWhite,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (_) => _RescheduleSheet(appState: appState, booking: booking),
    );
  }

  Future<void> _confirmCancel(BuildContext context, Booking booking) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: LafeyaColors.surfaceWhite,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        title: Text(
          'Batalkan Reservasi?',
          style: LafeyaTheme.displayFont(fontSize: 20),
        ),
        content: Text(
          'Reservasi ${booking.serviceName} (${booking.queueNumber}) akan dibatalkan.',
          style: const TextStyle(color: LafeyaColors.mutedBrown),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Kembali'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: FilledButton.styleFrom(
              backgroundColor: LafeyaColors.destructiveRed,
            ),
            child: const Text('Ya, Batalkan'),
          ),
        ],
      ),
    );

    if (confirmed != true || !context.mounted) return;

    try {
      await appState.bookingService.cancelBooking(booking.id);
      await appState.loadBookings();
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Reservasi berhasil dibatalkan.')),
      );
    } catch (err) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: LafeyaColors.destructiveRed,
          content: Text(
            ErrorFormatter.format(err, 'Gagal membatalkan reservasi.'),
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final booking = appState.activeBooking;

    if (appState.loadingBookings && appState.bookings.isEmpty) {
      return const Center(
        child: CircularProgressIndicator(color: LafeyaColors.dustyRose),
      );
    }

    if (appState.bookingsError != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    appState.bookingsError!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: LafeyaColors.destructiveRed),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton(
                    onPressed: appState.loadBookings,
                    child: const Text('Muat Ulang'),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    if (booking == null) {
      return ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 108),
        children: [
          Text(
            'Tiket Antrean',
            style: LafeyaTheme.displayFont(fontSize: 26),
          ),
          const SizedBox(height: 2),
          const Text(
            'Pantau antrean reservasi Anda',
            style: TextStyle(fontSize: 13, color: LafeyaColors.mutedBrown),
          ),
          const SizedBox(height: 28),
          Card(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 38),
              child: Column(
                children: [
                  Container(
                    width: 72,
                    height: 72,
                    decoration: const BoxDecoration(
                      color: LafeyaColors.mutedCream,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.confirmation_number_outlined,
                      size: 34,
                      color: LafeyaColors.mutedBrown,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Belum Ada Antrean Aktif',
                    style: LafeyaTheme.displayFont(fontSize: 20),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Reservasi layanan untuk mendapatkan nomor antrean digital & QR check-in.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 13,
                      color: LafeyaColors.mutedBrown,
                    ),
                  ),
                  const SizedBox(height: 20),
                  ElevatedButton(
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => BookingScreen(appState: appState),
                        ),
                      );
                    },
                    child: const Text('Buat Reservasi'),
                  ),
                ],
              ),
            ),
          ),
        ],
      );
    }

    final currentIdx = _queueSteps
        .indexWhere((s) => s.key == booking.queueStatus)
        .clamp(0, _queueSteps.length - 1);

    return RefreshIndicator(
      color: LafeyaColors.dustyRose,
      onRefresh: appState.loadBookings,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 108),
        children: [
          Text(
            'Tiket Antrean',
            style: LafeyaTheme.displayFont(fontSize: 26),
          ),
          const SizedBox(height: 2),
          const Text(
            'Pembaruan antrean real-time',
            style: TextStyle(fontSize: 13, color: LafeyaColors.mutedBrown),
          ),
          const SizedBox(height: 18),

          Container(
            decoration: BoxDecoration(
              gradient: LafeyaColors.terracottaGradient,
              borderRadius: BorderRadius.circular(28),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 26),
            child: Column(
              children: [
                const Text(
                  'NOMOR ANTREAN',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 2.2,
                    color: Colors.white70,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  booking.queueNumber,
                  style: LafeyaTheme.displayFont(
                    fontSize: 52,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 20,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.16),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Column(
                        children: [
                          const Text(
                            'POSISI',
                            style: TextStyle(
                              fontSize: 9,
                              letterSpacing: 1,
                              color: Colors.white70,
                            ),
                          ),
                          Text(
                            '#${booking.queuePosition}',
                            style: LafeyaTheme.displayFont(
                              fontSize: 17,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(width: 24),
                      Column(
                        children: [
                          const Text(
                            'ESTIMASI',
                            style: TextStyle(
                              fontSize: 9,
                              letterSpacing: 1,
                              color: Colors.white70,
                            ),
                          ),
                          Text(
                            '${booking.estimatedWaitMinutes} menit',
                            style: LafeyaTheme.displayFont(
                              fontSize: 17,
                              color: Colors.white,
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

          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Status Antrean',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: List.generate(_queueSteps.length, (i) {
                      final done = i <= currentIdx;
                      return Expanded(
                        child: Column(
                          children: [
                            CircleAvatar(
                              radius: 16,
                              backgroundColor: done
                                  ? LafeyaColors.dustyRose
                                  : LafeyaColors.mutedCream,
                              child: i < currentIdx
                                  ? const Icon(
                                      Icons.check,
                                      size: 16,
                                      color: Colors.white,
                                    )
                                  : Text(
                                      '${i + 1}',
                                      style: TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                        color: done
                                            ? Colors.white
                                            : LafeyaColors.mutedBrown,
                                      ),
                                    ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              _queueSteps[i].label,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight:
                                    done ? FontWeight.w700 : FontWeight.w500,
                                color: done
                                    ? LafeyaColors.softBrown
                                    : LafeyaColors.mutedBrown,
                              ),
                            ),
                          ],
                        ),
                      );
                    }),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.qr_code_2, size: 18),
                      SizedBox(width: 6),
                      Text(
                        'QR Check-in',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    booking.queueStatus == 'ready'
                        ? 'Anda sudah berhasil melakukan check-in di salon.'
                        : 'Tunjukkan kode ini kepada petugas saat tiba di salon',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 12,
                      color: LafeyaColors.mutedBrown,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: LafeyaColors.creamBackground,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: LafeyaColors.borderCream),
                    ),
                    child: QrImageView(
                      data: booking.qrPayload,
                      version: QrVersions.auto,
                      size: 190,
                      eyeStyle: const QrEyeStyle(
                        eyeShape: QrEyeShape.square,
                        color: LafeyaColors.softBrown,
                      ),
                      dataModuleStyle: const QrDataModuleStyle(
                        dataModuleShape: QrDataModuleShape.square,
                        color: LafeyaColors.softBrown,
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  SelectableText(
                    booking.qrPayload,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 10,
                      fontFamily: 'monospace',
                      color: LafeyaColors.mutedBrown,
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  Row(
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
                              booking.serviceCategory.toUpperCase(),
                              style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: LafeyaColors.dustyRose,
                              ),
                            ),
                            Text(
                              booking.serviceName,
                              style: LafeyaTheme.displayFont(fontSize: 16),
                            ),
                            Text(
                              'dengan ${booking.stylistName}',
                              style: const TextStyle(
                                fontSize: 12,
                                color: LafeyaColors.mutedBrown,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const Divider(height: 22),
                  Row(
                    children: [
                      const Icon(
                        Icons.calendar_today_outlined,
                        size: 16,
                        color: LafeyaColors.dustyRose,
                      ),
                      const SizedBox(width: 10),
                      Text(
                        '${LafeyaFormatters.dateLong(booking.bookingDate)} · ${booking.bookingTime} WIB',
                        style: const TextStyle(fontSize: 13),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(
                        Icons.location_on_outlined,
                        size: 16,
                        color: LafeyaColors.dustyRose,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              booking.branchName,
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            if (booking.branchAddress.isNotEmpty)
                              Text(
                                booking.branchAddress,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: LafeyaColors.mutedBrown,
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
                      const Text(
                        'Total',
                        style: TextStyle(color: LafeyaColors.mutedBrown),
                      ),
                      Text(
                        LafeyaFormatters.rupiah(booking.totalPrice),
                        style: LafeyaTheme.displayFont(
                          fontSize: 18,
                          color: LafeyaColors.dustyRose,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          if (booking.queueStatus == 'waiting') ...[
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _confirmCancel(context, booking),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: LafeyaColors.destructiveRed,
                      side: const BorderSide(color: LafeyaColors.destructiveRed),
                    ),
                    icon: const Icon(Icons.close, size: 18),
                    label: const Text('Batalkan'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: () => _openRescheduleDialog(context, booking),
                    icon: const Icon(Icons.refresh, size: 18),
                    label: const Text('Ubah Jadwal'),
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _RescheduleSheet extends StatefulWidget {
  final AppState appState;
  final Booking booking;

  const _RescheduleSheet({
    required this.appState,
    required this.booking,
  });

  @override
  State<_RescheduleSheet> createState() => _RescheduleSheetState();
}

class _RescheduleSheetState extends State<_RescheduleSheet> {
  String? _newDate;
  String? _newTime;
  AvailableSlotsResult _slotInfo = const AvailableSlotsResult();
  bool _loadingSlots = false;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _newDate = widget.booking.bookingDate;
    _loadSlots();
  }

  Future<void> _loadSlots() async {
    if (widget.booking.branchId == null || _newDate == null) return;
    setState(() => _loadingSlots = true);
    try {
      final result = await widget.appState.bookingService.getAvailableSlots(
        branchId: widget.booking.branchId!,
        stylistId: widget.booking.stylistId,
        bookingDate: _newDate!,
      );
      if (!mounted) return;
      setState(() => _slotInfo = result);
    } catch (_) {
      if (!mounted) return;
      setState(() => _slotInfo = const AvailableSlotsResult());
    } finally {
      if (mounted) setState(() => _loadingSlots = false);
    }
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final initial = _newDate != null
        ? (DateTime.tryParse(_newDate!) ?? today)
        : today;

    final picked = await showDatePicker(
      context: context,
      initialDate: initial.isBefore(today) ? today : initial,
      firstDate: today,
      lastDate: today.add(const Duration(days: 60)),
    );
    if (picked == null) return;
    setState(() {
      _newDate = LafeyaFormatters.toIsoDate(picked);
      _newTime = null;
      _error = null;
    });
    await _loadSlots();
  }

  Future<void> _saveReschedule() async {
    if (_newDate == null || _newTime == null) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final updated = await widget.appState.bookingService.rescheduleBooking(
        bookingId: widget.booking.id,
        newDate: _newDate!,
        newTime: _newTime!,
      );
      await widget.appState.loadBookings();
      if (!mounted) return;
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Jadwal diperbarui! Nomor antrean: ${updated.queueNumber}',
          ),
        ),
      );
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = ErrorFormatter.format(err, 'Gagal mengubah jadwal.');
      });
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isSame = _newDate == widget.booking.bookingDate &&
        _newTime == widget.booking.bookingTime;

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          20,
          20,
          20 + MediaQuery.of(context).viewInsets.bottom,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Ubah Jadwal Reservasi',
              style: LafeyaTheme.displayFont(fontSize: 20),
            ),
            const SizedBox(height: 6),
            Text(
              '${widget.booking.branchName} · ${widget.booking.serviceName}',
              style: const TextStyle(
                fontSize: 12,
                color: LafeyaColors.mutedBrown,
              ),
            ),
            const SizedBox(height: 16),
            if (_error != null) ...[
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: LafeyaColors.destructiveRed.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  _error!,
                  style: const TextStyle(
                    fontSize: 12,
                    color: LafeyaColors.destructiveRed,
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ],
            OutlinedButton.icon(
              onPressed: _pickDate,
              icon: const Icon(Icons.calendar_today_outlined, size: 16),
              label: Text(
                _newDate != null
                    ? LafeyaFormatters.dateLong(_newDate)
                    : 'Pilih Tanggal Baru',
              ),
            ),
            const SizedBox(height: 14),
            if (_loadingSlots)
              const Padding(
                padding: EdgeInsets.all(20),
                child: Center(
                  child: CircularProgressIndicator(
                    color: LafeyaColors.dustyRose,
                  ),
                ),
              )
            else if (_slotInfo.isClosed)
              Text(
                _slotInfo.closeReason.isNotEmpty
                    ? _slotInfo.closeReason
                    : 'Tanggal yang dipilih sedang libur.',
                textAlign: TextAlign.center,
                style: const TextStyle(color: LafeyaColors.destructiveRed),
              )
            else
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: LafeyaFormatters.standardTimeSlots.map((slot) {
                  final disabled = _slotInfo.unavailableSlots.contains(slot);
                  final selected = _newTime == slot;
                  return ChoiceChip(
                    label: Text(slot),
                    selected: selected,
                    onSelected: disabled
                        ? null
                        : (_) => setState(() {
                              _newTime = slot;
                              _error = null;
                            }),
                    selectedColor: LafeyaColors.dustyRose,
                    labelStyle: TextStyle(
                      color: selected ? Colors.white : LafeyaColors.softBrown,
                      decoration: disabled ? TextDecoration.lineThrough : null,
                    ),
                  );
                }).toList(),
              ),
            const SizedBox(height: 20),
            ElevatedButton(
              onPressed: _saving ||
                      _newDate == null ||
                      _newTime == null ||
                      isSame ||
                      _slotInfo.isClosed
                  ? null
                  : _saveReschedule,
              child: _saving
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Simpan Perubahan'),
            ),
          ],
        ),
      ),
    );
  }
}
