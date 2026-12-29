import 'package:flutter/material.dart';

import '../main.dart';
import 'chats_list_screen.dart';

/// Colorful Instagram-inspired Material 3 login screen with staggered
/// entrance animations and a gradient CTA button.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  static const String routeName = '/login';

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _nameFocusNode = FocusNode();

  late final AnimationController _entranceController;
  late final Animation<double> _logoScale;
  late final Animation<double> _logoFade;
  late final Animation<double> _cardFade;
  late final Animation<Offset> _cardSlide;

  @override
  void initState() {
    super.initState();
    _entranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    );

    _logoScale = CurvedAnimation(
      parent: _entranceController,
      curve: const Interval(0.0, 0.65, curve: Curves.easeOutBack),
    );
    _logoFade = CurvedAnimation(
      parent: _entranceController,
      curve: const Interval(0.0, 0.5, curve: Curves.easeOut),
    );
    _cardFade = CurvedAnimation(
      parent: _entranceController,
      curve: const Interval(0.25, 1.0, curve: Curves.easeOut),
    );
    _cardSlide = Tween<Offset>(
      begin: const Offset(0, 0.08),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _entranceController,
        curve: const Interval(0.25, 1.0, curve: Curves.easeOutCubic),
      ),
    );

    _entranceController.forward();
  }

  @override
  void dispose() {
    _entranceController.dispose();
    _nameController.dispose();
    _nameFocusNode.dispose();
    super.dispose();
  }

  void _enterChat() {
    final formState = _formKey.currentState;
    if (formState == null || !formState.validate()) {
      return;
    }

    final displayName = _nameController.text.trim();
    Navigator.of(context).pushReplacement(
      PulsePageRoute<void>(
        builder: (_) => ChatsListScreen(currentUserName: displayName),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final isDark = theme.brightness == Brightness.dark;

    return Scaffold(
      body: Stack(
        children: [
          // Ambient non-green colorful backdrop blobs
          Positioned(
            top: -90,
            right: -70,
            child: _AmbientGlowOrb(
              size: 260,
              color: PulsePalette.magentaPink.withValues(
                alpha: isDark ? 0.22 : 0.16,
              ),
            ),
          ),
          Positioned(
            top: 90,
            left: -80,
            child: _AmbientGlowOrb(
              size: 220,
              color: PulsePalette.sunsetAmber.withValues(
                alpha: isDark ? 0.18 : 0.15,
              ),
            ),
          ),
          Positioned(
            bottom: -100,
            right: -40,
            child: _AmbientGlowOrb(
              size: 280,
              color: PulsePalette.deepIndigo.withValues(
                alpha: isDark ? 0.24 : 0.14,
              ),
            ),
          ),
          SafeArea(
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 4,
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: const [
                      ThemeToggleIconButton(),
                    ],
                  ),
                ),
                Expanded(
                  child: GestureDetector(
                    onTap: () => FocusScope.of(context).unfocus(),
                    behavior: HitTestBehavior.translucent,
                    child: Center(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 24,
                          vertical: 12,
                        ),
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 420),
                          child: Form(
                            key: _formKey,
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                FadeTransition(
                                  opacity: _logoFade,
                                  child: ScaleTransition(
                                    scale: _logoScale,
                                    child: Column(
                                      children: [
                                        Container(
                                          width: 84,
                                          height: 84,
                                          decoration: BoxDecoration(
                                            gradient:
                                                PulsePalette.brandGradient,
                                            borderRadius:
                                                BorderRadius.circular(28),
                                            boxShadow: [
                                              BoxShadow(
                                                color: PulsePalette.magentaPink
                                                    .withValues(alpha: 0.35),
                                                blurRadius: 24,
                                                offset: const Offset(0, 10),
                                              ),
                                            ],
                                          ),
                                          child: const Icon(
                                            Icons.bolt_rounded,
                                            size: 44,
                                            color: Colors.white,
                                          ),
                                        ),
                                        const SizedBox(height: 22),
                                        ShaderMask(
                                          shaderCallback: (bounds) =>
                                              PulsePalette.brandGradient
                                                  .createShader(bounds),
                                          child: Text(
                                            'Pulse Chat',
                                            textAlign: TextAlign.center,
                                            style: theme.textTheme.headlineLarge
                                                ?.copyWith(
                                              fontWeight: FontWeight.w800,
                                              letterSpacing: -0.7,
                                              color: Colors.white,
                                            ),
                                          ),
                                        ),
                                        const SizedBox(height: 8),
                                        Text(
                                          'Vibrant messaging with fluid motion.',
                                          textAlign: TextAlign.center,
                                          style: theme.textTheme.bodyMedium
                                              ?.copyWith(
                                            color: colorScheme.onSurfaceVariant,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 30),
                                FadeTransition(
                                  opacity: _cardFade,
                                  child: SlideTransition(
                                    position: _cardSlide,
                                    child: Container(
                                      padding: const EdgeInsets.all(22),
                                      decoration: BoxDecoration(
                                        color: colorScheme.surfaceContainerLow
                                            .withValues(
                                          alpha: isDark ? 0.92 : 0.96,
                                        ),
                                        borderRadius: BorderRadius.circular(28),
                                        border: Border.all(
                                          color: colorScheme.outlineVariant
                                              .withValues(alpha: 0.35),
                                        ),
                                        boxShadow: [
                                          BoxShadow(
                                            color: PulsePalette.electricViolet
                                                .withValues(
                                              alpha: isDark ? 0.18 : 0.08,
                                            ),
                                            blurRadius: 28,
                                            offset: const Offset(0, 14),
                                          ),
                                        ],
                                      ),
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.stretch,
                                        children: [
                                          Row(
                                            children: [
                                              Container(
                                                width: 8,
                                                height: 22,
                                                decoration: BoxDecoration(
                                                  gradient: PulsePalette
                                                      .brandGradient,
                                                  borderRadius:
                                                      BorderRadius.circular(99),
                                                ),
                                              ),
                                              const SizedBox(width: 10),
                                              Text(
                                                'Join the Pulse',
                                                style: theme
                                                    .textTheme.titleMedium
                                                    ?.copyWith(
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                            ],
                                          ),
                                          const SizedBox(height: 6),
                                          Text(
                                            'Pick your display name to jump into lively chats and stories.',
                                            style: theme.textTheme.bodySmall
                                                ?.copyWith(
                                              color:
                                                  colorScheme.onSurfaceVariant,
                                            ),
                                          ),
                                          const SizedBox(height: 18),
                                          TextFormField(
                                            key: const ValueKey(
                                              'login_name_field',
                                            ),
                                            controller: _nameController,
                                            focusNode: _nameFocusNode,
                                            textCapitalization:
                                                TextCapitalization.words,
                                            textInputAction:
                                                TextInputAction.done,
                                            autofillHints: const [
                                              AutofillHints.name,
                                            ],
                                            onFieldSubmitted: (_) =>
                                                _enterChat(),
                                            decoration: const InputDecoration(
                                              labelText: 'Display Name',
                                              hintText: 'e.g. Alex Morgan',
                                              prefixIcon: Icon(
                                                Icons.person_outline_rounded,
                                              ),
                                            ),
                                            validator: (value) {
                                              final trimmed =
                                                  value?.trim() ?? '';
                                              if (trimmed.isEmpty) {
                                                return 'Please enter your name';
                                              }
                                              if (trimmed.length < 2) {
                                                return 'Name must be at least 2 characters';
                                              }
                                              return null;
                                            },
                                          ),
                                          const SizedBox(height: 20),
                                          _GradientActionButton(
                                            key: const ValueKey(
                                              'enter_chat_button',
                                            ),
                                            label: 'Enter Chat',
                                            icon: Icons.arrow_forward_rounded,
                                            onPressed: _enterChat,
                                          ),
                                        ],
                                      ),
                                    ),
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
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AmbientGlowOrb extends StatelessWidget {
  const _AmbientGlowOrb({
    required this.size,
    required this.color,
  });

  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(
            colors: [
              color,
              color.withValues(alpha: 0),
            ],
          ),
        ),
      ),
    );
  }
}

class _GradientActionButton extends StatefulWidget {
  const _GradientActionButton({
    super.key,
    required this.label,
    required this.icon,
    required this.onPressed,
  });

  final String label;
  final IconData icon;
  final VoidCallback onPressed;

  @override
  State<_GradientActionButton> createState() => _GradientActionButtonState();
}

class _GradientActionButtonState extends State<_GradientActionButton> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    final textStyle = Theme.of(context).textTheme.labelLarge?.copyWith(
          color: Colors.white,
          fontSize: 16,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.2,
        );

    return AnimatedScale(
      scale: _isPressed ? 0.97 : 1.0,
      duration: const Duration(milliseconds: 110),
      curve: Curves.easeOut,
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: PulsePalette.buttonGradient,
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: PulsePalette.magentaPink.withValues(alpha: 0.34),
              blurRadius: 16,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(18),
            onTapDown: (_) => setState(() => _isPressed = true),
            onTapCancel: () => setState(() => _isPressed = false),
            onTapUp: (_) => setState(() => _isPressed = false),
            onTap: widget.onPressed,
            child: SizedBox(
              height: 54,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(widget.icon, color: Colors.white, size: 20),
                  const SizedBox(width: 8),
                  Text(widget.label, style: textStyle),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
