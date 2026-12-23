import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_theme.dart';
import '../../shared/ui/skillora_brand.dart';
import 'auth_session_provider.dart';
import 'local_login_service.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  static const _royalBlue = Color(0xFF0755C9);
  static const _deepNavy = skilloraNavy;
  static const _gold = skilloraGold;
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _service = const LocalLoginService();
  bool _showPassword = false;
  LocalUserRole _selectedRole = LocalUserRole.student;
  String? _error;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _fillRole(LocalUserRole role) {
    setState(() {
      _selectedRole = role;
      _emailController.text = role == LocalUserRole.student
          ? LocalLoginService.studentEmail
          : LocalLoginService.teacherEmail;
      _passwordController.clear();
      _showPassword = false;
      _error = null;
    });
  }

  void _submit() {
    final emailError = _service.validateEmail(_emailController.text);
    if (emailError != null) {
      setState(() => _error = emailError);
      return;
    }
    if (_passwordController.text.isEmpty) {
      setState(() => _error = 'Enter your password.');
      return;
    }
    final result = _service.signIn(
      _emailController.text,
      _passwordController.text,
    );
    if (result == null) {
      setState(() => _error = 'Invalid email or password.');
      return;
    }
    ref.read(authSessionProvider.notifier).signIn(result);
    final prefix = result.role == LocalUserRole.student
        ? '/student'
        : '/teacher';
    Navigator.of(context).pushReplacementNamed('$prefix/dashboard');
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).brightness == Brightness.dark
        ? AppTheme.darkColors
        : AppTheme.lightColors;
    final baseTheme = Theme.of(context);
    final isDark = baseTheme.brightness == Brightness.dark;
    final loginTheme = baseTheme.copyWith(
      colorScheme: baseTheme.colorScheme.copyWith(
        primary: _royalBlue,
        primaryContainer: const Color(0xFFDCEAFF),
        onPrimaryContainer: _deepNavy,
        secondary: _gold,
      ),
      inputDecorationTheme: baseTheme.inputDecorationTheme.copyWith(
        filled: true,
        fillColor: isDark
            ? baseTheme.colorScheme.surfaceContainerHigh
            : const Color(0xFFF8FAFF),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 15,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(
            color: isDark ? const Color(0xFF334155) : const Color(0xFFD5E1F7),
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: _royalBlue, width: 1.6),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: baseTheme.filledButtonTheme.style?.copyWith(
          backgroundColor: const WidgetStatePropertyAll(_deepNavy),
          foregroundColor: const WidgetStatePropertyAll(Colors.white),
          shape: WidgetStatePropertyAll(
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
        ),
      ),
    );
    return Theme(
      data: loginTheme,
      child: Scaffold(
        backgroundColor: isDark
            ? const Color(0xFF0B1220)
            : const Color(0xFFF4F7FD),
        body: SafeArea(
          child: LayoutBuilder(
            builder: (context, constraints) {
              final wide = constraints.maxWidth >= 900;
              if (wide) {
                return Row(
                  children: [
                    const Expanded(flex: 11, child: _WelcomePanel()),
                    Expanded(
                      flex: 9,
                      child: Center(
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 56,
                            vertical: 32,
                          ),
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 440),
                            child: _loginContent(
                              context,
                              colors,
                              mobile: false,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                );
              }
              return SingleChildScrollView(
                child: Column(
                  children: [
                    const _MobileLoginHeader(),
                    Padding(
                      padding: EdgeInsets.fromLTRB(
                        constraints.maxWidth > 560 ? 48 : 20,
                        12,
                        constraints.maxWidth > 560 ? 48 : 20,
                        28,
                      ),
                      child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 440),
                          child: _loginContent(context, colors, mobile: true),
                        ),
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _loginContent(
    BuildContext context,
    AppThemeColors colors, {
    required bool mobile,
  }) {
    final textTheme = Theme.of(context).textTheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (!mobile) ...[
          const SkilloraBrandLockup(markSize: 44, wordmarkSize: 22),
          const SizedBox(height: 36),
        ],
        Text(
          'Login',
          style: textTheme.titleLarge?.copyWith(
            fontSize: mobile ? 26 : 30,
            fontWeight: FontWeight.w800,
            color: isDark ? Colors.white : skilloraNavy,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Access your Skillora Academic ERP account',
          style: textTheme.bodyMedium?.copyWith(color: colors.muted),
        ),
        const SizedBox(height: 18),
        Row(
          children: [
            Expanded(
              child: _WorkspaceChoice(
                key: const ValueKey('student-demo'),
                title: 'Student',
                icon: Icons.school_rounded,
                selected: _selectedRole == LocalUserRole.student,
                onTap: () => _fillRole(LocalUserRole.student),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _WorkspaceChoice(
                key: const ValueKey('teacher-demo'),
                title: 'Teacher',
                icon: Icons.groups_rounded,
                selected: _selectedRole == LocalUserRole.teacher,
                onTap: () => _fillRole(LocalUserRole.teacher),
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Container(
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF141E2E) : Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: isDark ? const Color(0xFF283548) : const Color(0xFFE1E9F8),
            ),
            boxShadow: isDark
                ? null
                : const [
                    BoxShadow(
                      color: Color(0x12061B4A),
                      blurRadius: 18,
                      offset: Offset(0, 6),
                    ),
                  ],
          ),
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Email address', style: textTheme.labelLarge),
              const SizedBox(height: 6),
              TextField(
                key: const ValueKey('email-field'),
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                autocorrect: false,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  hintText: 'Enter your email address',
                  prefixIcon: Icon(Icons.mail_outline_rounded),
                ),
                onChanged: (_) {
                  if (_error != null) setState(() => _error = null);
                },
              ),
              const SizedBox(height: 14),
              Text('Password', style: textTheme.labelLarge),
              const SizedBox(height: 6),
              TextField(
                key: const ValueKey('password-field'),
                controller: _passwordController,
                obscureText: !_showPassword,
                textInputAction: TextInputAction.done,
                onSubmitted: (_) => _submit(),
                decoration: InputDecoration(
                  hintText: 'Enter your password',
                  prefixIcon: const Icon(Icons.lock_outline_rounded),
                  suffixIcon: IconButton(
                    key: const ValueKey('password-visibility'),
                    tooltip: _showPassword ? 'Hide password' : 'Show password',
                    onPressed: () =>
                        setState(() => _showPassword = !_showPassword),
                    icon: Icon(
                      _showPassword
                          ? Icons.visibility_off_outlined
                          : Icons.visibility_outlined,
                    ),
                  ),
                ),
                onChanged: (_) {
                  if (_error != null) setState(() => _error = null);
                },
              ),
              if (_error != null) ...[
                const SizedBox(height: 10),
                Text(
                  _error!,
                  key: const ValueKey('login-error'),
                  style: TextStyle(
                    color: colors.dangerText,
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
              const SizedBox(height: 20),
              SizedBox(
                height: 52,
                child: FilledButton(
                  key: const ValueKey('sign-in-button'),
                  onPressed: _submit,
                  child: const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'Login',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      SizedBox(width: 8),
                      Icon(Icons.arrow_forward_rounded, size: 18),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.lock_outline_rounded, size: 14, color: colors.muted),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                'Need access? Contact your academic administrator.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 11.5, color: colors.muted),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _MobileLoginHeader extends StatelessWidget {
  const _MobileLoginHeader();

  @override
  Widget build(BuildContext context) => ClipPath(
    clipper: _LoginHeaderClipper(),
    child: Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 14, 14, 34),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF04163F), Color(0xFF0A2E72), Color(0xFF0746A6)],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            right: -12,
            bottom: -14,
            child: Icon(
              Icons.school_rounded,
              size: 132,
              color: Colors.white.withValues(alpha: .06),
            ),
          ),
          Column(
            children: [
              const SizedBox(height: 10),
              Image.asset(
                skilloraLogoAsset,
                width: 96,
                height: 96,
                fit: BoxFit.contain,
                filterQuality: FilterQuality.high,
                semanticLabel: 'Skillora official logo',
              ),
              const SizedBox(height: 10),
              const Text(
                'Skillora Academic ERP',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -.3,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                'Learn  •  Manage  •  Grow',
                style: TextStyle(
                  color: skilloraGold.withValues(alpha: .95),
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

class _LoginHeaderClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) => Path()
    ..lineTo(0, size.height - 26)
    ..quadraticBezierTo(
      size.width * .5,
      size.height + 10,
      size.width,
      size.height - 26,
    )
    ..lineTo(size.width, 0)
    ..close();

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}

class _WelcomePanel extends StatelessWidget {
  const _WelcomePanel();
  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.all(18),
    clipBehavior: Clip.antiAlias,
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(28),
      gradient: const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFF041C4C), Color(0xFF073F91), Color(0xFF0873F9)],
      ),
    ),
    child: Stack(
      children: [
        Positioned(
          right: -100,
          top: -100,
          child: Container(
            width: 360,
            height: 360,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(
                color: Colors.white.withValues(alpha: .08),
                width: 52,
              ),
            ),
          ),
        ),
        Positioned(
          right: 28,
          bottom: 12,
          child: Icon(
            Icons.school_rounded,
            size: 330,
            color: Colors.white.withValues(alpha: .06),
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(46),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SkilloraBrandLockup(
                light: true,
                markSize: 46,
                wordmarkSize: 24,
              ),
              const Spacer(),
              Center(
                child: Image.asset(
                  skilloraLogoAsset,
                  width: 168,
                  height: 168,
                  fit: BoxFit.contain,
                  filterQuality: FilterQuality.high,
                  semanticLabel: 'Skillora official logo',
                ),
              ),
              const SizedBox(height: 24),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: .12),
                  borderRadius: BorderRadius.circular(30),
                ),
                child: const Text(
                  'SKILLORA ACADEMIC ERP',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    letterSpacing: 1.2,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const SizedBox(height: 18),
              const Text(
                'Learning moves\nforward together.',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 38,
                  height: 1.13,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 14),
              Text(
                'One simple place for classes, progress, and everything happening in your academic journey.',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: .82),
                  fontSize: 15,
                  height: 1.6,
                ),
              ),
              const SizedBox(height: 24),
              const Wrap(
                spacing: 9,
                runSpacing: 9,
                children: [
                  _FeaturePill(icon: Icons.menu_book_rounded, label: 'Learn'),
                  _FeaturePill(
                    icon: Icons.calendar_month_rounded,
                    label: 'Plan',
                  ),
                  _FeaturePill(icon: Icons.trending_up_rounded, label: 'Grow'),
                ],
              ),
              const Spacer(),
              Text(
                'Learn  •  Manage  •  Grow',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: .76),
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _FeaturePill extends StatelessWidget {
  const _FeaturePill({required this.icon, required this.label});
  final IconData icon;
  final String label;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: .1),
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: Colors.white.withValues(alpha: .18)),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 16, color: skilloraGold),
        const SizedBox(width: 7),
        Text(
          label,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 12,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    ),
  );
}

class _WorkspaceChoice extends StatelessWidget {
  const _WorkspaceChoice({
    super.key,
    required this.title,
    required this.icon,
    required this.selected,
    required this.onTap,
  });
  final String title;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final foreground = selected ? Colors.white : skilloraNavy;
    return Material(
      color: selected ? skilloraNavy : const Color(0xFFEAF1FF),
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          height: 48,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: selected ? skilloraNavy : const Color(0xFFC9D8F5),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 19, color: foreground),
              const SizedBox(width: 8),
              Text(
                title,
                style: TextStyle(
                  color: foreground,
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
