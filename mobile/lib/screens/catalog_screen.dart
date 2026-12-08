import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../models/salon_service.dart';
import '../state/app_state.dart';
import '../utils/error_formatter.dart';
import '../widgets/service_card.dart';
import 'booking_screen.dart';
import 'service_detail_screen.dart';

enum _SortMode { popular, priceLow, priceHigh, duration }

class CatalogScreen extends StatefulWidget {
  final AppState appState;

  const CatalogScreen({super.key, required this.appState});

  @override
  State<CatalogScreen> createState() => _CatalogScreenState();
}

class _CatalogScreenState extends State<CatalogScreen> {
  final _searchController = TextEditingController();
  String _search = '';
  String _activeCategory = 'all';
  _SortMode _sortMode = _SortMode.popular;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _handleToggleFavorite(SalonServiceItem service) async {
    try {
      final isNowFav = await widget.appState.toggleFavorite(service);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isNowFav
                ? '${service.name} disimpan ke Favorit'
                : '${service.name} dihapus dari Favorit',
          ),
        ),
      );
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: LafeyaColors.destructiveRed,
          content: Text(
            ErrorFormatter.format(err, 'Gagal menyimpan favorit.'),
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final services = widget.appState.services;
    final categories = <String>{
      'all',
      ...services.map((s) => s.category).where((c) => c.isNotEmpty),
    }.toList();

    var filtered = services.where((s) {
      final matchCat =
          _activeCategory == 'all' || s.category == _activeCategory;
      final q = _search.trim().toLowerCase();
      final matchQuery = q.isEmpty ||
          s.name.toLowerCase().contains(q) ||
          s.description.toLowerCase().contains(q);
      return matchCat && matchQuery;
    }).toList();

    switch (_sortMode) {
      case _SortMode.priceLow:
        filtered.sort((a, b) => a.price.compareTo(b.price));
        break;
      case _SortMode.priceHigh:
        filtered.sort((a, b) => b.price.compareTo(a.price));
        break;
      case _SortMode.duration:
        filtered.sort((a, b) => a.duration.compareTo(b.duration));
        break;
      case _SortMode.popular:
        break;
    }

    return RefreshIndicator(
      color: LafeyaColors.dustyRose,
      onRefresh: () async {
        await Future.wait([
          widget.appState.loadCatalog(),
          if (widget.appState.isAuthenticated) widget.appState.loadFavorites(),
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
                      'Katalog Layanan',
                      style: LafeyaTheme.displayFont(fontSize: 24),
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'Temukan perawatan sempurna untuk Anda',
                      style: TextStyle(
                        fontSize: 13,
                        color: LafeyaColors.mutedBrown,
                      ),
                    ),
                  ],
                ),
              ),
              FilledButton.icon(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => BookingScreen(appState: widget.appState),
                    ),
                  );
                },
                style: FilledButton.styleFrom(
                  backgroundColor: LafeyaColors.dustyRose,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 9,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(999),
                  ),
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                icon: const Icon(Icons.add, size: 16),
                label: const Text(
                  'Booking',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _searchController,
            onChanged: (value) => setState(() => _search = value),
            decoration: InputDecoration(
              hintText: 'Cari layanan perawatan...',
              prefixIcon: const Icon(Icons.search, size: 20),
              suffixIcon: _search.isNotEmpty
                  ? IconButton(
                      onPressed: () {
                        _searchController.clear();
                        setState(() => _search = '');
                      },
                      icon: const Icon(Icons.close, size: 18),
                    )
                  : null,
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, index) {
                final cat = categories[index];
                final selected = _activeCategory == cat;
                return ChoiceChip(
                  label: Text(cat == 'all' ? 'Semua' : cat),
                  selected: selected,
                  onSelected: (_) => setState(() => _activeCategory = cat),
                  selectedColor: LafeyaColors.dustyRose,
                  backgroundColor: LafeyaColors.surfaceWhite,
                  labelStyle: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: selected ? Colors.white : LafeyaColors.softBrown,
                  ),
                  side: BorderSide(
                    color: selected
                        ? LafeyaColors.dustyRose
                        : LafeyaColors.borderCream,
                  ),
                  shape: const StadiumBorder(),
                  showCheckmark: false,
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '${filtered.length} layanan ditemukan',
                style: const TextStyle(
                  fontSize: 12,
                  color: LafeyaColors.mutedBrown,
                ),
              ),
              PopupMenuButton<_SortMode>(
                initialValue: _sortMode,
                onSelected: (mode) => setState(() => _sortMode = mode),
                child: Row(
                  children: [
                    const Icon(Icons.tune, size: 16, color: LafeyaColors.dustyRose),
                    const SizedBox(width: 4),
                    Text(
                      _sortLabel(_sortMode),
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                itemBuilder: (_) => const [
                  PopupMenuItem(
                    value: _SortMode.popular,
                    child: Text('Populer'),
                  ),
                  PopupMenuItem(
                    value: _SortMode.priceLow,
                    child: Text('Harga Terendah'),
                  ),
                  PopupMenuItem(
                    value: _SortMode.priceHigh,
                    child: Text('Harga Tertinggi'),
                  ),
                  PopupMenuItem(
                    value: _SortMode.duration,
                    child: Text('Durasi Tercepat'),
                  ),
                ],
              ),
            ],
          ),
          if (widget.appState.favoritesError != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: LafeyaColors.destructiveRed.withOpacity(0.08),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      widget.appState.favoritesError!,
                      style: const TextStyle(
                        fontSize: 12,
                        color: LafeyaColors.destructiveRed,
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: widget.appState.loadFavorites,
                    child: const Text('Coba Lagi'),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 14),
          if (widget.appState.loadingCatalog && services.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 48),
              child: Center(
                child: CircularProgressIndicator(color: LafeyaColors.dustyRose),
              ),
            )
          else if (widget.appState.catalogError != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Text(
                  widget.appState.catalogError!,
                  style: const TextStyle(color: LafeyaColors.destructiveRed),
                ),
              ),
            )
          else if (filtered.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(32),
                child: Column(
                  children: [
                    Icon(
                      Icons.search_off,
                      size: 40,
                      color: LafeyaColors.mutedBrown,
                    ),
                    SizedBox(height: 10),
                    Text(
                      'Tidak Ada Layanan',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Coba kata kunci atau kategori lain.',
                      style: TextStyle(
                        fontSize: 12,
                        color: LafeyaColors.mutedBrown,
                      ),
                    ),
                  ],
                ),
              ),
            )
          else
            ...filtered.map(
              (service) => Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: ServiceCard(
                  service: service,
                  isFavorite: widget.appState.favoriteIds.contains(service.id),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => ServiceDetailScreen(
                          appState: widget.appState,
                          service: service,
                        ),
                      ),
                    );
                  },
                  onReserve: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => BookingScreen(
                          appState: widget.appState,
                          initialService: service,
                        ),
                      ),
                    );
                  },
                  onToggleFavorite: () => _handleToggleFavorite(service),
                ),
              ),
            ),
        ],
      ),
    );
  }

  String _sortLabel(_SortMode mode) {
    switch (mode) {
      case _SortMode.priceLow:
        return 'Harga Terendah';
      case _SortMode.priceHigh:
        return 'Harga Tertinggi';
      case _SortMode.duration:
        return 'Tercepat';
      case _SortMode.popular:
        return 'Populer';
    }
  }
}
