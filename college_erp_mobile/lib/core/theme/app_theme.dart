import 'package:flutter/material.dart';

class AppThemeColors {
  const AppThemeColors({
    required this.background,
    required this.surface,
    required this.surfaceMuted,
    required this.surfaceHover,
    required this.surfaceAccent,
    required this.text,
    required this.textStrong,
    required this.textSecondary,
    required this.textMuted,
    required this.muted,
    required this.border,
    required this.borderSubtle,
    required this.primary,
    required this.primaryButton,
    required this.onAccent,
    required this.accentBackground,
    required this.dangerBackground,
    required this.dangerText,
    required this.successBackground,
    required this.successText,
    required this.warningBackground,
    required this.warningText,
    required this.focus,
  });

  final Color background;
  final Color surface;
  final Color surfaceMuted;
  final Color surfaceHover;
  final Color surfaceAccent;
  final Color text;
  final Color textStrong;
  final Color textSecondary;
  final Color textMuted;
  final Color muted;
  final Color border;
  final Color borderSubtle;
  final Color primary;
  final Color primaryButton;
  final Color onAccent;
  final Color accentBackground;
  final Color dangerBackground;
  final Color dangerText;
  final Color successBackground;
  final Color successText;
  final Color warningBackground;
  final Color warningText;
  final Color focus;
}

class AppTheme {
  const AppTheme._();

  static const lightColors = AppThemeColors(
    background: Color(0xFFF5F6FA),
    surface: Color(0xFFFFFFFF),
    surfaceMuted: Color(0xFFF8F9FD),
    surfaceHover: Color(0xFFE8EEF8),
    surfaceAccent: Color(0xFFEEF2FF),
    text: Color(0xFF182033),
    textStrong: Color(0xFF182033),
    textSecondary: Color(0xFF344054),
    textMuted: Color(0xFF475569),
    muted: Color(0xFF748096),
    border: Color(0xFFE6EAF0),
    borderSubtle: Color(0xFFDCE1EB),
    primary: Color(0xFF373779),
    primaryButton: Color(0xFF373779),
    onAccent: Color(0xFFFFFFFF),
    accentBackground: Color(0xFFE0E7FF),
    dangerBackground: Color(0xFFFEE2E2),
    dangerText: Color(0xFFB91C1C),
    successBackground: Color(0xFFDCFCE7),
    successText: Color(0xFF16803D),
    warningBackground: Color(0xFFFEF3C7),
    warningText: Color(0xFF92400E),
    focus: Color(0xFF373779),
  );

  static const darkColors = AppThemeColors(
    background: Color(0xFF0B1220),
    surface: Color(0xFF141E2E),
    surfaceMuted: Color(0xFF1C293B),
    surfaceHover: Color(0xFF27364A),
    surfaceAccent: Color(0xFF30345D),
    text: Color(0xFFF8FAFC),
    textStrong: Color(0xFFF1F5F9),
    textSecondary: Color(0xFFD3DAE6),
    textMuted: Color(0xFFBBC7D8),
    muted: Color(0xFFAAB8CA),
    border: Color(0xFF34445B),
    borderSubtle: Color(0xFF465771),
    primary: Color(0xFFB7B4FF),
    primaryButton: Color(0xFF625FE0),
    onAccent: Color(0xFFFFFFFF),
    accentBackground: Color(0xFF343862),
    dangerBackground: Color(0xFF3B202B),
    dangerText: Color(0xFFFDA4AF),
    successBackground: Color(0xFF173C34),
    successText: Color(0xFFA7F3D0),
    warningBackground: Color(0xFF3B321D),
    warningText: Color(0xFFFDE68A),
    focus: Color(0xFFAAA7FF),
  );

  static final ThemeData light = _buildTheme(
    brightness: Brightness.light,
    colors: lightColors,
  );

  static final ThemeData dark = _buildTheme(
    brightness: Brightness.dark,
    colors: darkColors,
  );

