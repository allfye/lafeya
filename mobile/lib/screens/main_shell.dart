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
      body: SafeArea(
        child: IndexedStack(
          index: _tabIndex,
          children: pages,
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
        backgroundColor: LafeyaColors.surfaceWhite,
        indicatorColor: LafeyaColors.secondaryRose,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home, color: LafeyaColors.dustyRose),
            label: 'Beranda',
          ),
          NavigationDestination(
            icon: Icon(Icons.spa_outlined),
            selectedIcon: Icon(Icons.spa, color: LafeyaColors.dustyRose),
            label: 'Katalog',
          ),
          NavigationDestination(
            icon: Icon(Icons.confirmation_number_outlined),
            selectedIcon: Icon(
              Icons.confirmation_number,
              color: LafeyaColors.dustyRose,
            ),
            label: 'Tiket',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: LafeyaColors.dustyRose),
            label: 'Profil',
          ),
        ],
      ),
    );
  }
}
