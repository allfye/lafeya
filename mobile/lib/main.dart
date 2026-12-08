import 'package:flutter/material.dart';
import 'config/app_theme.dart';
import 'config/supabase_config.dart';
import 'screens/login_screen.dart';
import 'screens/main_shell.dart';
import 'state/app_state.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  String? initError = SupabaseConfig.configurationError;
  if (initError == null) {
    try {
      await SupabaseConfig.initialize();
    } catch (err) {
      initError = err.toString();
    }
  }

  runApp(LafeyaApp(configurationError: initError));
}

class LafeyaApp extends StatefulWidget {
  final String? configurationError;
  final AppState? appStateOverride;

  const LafeyaApp({
    super.key,
    this.configurationError,
    this.appStateOverride,
  });

  @override
  State<LafeyaApp> createState() => _LafeyaAppState();
}

class _LafeyaAppState extends State<LafeyaApp> {
  late final AppState _appState;

  @override
  void initState() {
    super.initState();
    _appState = widget.appStateOverride ?? AppState();
    if (widget.configurationError == null && widget.appStateOverride == null) {
      _appState.initialize();
    }
  }

  @override
  void dispose() {
    if (widget.appStateOverride == null) {
      _appState.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'LAFEYA Salon',
      debugShowCheckedModeBanner: false,
      theme: LafeyaTheme.light(),
      home: widget.configurationError != null
          ? _ConfigurationErrorScreen(message: widget.configurationError!)
          : AnimatedBuilder(
              animation: _appState,
              builder: (context, _) {
                if (_appState.loadingAuth) {
                  return const Scaffold(
                    body: Center(
                      child: CircularProgressIndicator(
                        color: LafeyaColors.dustyRose,
                      ),
                    ),
                  );
                }

                if (!_appState.isAuthenticated) {
                  return LoginScreen(appState: _appState);
                }

                return MainShell(appState: _appState);
              },
            ),
    );
  }
}

class _ConfigurationErrorScreen extends StatelessWidget {
  final String message;

  const _ConfigurationErrorScreen({required this.message});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.security_outlined,
                        size: 46,
                        color: LafeyaColors.dustyRose,
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Konfigurasi Supabase Diperlukan',
                        textAlign: TextAlign.center,
                        style: LafeyaTheme.displayFont(fontSize: 20),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        message,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 13,
                          height: 1.5,
                          color: LafeyaColors.mutedBrown,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
