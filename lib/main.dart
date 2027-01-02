import 'package:flutter/material.dart';

import 'screens/login_screen.dart';

void main() {
  runApp(const PulseChatApp());
}

/// Signature vibrant Instagram-inspired palette (explicitly non-green).
class PulsePalette {
  const PulsePalette._();

  static const Color sunsetAmber = Color(0xFFF58529);
  static const Color coralRose = Color(0xFFFD5949);
  static const Color magentaPink = Color(0xFFDD2A7B);
  static const Color electricViolet = Color(0xFF8134AF);
  static const Color deepIndigo = Color(0xFF515BD4);
  static const Color onlineCyan = Color(0xFF38BDF8);

  static const LinearGradient brandGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [
      sunsetAmber,
      magentaPink,
      electricViolet,
      deepIndigo,
    ],
  );

  static const LinearGradient bubbleGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [
      Color(0xFFE1306C),
      Color(0xFF833AB4),
      Color(0xFF5851DB),
    ],
  );

  static const LinearGradient buttonGradient = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    colors: [
      Color(0xFFF58529),
      Color(0xFFDD2A7B),
      Color(0xFF8134AF),
    ],
  );
}

/// Smooth slide-and-fade route transition between screens.
class PulsePageRoute<T> extends PageRouteBuilder<T> {
  PulsePageRoute({required WidgetBuilder builder})
      : super(
          transitionDuration: const Duration(milliseconds: 340),
          reverseTransitionDuration: const Duration(milliseconds: 280),
          pageBuilder: (context, animation, secondaryAnimation) =>
              builder(context),
          transitionsBuilder: (context, animation, secondaryAnimation, child) {
            final curved = CurvedAnimation(
              parent: animation,
              curve: Curves.easeOutCubic,
              reverseCurve: Curves.easeInCubic,
            );
            return FadeTransition(
              opacity: curved,
              child: SlideTransition(
                position: Tween<Offset>(
                  begin: const Offset(0.06, 0),
                  end: Offset.zero,
                ).animate(curved),
                child: child,
              ),
            );
          },
        );
}

/// Reusable colorful gradient avatar with optional Instagram-style story ring
/// and cyan online indicator.
class StoryRingAvatar extends StatelessWidget {
  const StoryRingAvatar({
    super.key,
    required this.initials,
    required this.gradientColors,
    this.radius = 25,
    this.showRing = true,
    this.isOnline = false,
    this.heroTag,
  });

  final String initials;
  final List<Color> gradientColors;
  final double radius;
  final bool showRing;
  final bool isOnline;
  final Object? heroTag;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final colors = gradientColors.length >= 2
        ? gradientColors
        : [PulsePalette.sunsetAmber, PulsePalette.magentaPink];

