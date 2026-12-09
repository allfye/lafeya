import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../models/user_profile.dart';
import '../state/app_state.dart';
import '../utils/error_formatter.dart';
import '../widgets/lafeya_network_image.dart';
import 'booking_history_screen.dart';
import 'favorites_screen.dart';

class ProfileScreen extends StatefulWidget {
  final AppState appState;

  const ProfileScreen({super.key, required this.appState});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _loggingOut = false;

  Future<void> _openEditProfileDialog(UserProfile profile) async {
    final messenger = ScaffoldMessenger.of(context);
    final nameController = TextEditingController(text: profile.fullName);
    final phoneController = TextEditingController(text: profile.phone);
    bool saving = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: LafeyaColors.surfaceWhite,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          title: Text('Edit Profil', style: LafeyaTheme.displayFont(fontSize: 20)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameController,
                decoration: const InputDecoration(labelText: 'Nama Lengkap'),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: phoneController,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: 'Nomor Telepon',
                  hintText: '08xx-xxxx-xxxx',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.pop(ctx),
              child: const Text('Batal'),
            ),
            FilledButton(
              onPressed: saving
                  ? null
                  : () async {
                      setDialogState(() => saving = true);
                      try {
                        await widget.appState.authService.updateProfile(
                          profile.id,
                          fullName: nameController.text,
                          phone: phoneController.text,
                        );
                        await widget.appState.loadProfile();
                        if (!ctx.mounted) return;
                        Navigator.pop(ctx);
                        messenger.showSnackBar(
                          const SnackBar(
                            content: Text('Profil berhasil diperbarui.'),
                          ),
                        );
                      } catch (err) {
                        setDialogState(() => saving = false);
                        if (!ctx.mounted) return;
                        messenger.showSnackBar(
                          SnackBar(
                            backgroundColor: LafeyaColors.destructiveRed,
                            content: Text(
                              ErrorFormatter.format(
                                err,
                                'Gagal menyimpan profil.',
                              ),
                            ),
                          ),
                        );
                      }
                    },
              style: FilledButton.styleFrom(
                backgroundColor: LafeyaColors.dustyRose,
              ),
              child: saving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Simpan'),
            ),
          ],
        ),
      ),
    );

    nameController.dispose();
    phoneController.dispose();
  }

  Future<void> _updateNotifPref(NotificationPrefs nextPrefs) async {
    final uid = widget.appState.userId;
    if (uid == null) return;
    try {
      await widget.appState.authService.updateProfile(
        uid,
        notificationPrefs: nextPrefs,
      );
      await widget.appState.loadProfile(uid);
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: LafeyaColors.destructiveRed,
          content: Text(
            ErrorFormatter.format(err, 'Gagal menyimpan preferensi.'),
          ),
        ),
      );
    }
  }

  Future<void> _handleLogout() async {
    setState(() => _loggingOut = true);
    await widget.appState.signOut();
    if (mounted) setState(() => _loggingOut = false);
  }

  @override
  Widget build(BuildContext context) {
    final profile = widget.appState.profile ??
        UserProfile(
          id: widget.appState.userId ?? '',
          email: widget.appState.session?.user.email ?? '',
        );

    final completedCount =
        widget.appState.bookings.where((b) => b.isCompleted).length;
    final favCount = widget.appState.favoriteServices.length;

    return RefreshIndicator(
      color: LafeyaColors.dustyRose,
      onRefresh: () async {
        await Future.wait([
          widget.appState.loadProfile(),
          widget.appState.loadBookings(),
          widget.appState.loadFavorites(),
        ]);
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 108),
        children: [
          Text('Profil Saya', style: LafeyaTheme.displayFont(fontSize: 26)),
          const SizedBox(height: 2),
          const Text(
            'Kelola data akun, riwayat perawatan, dan favorit Anda',
            style: TextStyle(fontSize: 13, color: LafeyaColors.mutedBrown),
          ),
          const SizedBox(height: 16),

          if (widget.appState.profileError != null) ...[
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: LafeyaColors.destructiveRed.withOpacity(0.1),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Text(
                widget.appState.profileError!,
                style: const TextStyle(
                  fontSize: 12,
                  color: LafeyaColors.destructiveRed,
                ),
              ),
            ),
            const SizedBox(height: 14),
          ],

          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  Row(
                    children: [
                      Container(
                        width: 68,
                        height: 68,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: LafeyaColors.terracottaGradient,
                        ),
                        clipBehavior: Clip.antiAlias,
                        alignment: Alignment.center,
                        child: profile.avatarUrl.isNotEmpty
                            ? LafeyaNetworkImage(
                                imageUrl: profile.avatarUrl,
                                width: 68,
                                height: 68,
                                fallbackIcon: Icons.person,
                              )
                            : Text(
                                profile.displayName[0],
                                style: LafeyaTheme.displayFont(
                                  fontSize: 26,
                                  color: Colors.white,
                                ),
                              ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              profile.displayName,
                              style: LafeyaTheme.displayFont(fontSize: 20),
                            ),
                            const SizedBox(height: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: LafeyaColors.goldAccent.withOpacity(0.16),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                profile.roleLabel,
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: LafeyaColors.softBrown,
                                ),
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              profile.email.isNotEmpty
                                  ? profile.email
                                  : 'tamu@lafeya.id',
                              style: const TextStyle(
                                fontSize: 12,
                                color: LafeyaColors.mutedBrown,
                              ),
                            ),
                            Text(
                              profile.phone.isNotEmpty
                                  ? profile.phone
                                  : 'Nomor telepon belum diisi',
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
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      _StatTile(
                        value: widget.appState.bookings.length.toString(),
                        label: 'Reservasi',
                      ),
                      const SizedBox(width: 10),
                      _StatTile(
                        value: completedCount.toString(),
                        label: 'Selesai',
                      ),
                      const SizedBox(width: 10),
                      _StatTile(
                        value: favCount.toString(),
                        label: 'Favorit',
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  OutlinedButton.icon(
                    onPressed: () => _openEditProfileDialog(profile),
                    icon: const Icon(Icons.edit_outlined, size: 16),
                    label: const Text('Edit Profil'),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: LafeyaColors.secondaryRose,
                    child: Icon(
                      Icons.history,
                      color: LafeyaColors.dustyRose,
                      size: 20,
                    ),
                  ),
                  title: const Text(
                    'Riwayat Reservasi & Perawatan',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  subtitle: Text(
                    '${widget.appState.bookings.length} catatan reservasi',
                    style: const TextStyle(fontSize: 12),
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) =>
                            BookingHistoryScreen(appState: widget.appState),
                      ),
                    );
                  },
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: LafeyaColors.secondaryRose,
                    child: Icon(
                      Icons.favorite,
                      color: LafeyaColors.dustyRose,
                      size: 20,
                    ),
                  ),
                  title: const Text(
                    'Layanan Favorit',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  subtitle: Text(
                    '$favCount layanan tersimpan',
                    style: const TextStyle(fontSize: 12),
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) =>
                            FavoritesScreen(appState: widget.appState),
                      ),
                    );
                  },
                ),
              ],
            ),
          ),

          const SizedBox(height: 14),
          Card(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(16, 16, 16, 8),
                  child: Text(
                    'Pengaturan Notifikasi',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                ),
                SwitchListTile(
                  title: const Text(
                    'Notifikasi Reservasi',
                    style: TextStyle(fontSize: 14),
                  ),
                  subtitle: const Text(
                    'Konfirmasi & pengingat jadwal',
                    style: TextStyle(fontSize: 12),
                  ),
                  value: profile.notificationPrefs.reservation,
                  onChanged: (v) => _updateNotifPref(
                    profile.notificationPrefs.copyWith(reservation: v),
                  ),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  title: const Text(
                    'Pengingat Antrean',
                    style: TextStyle(fontSize: 14),
                  ),
                  subtitle: const Text(
                    'Update status antrean real-time',
                    style: TextStyle(fontSize: 12),
                  ),
                  value: profile.notificationPrefs.queue,
                  onChanged: (v) => _updateNotifPref(
                    profile.notificationPrefs.copyWith(queue: v),
                  ),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  title: const Text(
                    'Promo & Penawaran',
                    style: TextStyle(fontSize: 14),
                  ),
                  subtitle: const Text(
                    'Penawaran eksklusif untuk member',
                    style: TextStyle(fontSize: 12),
                  ),
                  value: profile.notificationPrefs.promo,
                  onChanged: (v) => _updateNotifPref(
                    profile.notificationPrefs.copyWith(promo: v),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 18),
          OutlinedButton.icon(
            onPressed: _loggingOut ? null : _handleLogout,
            style: OutlinedButton.styleFrom(
              foregroundColor: LafeyaColors.destructiveRed,
              side: BorderSide(
                color: LafeyaColors.destructiveRed.withOpacity(0.45),
              ),
            ),
            icon: _loggingOut
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: LafeyaColors.destructiveRed,
                    ),
                  )
                : const Icon(Icons.logout, size: 18),
            label: Text(_loggingOut ? 'Mengeluarkan akun...' : 'Keluar'),
          ),
        ],
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  final String value;
  final String label;

  const _StatTile({required this.value, required this.label});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: LafeyaColors.creamBackground,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: LafeyaColors.borderCream),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: LafeyaTheme.displayFont(
                fontSize: 20,
                color: LafeyaColors.dustyRose,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: const TextStyle(
                fontSize: 11,
                color: LafeyaColors.mutedBrown,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
