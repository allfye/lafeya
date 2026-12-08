import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../models/booking.dart';
import '../models/branch.dart';
import '../models/salon_service.dart';
import '../models/stylist.dart';
import '../state/app_state.dart';
import '../utils/error_formatter.dart';
import '../utils/formatters.dart';
import '../widgets/lafeya_network_image.dart';
import 'ticket_screen.dart';

class BookingScreen extends StatefulWidget {
  final AppState appState;
  final Branch? initialBranch;
  final SalonServiceItem? initialService;

  const BookingScreen({
    super.key,
    required this.appState,
    this.initialBranch,
    this.initialService,
  });

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  static const List<String> _stepLabels = [
    'Cabang',
    'Layanan',
    'Stylist',
    'Jadwal',
    'Konfirmasi',
  ];

  int _step = 0;
  Branch? _branch;
  SalonServiceItem? _service;
  Stylist? _stylist;
  String? _selectedDate;
  String? _selectedTime;
  String _serviceCategory = 'all';

  AvailableSlotsResult _slotInfo = const AvailableSlotsResult();
  bool _loadingSlots = false;
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    _branch = widget.initialBranch;
    _service = widget.initialService;
  }

  Future<void> _fetchSlots() async {
    if (_branch == null || _selectedDate == null) {
      setState(() => _slotInfo = const AvailableSlotsResult());
      return;
    }

    setState(() => _loadingSlots = true);
    try {
      final result = await widget.appState.bookingService.getAvailableSlots(
        branchId: _branch!.id,
        stylistId: _stylist?.id,
        bookingDate: _selectedDate!,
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

  bool get _canContinue {
    switch (_step) {
      case 0:
        return _branch != null;
      case 1:
        return _service != null;
      case 2:
        return _stylist != null;
      case 3:
        return _selectedDate != null &&
            _selectedTime != null &&
            !_slotInfo.isClosed;
      default:
        return true;
    }
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final initial = _selectedDate != null
        ? (DateTime.tryParse(_selectedDate!) ?? today)
        : today;

    final picked = await showDatePicker(
      context: context,
      initialDate: initial.isBefore(today) ? today : initial,
      firstDate: today,
      lastDate: today.add(const Duration(days: 60)),
      helpText: 'Pilih Tanggal Reservasi',
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: LafeyaColors.dustyRose,
              onPrimary: Colors.white,
              surface: LafeyaColors.surfaceWhite,
              onSurface: LafeyaColors.softBrown,
            ),
          ),
          child: child!,
        );
      },
    );

    if (picked == null) return;
    setState(() {
      _selectedDate = LafeyaFormatters.toIsoDate(picked);
      _selectedTime = null;
    });
    await _fetchSlots();
  }

  Future<void> _submitBooking() async {
    if (_branch == null ||
        _service == null ||
        _stylist == null ||
        _selectedDate == null ||
        _selectedTime == null) {
      return;
    }

    setState(() => _submitting = true);
    try {
      final created = await widget.appState.bookingService.createBooking(
        branchId: _branch!.id,
        serviceId: _service!.id,
        stylistId: _stylist!.id,
        bookingDate: _selectedDate!,
        bookingTime: _selectedTime!,
      );

      await widget.appState.loadBookings();
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Reservasi berhasil! Nomor antrean ${created.queueNumber}',
          ),
        ),
      );

      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => Scaffold(
            appBar: AppBar(title: const Text('Tiket Antrean')),
            body: TicketScreen(appState: widget.appState),
          ),
        ),
      );
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: LafeyaColors.destructiveRed,
          content: Text(
            ErrorFormatter.format(err, 'Gagal membuat reservasi.'),
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final stylists = widget.appState.stylists.where((st) {
      final branchOk =
          st.branchId == null || _branch == null || st.branchId == _branch!.id;
      final catOk = _service == null ||
          st.categories.isEmpty ||
          st.categories.contains(_service!.category);
      return branchOk && catOk;
    }).toList();

    final serviceCategories = <String>{
      'all',
      ...widget.appState.services.map((s) => s.category).where((c) => c.isNotEmpty),
    }.toList();

    final filteredServices = _serviceCategory == 'all'
        ? widget.appState.services
        : widget.appState.services
            .where((s) => s.category == _serviceCategory)
            .toList();

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'RESERVASI LAFEYA',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.1,
                color: LafeyaColors.dustyRose,
              ),
            ),
            Text(
              _stepLabels[_step],
              style: LafeyaTheme.displayFont(fontSize: 18),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: Center(
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: LafeyaColors.secondaryRose,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  '${_step + 1} / 5',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
            child: Row(
              children: List.generate(5, (i) {
                return Expanded(
                  child: Container(
                    height: 5,
                    margin: EdgeInsets.only(right: i < 4 ? 6 : 0),
                    decoration: BoxDecoration(
                      color: i <= _step
                          ? LafeyaColors.dustyRose
                          : LafeyaColors.borderCream,
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
                );
              }),
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
              children: [
                if (_step == 0) _buildBranchStep(),
                if (_step == 1) _buildServiceStep(serviceCategories, filteredServices),
                if (_step == 2) _buildStylistStep(stylists),
                if (_step == 3) _buildScheduleStep(),
                if (_step == 4) _buildConfirmStep(),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 18),
        decoration: const BoxDecoration(
          color: LafeyaColors.surfaceWhite,
          border: Border(top: BorderSide(color: LafeyaColors.borderCream)),
        ),
        child: SafeArea(
          top: false,
          child: Row(
            children: [
              if (_step > 0) ...[
                OutlinedButton(
                  onPressed: _submitting ? null : () => setState(() => _step--),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(100, 48),
                  ),
                  child: const Text('Kembali'),
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: ElevatedButton(
                  onPressed: !_canContinue || _submitting
                      ? null
                      : () {
                          if (_step < 4) {
                            setState(() => _step++);
                          } else {
                            _submitBooking();
                          }
                        },
                  child: _submitting
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : Text(_step < 4 ? 'Lanjutkan' : 'Konfirmasi Reservasi'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBranchStep() {
    final branches = widget.appState.branches;
    if (branches.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(24),
          child: Text('Belum ada cabang tersedia di database.'),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Pilih cabang LAFEYA terdekat Anda.',
          style: TextStyle(fontSize: 13, color: LafeyaColors.mutedBrown),
        ),
        const SizedBox(height: 14),
        ...branches.map((b) {
          final selected = _branch?.id == b.id;
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Card(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20),
                side: BorderSide(
                  color: selected
                      ? LafeyaColors.dustyRose
                      : LafeyaColors.borderCream,
                  width: selected ? 1.8 : 1,
                ),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () {
                  setState(() {
                    _branch = b;
                    _stylist = null;
                    _selectedTime = null;
                  });
                },
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      LafeyaNetworkImage(
                        imageUrl: b.image,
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
                              b.name,
                              style: LafeyaTheme.displayFont(fontSize: 15),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              b.address,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                color: LafeyaColors.mutedBrown,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (selected)
                        const Icon(
                          Icons.check_circle,
                          color: LafeyaColors.dustyRose,
                        ),
                    ],
                  ),
                ),
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildServiceStep(
    List<String> categories,
    List<SalonServiceItem> filteredServices,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Pilih layanan perawatan yang Anda inginkan.',
          style: TextStyle(fontSize: 13, color: LafeyaColors.mutedBrown),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 36,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: categories.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, index) {
              final cat = categories[index];
              final selected = _serviceCategory == cat;
              return ChoiceChip(
                label: Text(cat == 'all' ? 'Semua Layanan' : cat),
                selected: selected,
                onSelected: (_) => setState(() => _serviceCategory = cat),
                selectedColor: LafeyaColors.dustyRose,
                backgroundColor: LafeyaColors.surfaceWhite,
                labelStyle: TextStyle(
                  fontSize: 12,
                  color: selected ? Colors.white : LafeyaColors.softBrown,
                ),
                shape: const StadiumBorder(),
                showCheckmark: false,
              );
            },
          ),
        ),
        const SizedBox(height: 14),
        ...filteredServices.map((s) {
          final selected = _service?.id == s.id;
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Card(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20),
                side: BorderSide(
                  color: selected
                      ? LafeyaColors.dustyRose
                      : LafeyaColors.borderCream,
                  width: selected ? 1.8 : 1,
                ),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () {
                  setState(() {
                    _service = s;
                    _stylist = null;
                  });
                },
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      LafeyaNetworkImage(
                        imageUrl: s.image,
                        width: 60,
                        height: 60,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              s.category.toUpperCase(),
                              style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: LafeyaColors.dustyRose,
                              ),
                            ),
                            Text(
                              s.name,
                              style: LafeyaTheme.displayFont(fontSize: 15),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${LafeyaFormatters.duration(s.duration)} · ${LafeyaFormatters.rupiah(s.price)}',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: LafeyaColors.mutedBrown,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (selected)
                        const Icon(
                          Icons.check_circle,
                          color: LafeyaColors.dustyRose,
                        ),
                    ],
                  ),
                ),
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildStylistStep(List<Stylist> stylists) {
    if (stylists.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(24),
          child: Text('Tidak ada stylist tersedia untuk kategori ini.'),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Pilih stylist profesional untuk perawatan Anda.',
          style: TextStyle(fontSize: 13, color: LafeyaColors.mutedBrown),
        ),
        const SizedBox(height: 14),
        ...stylists.map((st) {
          final selected = _stylist?.id == st.id;
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Card(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20),
                side: BorderSide(
                  color: selected
                      ? LafeyaColors.dustyRose
                      : LafeyaColors.borderCream,
                  width: selected ? 1.8 : 1,
                ),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () {
                  setState(() {
                    _stylist = st;
                    _selectedTime = null;
                  });
                  if (_selectedDate != null) {
                    _fetchSlots();
                  }
                },
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 26,
                        backgroundColor: LafeyaColors.secondaryRose,
                        child: st.image.isNotEmpty
                            ? ClipOval(
                                child: LafeyaNetworkImage(
                                  imageUrl: st.image,
                                  width: 52,
                                  height: 52,
                                  fallbackIcon: Icons.person,
                                ),
                              )
                            : Text(
                                st.name.isNotEmpty ? st.name[0] : 'S',
                                style: LafeyaTheme.displayFont(
                                  fontSize: 18,
                                  color: LafeyaColors.dustyRose,
                                ),
                              ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              st.name,
                              style: LafeyaTheme.displayFont(fontSize: 15),
                            ),
                            Text(
                              st.specialization,
                              style: const TextStyle(
                                fontSize: 12,
                                color: LafeyaColors.mutedBrown,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Row(
                              children: [
                                const Icon(
                                  Icons.star,
                                  size: 13,
                                  color: LafeyaColors.goldAccent,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  '${st.rating.toStringAsFixed(1)} (${st.reviews} ulasan)',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      if (selected)
                        const Icon(
                          Icons.check_circle,
                          color: LafeyaColors.dustyRose,
                        ),
                    ],
                  ),
                ),
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildScheduleStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'TANGGAL RESERVASI',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            letterSpacing: 1,
            color: LafeyaColors.mutedBrown,
          ),
        ),
        const SizedBox(height: 8),
        InkWell(
          onTap: _pickDate,
          borderRadius: BorderRadius.circular(18),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
            decoration: BoxDecoration(
              color: LafeyaColors.surfaceWhite,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: LafeyaColors.borderCream),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.calendar_today_outlined,
                  size: 18,
                  color: LafeyaColors.dustyRose,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    _selectedDate != null
                        ? LafeyaFormatters.dateLong(_selectedDate)
                        : 'Pilih tanggal kunjungan',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: _selectedDate != null
                          ? LafeyaColors.softBrown
                          : LafeyaColors.mutedBrown,
                    ),
                  ),
                ),
                const Icon(Icons.keyboard_arrow_down),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        const Text(
          'JAM RESERVASI (WIB)',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            letterSpacing: 1,
            color: LafeyaColors.mutedBrown,
          ),
        ),
        const SizedBox(height: 10),
        if (_selectedDate == null)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(20),
              child: Text(
                'Pilih tanggal terlebih dahulu untuk melihat ketersediaan jam.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 13, color: LafeyaColors.mutedBrown),
              ),
            ),
          )
        else if (_loadingSlots)
          const Padding(
            padding: EdgeInsets.all(24),
            child: Center(
              child: CircularProgressIndicator(color: LafeyaColors.dustyRose),
            ),
          )
        else if (_slotInfo.isClosed)
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: LafeyaColors.destructiveRed.withOpacity(0.1),
              borderRadius: BorderRadius.circular(18),
            ),
            child: Text(
              _slotInfo.closeReason.isNotEmpty
                  ? _slotInfo.closeReason
                  : 'Cabang atau stylist libur pada tanggal ini. Silakan pilih tanggal lain.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: LafeyaColors.destructiveRed),
            ),
          )
        else
          GridView.count(
            crossAxisCount: 3,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 2.2,
            children: LafeyaFormatters.standardTimeSlots.map((slot) {
              final disabled = _slotInfo.unavailableSlots.contains(slot);
              final selected = _selectedTime == slot;
              return OutlinedButton(
                onPressed: disabled
                    ? null
                    : () => setState(() => _selectedTime = slot),
                style: OutlinedButton.styleFrom(
                  backgroundColor: selected
                      ? LafeyaColors.dustyRose
                      : disabled
                          ? LafeyaColors.mutedCream
                          : LafeyaColors.surfaceWhite,
                  foregroundColor: selected
                      ? Colors.white
                      : disabled
                          ? LafeyaColors.mutedBrown.withOpacity(0.5)
                          : LafeyaColors.softBrown,
                  side: BorderSide(
                    color: selected
                        ? LafeyaColors.dustyRose
                        : LafeyaColors.borderCream,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                child: Text(
                  slot,
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    decoration: disabled ? TextDecoration.lineThrough : null,
                  ),
                ),
              );
            }).toList(),
          ),
      ],
    );
  }

  Widget _buildConfirmStep() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Ringkasan Reservasi',
              style: LafeyaTheme.displayFont(fontSize: 20),
            ),
            const SizedBox(height: 14),
            _SummaryRow(label: 'Cabang', value: _branch?.name ?? '-'),
            _SummaryRow(label: 'Layanan', value: _service?.name ?? '-'),
            _SummaryRow(label: 'Stylist', value: _stylist?.name ?? '-'),
            _SummaryRow(
              label: 'Jadwal',
              value:
                  '${LafeyaFormatters.dateLong(_selectedDate)} · ${_selectedTime ?? '-'} WIB',
            ),
            const Divider(height: 24),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Total Pembayaran',
                  style: TextStyle(fontWeight: FontWeight.w600),
                ),
                Text(
                  LafeyaFormatters.rupiah(_service?.price),
                  style: LafeyaTheme.displayFont(
                    fontSize: 20,
                    color: LafeyaColors.dustyRose,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;

  const _SummaryRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 82,
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 13,
                color: LafeyaColors.mutedBrown,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
