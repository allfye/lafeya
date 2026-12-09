import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../state/app_state.dart';
import 'catalog_screen.dart';
import 'home_screen.dart';
import 'profile_screen.dart';
import 'ticket_screen.dart';

class MainShell extends StatefulWidget {
  final AppState appState;

  const MainShell({super.key, required this.appState});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _tabIndex = 0;

  static const List<({IconData icon, IconData activeIcon, String label})>
      _navItems = [
    (
      icon: Icons.home_outlined,
      activeIcon: Icons.home_rounded,
      label: 'Beranda',
    ),
    (
      icon: Icons.search_rounded,
      activeIcon: Icons.search_rounded,
      label: 'Katalog',
    ),
    (
      icon: Icons.confirmation_number_outlined,
      activeIcon: Icons.confirmation_number_rounded,
      label: 'Tiket',
    ),
    (
      icon: Icons.person_outline_rounded,
      activeIcon: Icons.person_rounded,
      label: 'Profil',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final pages = [
      HomeScreen(
        appState: widget.appState,
        onNavigateToCatalog: () => setState(() => _tabIndex = 1),
        onNavigateToTicket: () => setState(() => _tabIndex = 2),
        onNavigateToProfile: () => setState(() => _tabIndex = 3),
      ),
      CatalogScreen(appState: widget.appState),
      TicketScreen(appState: widget.appState),
      ProfileScreen(appState: widget.appState),
    ];

    return Scaffold(
      extendBody: true,
      body: SafeArea(
        bottom: false,
        child: IndexedStack(
          index: _tabIndex,
          children: pages,
        ),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
            decoration: BoxDecoration(
              color: LafeyaColors.surfaceWhite.withOpacity(0.95),
              borderRadius: BorderRadius.circular(28),
              border: Border.all(
                color: LafeyaColors.borderCream.withOpacity(0.8),
              ),
              boxShadow: [
                BoxShadow(
                  color: LafeyaColors.softBrown.withOpacity(0.14),
                  blurRadius: 28,
                  offset: const Offset(0, -4),
                ),
              ],
            ),
            child: Row(
              children: List.generate(_navItems.length, (i) {
                final item = _navItems[i];
                final active = _tabIndex == i;
                return Expanded(
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => setState(() => _tabIndex = i),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 220),
                          width: 40,
                          height: 38,
                          decoration: BoxDecoration(
                            color: active
                                ? LafeyaColors.dustyRose.withOpacity(0.12)
                                : Colors.transparent,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            active ? item.activeIcon : item.icon,
                            size: 20,
                            color: active
                                ? LafeyaColors.dustyRose
                                : LafeyaColors.mutedBrown,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          item.label,
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                            color: active
                                ? LafeyaColors.dustyRose
                                : LafeyaColors.mutedBrown,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ),
          ),
        ),
      ),
    );
  }
}
