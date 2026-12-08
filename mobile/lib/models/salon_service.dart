class SalonServiceItem {
  final String id;
  final String name;
  final String category;
  final String description;
  final int price;
  final int duration;
  final String image;
  final double rating;
  final bool bestSeller;
  final int sortOrder;
  final bool isActive;

  const SalonServiceItem({
    required this.id,
    required this.name,
    required this.category,
    this.description = '',
    required this.price,
    required this.duration,
    this.image = '',
    this.rating = 4.8,
    this.bestSeller = false,
    this.sortOrder = 0,
    this.isActive = true,
  });

  factory SalonServiceItem.fromJson(Map<String, dynamic> json) {
    return SalonServiceItem(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      category: (json['category'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      price: (json['price'] as num?)?.toInt() ?? 0,
      duration: (json['duration'] as num?)?.toInt() ?? 60,
      image: (json['image'] ?? '').toString(),
      rating: (json['rating'] as num?)?.toDouble() ?? 4.8,
      bestSeller: json['best_seller'] as bool? ?? false,
      sortOrder: (json['sort_order'] as num?)?.toInt() ?? 0,
      isActive: json['is_active'] as bool? ?? true,
    );
  }
}
