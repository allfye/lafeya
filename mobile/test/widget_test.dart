import 'package:flutter_test/flutter_test.dart';
import 'package:lafeya_mobile/main.dart';

void main() {
  testWidgets('LafeyaApp renders configuration error screen cleanly', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(
      const LafeyaApp(
        configurationError: 'Konfigurasi Supabase uji coba.',
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Konfigurasi Supabase Diperlukan'), findsOneWidget);
    expect(find.text('Konfigurasi Supabase uji coba.'), findsOneWidget);
  });
}