    Widget avatarCore = Container(
      padding: EdgeInsets.all(showRing ? 2.6 : 0),
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: showRing
            ? LinearGradient(
                begin: Alignment.topRight,
                end: Alignment.bottomLeft,
                colors: colors,
              )
            : null,
      ),
      child: Container(
        padding: EdgeInsets.all(showRing ? 2.2 : 0),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: colorScheme.surface,
        ),
        child: Container(
          width: radius * 2,
          height: radius * 2,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                colors.first.withValues(alpha: 0.22),
                colors.last.withValues(alpha: 0.28),
              ],
            ),
          ),
          alignment: Alignment.center,
          child: Text(
            initials,
            style: TextStyle(
              fontSize: radius * 0.62,
              fontWeight: FontWeight.w800,
              color: colors.length > 1 ? colors[1] : colors.first,
              letterSpacing: 0.3,
            ),
          ),
        ),
      ),
    );

    if (heroTag != null) {
      avatarCore = Hero(tag: heroTag!, child: avatarCore);
    }

    if (!isOnline) return avatarCore;

    return Stack(
      clipBehavior: Clip.none,
      children: [
        avatarCore,
        Positioned(
          right: 0,
          bottom: 0,
          child: Container(
            width: radius * 0.56,
            height: radius * 0.56,
            decoration: BoxDecoration(
              color: PulsePalette.onlineCyan,
              shape: BoxShape.circle,
              border: Border.all(
                color: colorScheme.surface,
                width: 2.2,
              ),
              boxShadow: [
                BoxShadow(
                  color: PulsePalette.onlineCyan.withValues(alpha: 0.45),
                  blurRadius: 6,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// Exposes [ThemeMode] state and a toggle action to descendant widgets.
class PulseThemeScope extends InheritedWidget {
  const PulseThemeScope({
    super.key,
    required this.themeMode,
    required this.onToggleTheme,
    required super.child,
  });

  final ThemeMode themeMode;
  final VoidCallback onToggleTheme;

  bool get isDarkMode => themeMode == ThemeMode.dark;

  static PulseThemeScope? maybeOf(BuildContext context) {
    return context.dependOnInheritedWidgetOfExactType<PulseThemeScope>();
  }

  @override
  bool updateShouldNotify(PulseThemeScope oldWidget) {
    return themeMode != oldWidget.themeMode;
  }
}

/// Root application widget managing vibrant Material 3 light/dark themes.
class PulseChatApp extends StatefulWidget {
  const PulseChatApp({
    super.key,
    this.initialThemeMode = ThemeMode.light,
  });

  final ThemeMode initialThemeMode;

  @override
  State<PulseChatApp> createState() => _PulseChatAppState();
}

class _PulseChatAppState extends State<PulseChatApp> {
  static const Color _seedColor = PulsePalette.magentaPink;

  late ThemeMode _themeMode;

  @override
  void initState() {
    super.initState();
    _themeMode = widget.initialThemeMode;
  }

  void _toggleTheme() {
    setState(() {
      _themeMode =
          _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    });
  }

  ThemeData _buildTheme(Brightness brightness) {
    final isDark = brightness == Brightness.dark;
    final baseScheme = ColorScheme.fromSeed(
      seedColor: _seedColor,
      brightness: brightness,
      primary: isDark ? const Color(0xFFFF6B9D) : PulsePalette.magentaPink,
      secondary: isDark ? const Color(0xFFA78BFA) : PulsePalette.electricViolet,
      tertiary: PulsePalette.sunsetAmber,
    );

    final colorScheme = isDark
        ? baseScheme.copyWith(
            surface: const Color(0xFF0C0C12),
            surfaceContainerLow: const Color(0xFF14141F),
            surfaceContainerHigh: const Color(0xFF1E1E2D),
            surfaceContainerHighest: const Color(0xFF28283B),
          )
        : baseScheme.copyWith(
            surface: const Color(0xFFFAF8FF),
            surfaceContainerLow: const Color(0xFFFFFFFF),
            surfaceContainerHigh: const Color(0xFFF3EEFA),
            surfaceContainerHighest: const Color(0xFFEBE4F7),
          );

    final baseTheme = ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
    );

    final textThemeWithFallback = baseTheme.textTheme.apply(
      fontFamilyFallback: const [
        'Segoe UI Emoji',
        'Apple Color Emoji',
        'Noto Color Emoji',
      ],
    );

    return baseTheme.copyWith(
      textTheme: textThemeWithFallback,
      primaryTextTheme: baseTheme.primaryTextTheme.apply(
        fontFamilyFallback: const [
          'Segoe UI Emoji',
          'Apple Color Emoji',
          'Noto Color Emoji',
        ],
      ),
      scaffoldBackgroundColor: colorScheme.surface,
      appBarTheme: AppBarTheme(
        centerTitle: false,
        elevation: 0,
        scrolledUnderElevation: 2,
        backgroundColor: colorScheme.surface,
        foregroundColor: colorScheme.onSurface,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.6),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide(
            color: colorScheme.outlineVariant.withValues(alpha: 0.45),
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide(
            color: colorScheme.primary,
            width: 1.8,
          ),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide(color: colorScheme.error),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide(color: colorScheme.error, width: 1.8),
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          textStyle: baseTheme.textTheme.labelLarge?.copyWith(
            fontSize: 16,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PulseThemeScope(
      themeMode: _themeMode,
      onToggleTheme: _toggleTheme,
      child: MaterialApp(
        title: 'Pulse Chat',
        debugShowCheckedModeBanner: false,
        themeMode: _themeMode,
        theme: _buildTheme(Brightness.light),
        darkTheme: _buildTheme(Brightness.dark),
        initialRoute: LoginScreen.routeName,
        routes: {
          LoginScreen.routeName: (_) => const LoginScreen(),
        },
      ),
    );
  }
}

/// Animated Material 3 theme toggle button for screen app bars.
class ThemeToggleIconButton extends StatelessWidget {
  const ThemeToggleIconButton({super.key});

  @override
  Widget build(BuildContext context) {
    final scope = PulseThemeScope.maybeOf(context);
    if (scope == null) return const SizedBox.shrink();

    final isDark = scope.isDarkMode;
    return IconButton(
      key: const ValueKey('theme_toggle_button'),
      tooltip: isDark ? 'Switch to light mode' : 'Switch to dark mode',
      onPressed: scope.onToggleTheme,
      icon: AnimatedSwitcher(
        duration: const Duration(milliseconds: 280),
        transitionBuilder: (child, animation) {
          return RotationTransition(
            turns: Tween<double>(begin: 0.75, end: 1.0).animate(animation),
            child: ScaleTransition(scale: animation, child: child),
          );
        },
        child: Icon(
          isDark ? Icons.light_mode_rounded : Icons.dark_mode_rounded,
          key: ValueKey(isDark),
          color: isDark ? PulsePalette.sunsetAmber : PulsePalette.electricViolet,
        ),
      ),
    );
  }
}
