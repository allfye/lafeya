class Branch {
  final String id;
  final String name;
  final String address;
  final String distance;
  final String image;
  final String phone;
  final String hours;
  final bool isActive;

  const Branch({
    required this.id,
    required this.name,
    required this.address,
    this.distance = '',
    this.image = '',
    this.phone = '',
    this.hours = '09:00 - 21:00',
    this.isActive = true,
  });

  factory Branch.fromJson(Map<String, dynamic> json) {
    return Branch(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      address: (json['address'] ?? '').toString(),
      distance: (json['distance'] ?? '').toString(),
      image: (json['image'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      hours: (json['hours'] ?? '09:00 - 21:00').toString(),
      isActive: json['is_active'] as bool? ?? true,
    );
  }
}
