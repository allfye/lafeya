import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class LafeyaColors {
  LafeyaColors._();

  // Brand palette aligned 1:1 with LAFEYA web CSS variables
  static const Color creamBackground = Color(0xFFFDF9F7);
  static const Color surfaceWhite = Color(0xFFFFFFFF);
  static const Color mutedCream = Color(0xFFF6EFEA);
  static const Color secondaryRose = Color(0xFFF3E6E2);

  static const Color dustyRose = Color(0xFFA65D57);
  static const Color dustyRoseLight = Color(0xFFC07A6F);
  static const Color goldAccent = Color(0xFFD4AF37);

  static const Color softBrown = Color(0xFF2D2322);
  static const Color mutedBrown = Color(0xFF7B6765);
  static const Color borderCream = Color(0xFFEAE0DC);

  static const Color destructiveRed = Color(0xFFDC2626);
  static const Color successGreen = Color(0xFF2E7D5B);

  static const LinearGradient terracottaGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [dustyRose, dustyRoseLight],
  );

  static const LinearGradient goldGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [goldAccent, Color(0xFFE8C766), goldAccent],
  );

  static List<BoxShadow> get softShadow => [
        BoxShadow(
          color: softBrown.withOpacity(0.10),
          blurRadius: 24,
          offset: const Offset(0, 6),
        ),
        BoxShadow(
          color: softBrown.withOpacity(0.05),
          blurRadius: 8,
          offset: const Offset(0, 2),
        ),
      ];

  static BoxDecoration cardDecoration({
    Color? color,
    double radius = 24,
    Color? borderColor,
  }) {
    return BoxDecoration(
      color: color ?? surfaceWhite,
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(
        color: borderColor ?? borderCream.withOpacity(0.7),
      ),
      boxShadow: softShadow,
    );
  }
}

class LafeyaTheme {
  LafeyaTheme._();

  static TextTheme _buildTextTheme(TextTheme base) {
    final body = GoogleFonts.plusJakartaSansTextTheme(base).apply(
      bodyColor: LafeyaColors.softBrown,
      displayColor: LafeyaColors.softBrown,
    );
    return body.copyWith(
      displayLarge: GoogleFonts.fraunces(
        textStyle: body.displayLarge,
        fontWeight: FontWeight.w600,
        color: LafeyaColors.softBrown,
      ),
      displayMedium: GoogleFonts.fraunces(
        textStyle: body.displayMedium,
        fontWeight: FontWeight.w600,
        color: LafeyaColors.softBrown,
      ),
      headlineLarge: GoogleFonts.fraunces(
        textStyle: body.headlineLarge,
        fontWeight: FontWeight.w600,
        color: LafeyaColors.softBrown,
      ),
      headlineMedium: GoogleFonts.fraunces(
        textStyle: body.headlineMedium,
        fontWeight: FontWeight.w600,
        color: LafeyaColors.softBrown,
      ),
      titleLarge: GoogleFonts.fraunces(
        textStyle: body.titleLarge,
        fontWeight: FontWeight.w600,
        color: LafeyaColors.softBrown,
      ),
    );
  }

  static TextStyle displayFont({
    double? fontSize,
    FontWeight fontWeight = FontWeight.w600,
    Color? color,
    double? letterSpacing,
    double? height,
  }) {
    return GoogleFonts.fraunces(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color ?? LafeyaColors.softBrown,
      letterSpacing: letterSpacing,
      height: height,
    );
  }

  static ThemeData light() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: LafeyaColors.creamBackground,
      colorScheme: const ColorScheme.light(
        primary: LafeyaColors.dustyRose,
        onPrimary: Colors.white,
        secondary: LafeyaColors.secondaryRose,
        onSecondary: LafeyaColors.softBrown,
        tertiary: LafeyaColors.goldAccent,
        surface: LafeyaColors.surfaceWhite,
        onSurface: LafeyaColors.softBrown,
        error: LafeyaColors.destructiveRed,
        onError: Colors.white,
      ),
    );

    return base.copyWith(
      textTheme: _buildTextTheme(base.textTheme),
      appBarTheme: AppBarTheme(
        backgroundColor: LafeyaColors.creamBackground,
        foregroundColor: LafeyaColors.softBrown,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: GoogleFonts.fraunces(
          fontSize: 22,
          fontWeight: FontWeight.w600,
          color: LafeyaColors.softBrown,
        ),
      ),
      cardTheme: CardThemeData(
        color: LafeyaColors.surfaceWhite,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
          side: const BorderSide(color: LafeyaColors.borderCream),
        ),
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return LafeyaColors.dustyRose;
          }
          return LafeyaColors.mutedBrown;
        }),
        trackColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return LafeyaColors.dustyRose.withOpacity(0.28);
          }
          return LafeyaColors.mutedCream;
        }),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: LafeyaColors.mutedCream.withOpacity(0.55),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        hintStyle: const TextStyle(color: LafeyaColors.mutedBrown, fontSize: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: LafeyaColors.borderCream),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: LafeyaColors.borderCream),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: LafeyaColors.dustyRose, width: 1.5),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: LafeyaColors.dustyRose,
          foregroundColor: Colors.white,
          elevation: 0,
          minimumSize: const Size.fromHeight(48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          textStyle: GoogleFonts.plusJakartaSans(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: LafeyaColors.softBrown,
          side: const BorderSide(color: LafeyaColors.borderCream),
          minimumSize: const Size.fromHeight(48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          textStyle: GoogleFonts.plusJakartaSans(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      dividerColor: LafeyaColors.borderCream,
    );
  }
}
