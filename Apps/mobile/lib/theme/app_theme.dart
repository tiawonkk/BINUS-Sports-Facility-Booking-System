import 'dart:ui';
import 'package:material_ui/material_ui.dart';

final ValueNotifier<ThemeMode> appThemeMode =
    ValueNotifier<ThemeMode>(ThemeMode.light);

class ThemeToggleButton extends StatelessWidget {
  const ThemeToggleButton({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    return Tooltip(
      message: isDark ? 'Ubah ke Light Mode' : 'Ubah ke Dark Mode',
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: () {
          appThemeMode.value = isDark ? ThemeMode.light : ThemeMode.dark;
        },
        child: GlassCard(
          padding: EdgeInsets.zero,
          borderRadius: 999,
          child: SizedBox(
            width: 38,
            height: 38,
            child: Icon(
              isDark ? Icons.light_mode_rounded : Icons.dark_mode_outlined,
              size: 18,
              color: onSurf,
            ),
          ),
        ),
      ),
    );
  }
}

/// BINUS @Malang GOR — Pure White Glass & Charcoal-Gray Dark Glass Tokens
/// Light Background: Pure White (#FFFFFF)
/// Dark Background: Grayish-Black Charcoal (#17191E)
class AppColors {
  // Light Mode (Pure White #FFFFFF)
  static const Color canvas = Color(0xFFFFFFFF);
  static const Color surface1 = Color(0xFFFFFFFF);
  static const Color surface2 = Color(0xFFF1F5F9);
  static const Color borderSubtle = Color(0xFFE2E8F0);
  static const Color borderMuted = Color(0xFF94A3B8);

  // Dark Mode (Grayish-Black #17191E)
  static const Color darkCanvas = Color(0xFF17191E);
  static const Color darkGlass = Color(0xBF232730);
  static const Color darkSubtle = Color(0xFF2A2F3A);
  static const Color darkBorder = Color(0x1FFFFFFF);

  static const Color inkPrimary = Color(0xFF111315);
  static const Color inkSecondary = Color(0xFF475569);
  static const Color inkMuted = Color(0xFF64748B);

  // Electric Cobalt sporty brand accent
  static const Color accent = Color(0xFF1D4ED8);
  static const Color accentDark = Color(0xFF60A5FA);
  static const Color accentDeep = Color(0xFF111315);
  static const Color accentHover = Color(0xFF1E40AF);
  static const Color accentSoft = Color(0xFFEFF6FF);
  static const Color accentBorder = Color(0xFFBFDBFE);

  // Emerald strictly for "Tersedia" slot badges
  static const Color availFg = Color(0xFF15803D);
  static const Color availBg = Color(0xFFECFDF5);
  static const Color availBorder = Color(0xFFBBF7D0);

  static const Color bookedFg = Color(0xFF64748B);
  static const Color bookedBg = Color(0xFFF1F5F9);
  static const Color bookedBorder = Color(0xFFE2E8F0);

  static const Color maintFg = Color(0xFFDC2626);
  static const Color maintBg = Color(0xFFFEF2F2);
  static const Color maintBorder = Color(0xFFFECACA);

  static const Color conflictFg = Color(0xFF1D4ED8);
  static const Color conflictBg = Color(0xFFEFF6FF);
  static const Color conflictBorder = Color(0xFFBFDBFE);
}

class AppSpacing {
  static const double s1 = 4;
  static const double s2 = 8;
  static const double s3 = 12;
  static const double s4 = 16;
  static const double s6 = 24;

  static const double radiusHero = 24;
  static const double radiusCard = 22;
  static const double radiusControl = 14;
  static const double radiusSlot = 13;
}

class AppTypography {
  static const List<FontFeature> tabular = [FontFeature.tabularFigures()];

  /// Clean geometric sans-serif heading (Bundled Google Sans)
  static TextStyle heading({
    double size = 24,
    FontWeight weight = FontWeight.w700,
    Color? color,
  }) {
    return TextStyle(
      fontFamily: 'AppSans',
      fontSize: size,
      fontWeight: weight,
      height: 1.15,
      letterSpacing: -0.5,
      color: color,
    );
  }

  /// Expressive Serif Italic accent (Bundled Georgia Serif Italic)
  static TextStyle serifAccent({
    double size = 26,
    FontWeight weight = FontWeight.w700,
    Color? color,
  }) {
    return TextStyle(
      fontFamily: 'AppSerif',
      fontStyle: FontStyle.italic,
      fontSize: size,
      fontWeight: weight,
      height: 1.12,
      color: color,
    );
  }

  /// Tabular monospace strictly for time slots (06:00–19:00) and booking IDs (Bundled JetBrains Mono)
  static TextStyle mono({
    double size = 12,
    FontWeight weight = FontWeight.w600,
    Color? color,
  }) {
    return TextStyle(
      fontFamily: 'AppMono',
      fontSize: size,
      fontWeight: weight,
      color: color,
      fontFeatures: tabular,
    );
  }
}

