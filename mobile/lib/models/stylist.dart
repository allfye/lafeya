class Stylist {
  final String id;
  final String? branchId;
  final String name;
  final String specialization;
  final String image;
  final double rating;
  final int reviews;
  final List<String> categories;
  final bool isActive;

  const Stylist({
    required this.id,
    this.branchId,
    required this.name,
    required this.specialization,
    this.image = '',
    this.rating = 4.8,
    this.reviews = 0,
    this.categories = const [],
    this.isActive = true,
  });

  factory Stylist.fromJson(Map<String, dynamic> json) {
    final rawCats = json['categories'];
    final List<String> parsedCats;
    if (rawCats is List) {
      parsedCats = rawCats.map((e) => e.toString()).where((e) => e.isNotEmpty).toList();
    } else if (rawCats is String) {
      parsedCats = rawCats
          .split(',')
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty)
          .toList();
    } else {
      parsedCats = const [];
    }

    return Stylist(
      id: (json['id'] ?? '').toString(),
      branchId: json['branch_id']?.toString(),
      name: (json['name'] ?? '').toString(),
      specialization: (json['specialization'] ?? '').toString(),
      image: (json['image'] ?? '').toString(),
      rating: (json['rating'] as num?)?.toDouble() ?? 4.8,
      reviews: (json['reviews'] as num?)?.toInt() ?? 0,
      categories: parsedCats,
      isActive: json['is_active'] as bool? ?? true,
    );
  }
}