  static ThemeData _buildTheme({
    required Brightness brightness,
    required AppThemeColors colors,
  }) {
    final colorScheme =
        ColorScheme.fromSeed(
          seedColor: colors.primary,
          brightness: brightness,
        ).copyWith(
          primary: colors.primaryButton,
          onPrimary: colors.onAccent,
          secondary: colors.primary,
          onSecondary: colors.onAccent,
          surface: colors.surface,
          onSurface: colors.text,
          surfaceContainerLowest: brightness == Brightness.dark
              ? colors.background
              : null,
          surfaceContainerLow: brightness == Brightness.dark
              ? colors.surface
              : null,
          surfaceContainer: brightness == Brightness.dark
              ? colors.surfaceMuted
              : null,
          surfaceContainerHigh: brightness == Brightness.dark
              ? colors.surfaceHover
              : null,
          surfaceContainerHighest: brightness == Brightness.dark
              ? colors.surfaceAccent
              : null,
          onSurfaceVariant: brightness == Brightness.dark
              ? colors.textMuted
              : null,
          primaryContainer: brightness == Brightness.dark
              ? colors.accentBackground
              : null,
          onPrimaryContainer: brightness == Brightness.dark
              ? colors.textStrong
              : null,
          secondaryContainer: brightness == Brightness.dark
              ? colors.accentBackground
              : null,
          onSecondaryContainer: brightness == Brightness.dark
              ? colors.textStrong
              : null,
          error: colors.dangerText,
          onError: colors.onAccent,
          outline: colors.border,
          outlineVariant: colors.borderSubtle,
          surfaceTint: Colors.transparent,
        );
    final controlShape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
    );
    final cardShape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(16),
      side: BorderSide(color: colors.border),
    );

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      visualDensity: const VisualDensity(horizontal: -1, vertical: -1),
      colorScheme: colorScheme,
      scaffoldBackgroundColor: colors.background,
      appBarTheme: AppBarTheme(
        backgroundColor: colors.surface,
        foregroundColor: colors.text,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
        titleTextStyle: TextStyle(
          color: colors.textStrong,
          fontSize: 18,
          fontWeight: FontWeight.w700,
        ),
        toolbarHeight: 64,
        shape: Border(bottom: BorderSide(color: colors.border, width: 1)),
      ),
      drawerTheme: DrawerThemeData(
        backgroundColor: colors.surface,
        surfaceTintColor: Colors.transparent,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: colors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: colors.textStrong,
        contentTextStyle: TextStyle(color: colors.surface, fontSize: 13),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: colors.surfaceMuted,
        selectedColor: colors.accentBackground,
        disabledColor: colors.surfaceMuted,
        labelStyle: TextStyle(color: colors.textSecondary, fontSize: 12),
        side: BorderSide(color: colors.border),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        showCheckmark: false,
      ),
      listTileTheme: ListTileThemeData(
        iconColor: colors.textMuted,
        textColor: colors.text,
        selectedColor: colors.primary,
        selectedTileColor: colors.accentBackground,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14),
        minLeadingWidth: 24,
      ),
      textTheme: TextTheme(
        titleLarge: TextStyle(
          color: colors.textStrong,
          fontSize: 25,
          height: 1.25,
          fontWeight: FontWeight.w700,
        ),
        titleMedium: TextStyle(
          color: colors.textStrong,
          fontSize: 16,
          height: 1.4,
          fontWeight: FontWeight.w600,
        ),
        bodyLarge: TextStyle(
          color: colors.textSecondary,
          fontSize: 13,
          height: 1.5,
        ),
        bodyMedium: TextStyle(
          color: colors.textSecondary,
          fontSize: 13,
          height: 1.5,
        ),
        bodySmall: TextStyle(color: colors.muted, fontSize: 11, height: 1.4),
        labelLarge: TextStyle(
          color: colors.text,
          fontSize: 13,
          fontWeight: FontWeight.w600,
        ),
      ),
      cardTheme: CardThemeData(
        color: colors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        shape: cardShape,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: ButtonStyle(
          minimumSize: const WidgetStatePropertyAll(Size(0, 46)),
          padding: const WidgetStatePropertyAll(
            EdgeInsets.symmetric(horizontal: 16),
          ),
          backgroundColor: WidgetStatePropertyAll(colors.primaryButton),
          foregroundColor: WidgetStatePropertyAll(colors.onAccent),
          shape: WidgetStatePropertyAll(controlShape),
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ButtonStyle(
          minimumSize: const WidgetStatePropertyAll(Size(0, 46)),
          padding: const WidgetStatePropertyAll(
            EdgeInsets.symmetric(horizontal: 16),
          ),
          backgroundColor: WidgetStatePropertyAll(colors.primaryButton),
          foregroundColor: WidgetStatePropertyAll(colors.onAccent),
          shape: WidgetStatePropertyAll(controlShape),
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: ButtonStyle(
          minimumSize: const WidgetStatePropertyAll(Size(0, 46)),
          padding: const WidgetStatePropertyAll(
            EdgeInsets.symmetric(horizontal: 16),
          ),
          foregroundColor: WidgetStatePropertyAll(colors.text),
          side: WidgetStatePropertyAll(BorderSide(color: colors.border)),
          shape: WidgetStatePropertyAll(controlShape),
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: ButtonStyle(
          minimumSize: const WidgetStatePropertyAll(Size(0, 44)),
          foregroundColor: WidgetStatePropertyAll(colors.primary),
          shape: WidgetStatePropertyAll(controlShape),
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: ButtonStyle(
          foregroundColor: WidgetStatePropertyAll(colors.textMuted),
          shape: WidgetStatePropertyAll(controlShape),
        ),
      ),
      navigationBarTheme: brightness == Brightness.dark
          ? NavigationBarThemeData(
        backgroundColor: colors.surface,
        indicatorColor: colors.accentBackground,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            color: selected ? colors.primary : colors.textMuted,
            fontSize: 11,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: selected ? colors.primary : colors.textMuted,
          );
        }),
      )
          : const NavigationBarThemeData(),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: colors.surfaceMuted,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 14,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: colors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: colors.focus, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: colors.dangerText),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: colors.dangerText, width: 2),
        ),
      ),
      dividerTheme: DividerThemeData(
        color: colors.border,
        thickness: 1,
        space: 1,
      ),
    );
  }
}