/// Airy ambient light backdrop so Glassmorphism frost is clear on Pure White (#FFFFFF) and Dark Gray (#17191E)
class AmbientGlassBackdrop extends StatelessWidget {
  final Widget child;
  const AmbientGlassBackdrop({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark ? AppColors.darkCanvas : AppColors.canvas;
    final orb1 = isDark
        ? const Color(0xFF1D4ED8).withValues(alpha: 0.24)
        : const Color(0xFFDBEAFE).withValues(alpha: 0.65);
    final orb2 = isDark
        ? const Color(0xFF334155).withValues(alpha: 0.30)
        : const Color(0xFFE0E7FF).withValues(alpha: 0.50);

    return Stack(
      children: [
        Positioned.fill(child: ColoredBox(color: bg)),
        Positioned(
          top: -70,
          right: -50,
          width: 300,
          height: 260,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [orb1, Colors.transparent]),
              ),
            ),
          ),
        ),
        Positioned(
          top: 210,
          left: -90,
          width: 260,
          height: 250,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [orb2, Colors.transparent]),
              ),
            ),
          ),
        ),
        child,
      ],
    );
  }
}

/// High-clarity Frosted Glassmorphism Card (BlurStyle.outer prevents muddy inner shadow bleed)
class GlassCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final double borderRadius;

  const GlassCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(18),
    this.borderRadius = AppSpacing.radiusCard,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(borderRadius),
        boxShadow: [
          BoxShadow(
            color: isDark
                ? Colors.black.withValues(alpha: 0.26)
                : const Color(0xFF0F172A).withValues(alpha: 0.045),
            blurRadius: 20,
            offset: const Offset(0, 6),
            blurStyle: BlurStyle.outer,
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(borderRadius),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
          child: Container(
            padding: padding,
            decoration: BoxDecoration(
              color: isDark
                  ? AppColors.darkGlass
                  : Colors.white.withValues(alpha: 0.84),
              borderRadius: BorderRadius.circular(borderRadius),
              border: Border.all(
                color: isDark ? AppColors.darkBorder : AppColors.borderSubtle,
                width: 1,
              ),
            ),
            child: child,
          ),
        ),
      ),
    );
  }
}

ThemeData buildFigCraftTheme() {
  return ThemeData(
    useMaterial3: true,
    fontFamily: 'AppSans',
    brightness: Brightness.light,
    scaffoldBackgroundColor: AppColors.canvas,
    colorScheme: const ColorScheme.light(
      primary: AppColors.inkPrimary,
      onPrimary: Colors.white,
      secondary: AppColors.accent,
      onSecondary: Colors.white,
      surface: AppColors.surface1,
      onSurface: AppColors.inkPrimary,
      error: AppColors.maintFg,
      onError: Colors.white,
      outline: AppColors.borderSubtle,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: Colors.transparent,
      foregroundColor: AppColors.inkPrimary,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
        fontSize: 17,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.4,
        color: AppColors.inkPrimary,
      ),
    ),
    cardTheme: CardThemeData(
      color: Colors.white.withValues(alpha: 0.82),
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppSpacing.radiusCard),
        side: const BorderSide(color: AppColors.borderSubtle, width: 1),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.surface2,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.borderSubtle),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.borderSubtle),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.accent, width: 1.8),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: AppColors.inkPrimary,
        foregroundColor: Colors.white,
        minimumSize: const Size(44, 48),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppSpacing.radiusControl),
        ),
        textStyle: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
      ),
    ),
  );
}

ThemeData buildFigCraftDarkTheme() {
  return ThemeData(
    useMaterial3: true,
    fontFamily: 'AppSans',
    brightness: Brightness.dark,
    scaffoldBackgroundColor: AppColors.darkCanvas,
    colorScheme: const ColorScheme.dark(
      primary: Color(0xFFF8FAFC),
      onPrimary: AppColors.inkPrimary,
      secondary: AppColors.accentDark,
      onSecondary: AppColors.inkPrimary,
      surface: Color(0xFF232730),
      onSurface: Color(0xFFF8FAFC),
      error: Color(0xFFF87171),
      onError: AppColors.inkPrimary,
      outline: AppColors.darkBorder,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: Colors.transparent,
      foregroundColor: Color(0xFFF8FAFC),
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
        fontSize: 17,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.4,
        color: Color(0xFFF8FAFC),
      ),
    ),
    cardTheme: CardThemeData(
      color: AppColors.darkGlass,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppSpacing.radiusCard),
        side: const BorderSide(color: AppColors.darkBorder, width: 1),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.darkSubtle,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.darkBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.darkBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.accentDark, width: 1.8),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: const Color(0xFFF8FAFC),
        foregroundColor: AppColors.inkPrimary,
        minimumSize: const Size(44, 48),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppSpacing.radiusControl),
        ),
        textStyle: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
      ),
    ),
  );
}
