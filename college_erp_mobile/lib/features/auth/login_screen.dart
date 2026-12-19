import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_theme.dart';
import '../../core/theme/theme_mode_provider.dart';
import 'auth_session_provider.dart';
import 'local_login_service.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _service = const LocalLoginService();
  bool _showPassword = false;
  String? _error;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _fillRole(LocalUserRole role) {
    setState(() {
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
    return Scaffold(
      backgroundColor: colors.background,
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final wide = constraints.maxWidth >= 900;
            if (wide) {
              return Row(
                children: [
                  Expanded(flex: 11, child: _WelcomePanel(colors: colors)),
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
                          child: _loginContent(context, colors, mobile: false),
                        ),
                      ),
                    ),
                  ),
                ],
              );
            }
            return Center(
              child: SingleChildScrollView(
                padding: EdgeInsets.symmetric(
                  horizontal: constraints.maxWidth > 560 ? 48 : 22,
                  vertical: 28,
                ),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 440),
                  child: _loginContent(context, colors, mobile: true),
                ),
              ),
            );
          },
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
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            const _BrandMark(size: 46),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Skillora',
                  style: textTheme.titleMedium?.copyWith(fontSize: 19),
                ),
                Text(
                  'INSTITUTE PORTAL',
                  style: TextStyle(
                    color: colors.muted,
                    fontSize: 10,
                    letterSpacing: 1.1,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
            const Spacer(),
            IconButton(
              key: const ValueKey('theme-toggle'),
              tooltip: Theme.of(context).brightness == Brightness.dark
                  ? 'Switch to light theme'
                  : 'Switch to dark theme',
              onPressed: () => ref.read(themeModeProvider.notifier).toggle(),
              icon: Icon(
                Theme.of(context).brightness == Brightness.dark
                    ? Icons.light_mode_outlined
                    : Icons.dark_mode_outlined,
                color: colors.muted,
              ),
            ),
          ],
        ),
        if (mobile) ...[
          const SizedBox(height: 38),
          Text(
            'ONE INSTITUTE · TWO WORKSPACES',
            style: TextStyle(
              color: colors.primary,
              fontSize: 10,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.15,
            ),
          ),
          const SizedBox(height: 9),
          Text(
            'Welcome back.\nYour workspace awaits.',
            style: textTheme.titleLarge?.copyWith(fontSize: 31, height: 1.18),
          ),
          const SizedBox(height: 8),
          Text(
            'Sign in to pick up where you left off.',
            style: textTheme.bodyLarge,
          ),
        ] else ...[
          const SizedBox(height: 46),
          Text(
            'Sign in to Skillora',
            style: textTheme.titleLarge?.copyWith(fontSize: 29),
          ),
          const SizedBox(height: 7),
          Text(
            'Use your institute account to continue.',
            style: textTheme.bodyLarge,
          ),
        ],
        const SizedBox(height: 25),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(22),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Your account', style: textTheme.titleMedium),
                const SizedBox(height: 20),
                Text('Email address', style: textTheme.labelLarge),
                const SizedBox(height: 7),
                TextField(
                  key: const ValueKey('email-field'),
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(
                    hintText: 'you@example.com',
                    prefixIcon: Icon(Icons.mail_outline_rounded),
                  ),
                  onChanged: (_) {
                    if (_error != null) setState(() => _error = null);
                  },
                ),
                const SizedBox(height: 17),
                Text('Password', style: textTheme.labelLarge),
                const SizedBox(height: 7),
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
                      tooltip: _showPassword
                          ? 'Hide password'
                          : 'Show password',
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
                const SizedBox(height: 22),
                SizedBox(
                  height: 50,
                  child: FilledButton(
                    key: const ValueKey('sign-in-button'),
                    onPressed: _submit,
                    child: const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text('Sign in'),
                        SizedBox(width: 9),
                        Icon(Icons.arrow_forward_rounded, size: 18),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        Row(
          children: [
            Expanded(child: Divider(color: colors.border)),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Text(
                'QUICK ACCESS',
                style: TextStyle(
                  color: colors.muted,
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1,
                ),
              ),
            ),
            Expanded(child: Divider(color: colors.border)),
          ],
        ),
        const SizedBox(height: 13),
        Row(
          children: [
            Expanded(
              child: _RoleButton(
                key: const ValueKey('teacher-demo'),
                role: 'Teacher',
                detail: 'Teaching workspace',
                icon: Icons.cast_for_education_rounded,
                onTap: () => _fillRole(LocalUserRole.teacher),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _RoleButton(
                key: const ValueKey('student-demo'),
                role: 'Student',
                detail: 'Learning workspace',
                icon: Icons.auto_stories_rounded,
                onTap: () => _fillRole(LocalUserRole.student),
              ),
            ),
          ],
        ),
        const SizedBox(height: 22),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.lock_outline_rounded, size: 14, color: colors.muted),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                'Secure access for your institute community',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 11, color: colors.muted),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _WelcomePanel extends StatelessWidget {
  const _WelcomePanel({required this.colors});
  final AppThemeColors colors;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.all(18),
    clipBehavior: Clip.antiAlias,
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(28),
      gradient: const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFF292965), Color(0xFF4948A4), Color(0xFF716FC7)],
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
          padding: const EdgeInsets.all(58),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Row(
                children: [
                  _BrandMark(size: 46),
                  SizedBox(width: 12),
                  Text(
                    'SKILLORA',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.4,
                    ),
                  ),
                ],
              ),
              const Spacer(),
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
                  'YOUR CAMPUS, IN SYNC',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    letterSpacing: 1.2,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const SizedBox(height: 22),
              const Text(
                'Learning moves\nforward together.',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 40,
                  height: 1.13,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'One simple place for classes, progress, and everything happening at your institute.',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: .78),
                  fontSize: 15,
                  height: 1.6,
                ),
              ),
              const SizedBox(height: 34),
              const Row(
                children: [
                  _FeaturePill(icon: Icons.menu_book_rounded, label: 'Learn'),
                  SizedBox(width: 10),
                  _FeaturePill(icon: Icons.groups_2_rounded, label: 'Connect'),
                  SizedBox(width: 10),
                  _FeaturePill(icon: Icons.trending_up_rounded, label: 'Grow'),
                ],
              ),
              const Spacer(),
              Text(
                'A more connected institute experience.',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: .62),
                  fontSize: 12,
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
      border: Border.all(color: Colors.white.withValues(alpha: .14)),
    ),
    child: Row(
      children: [
        Icon(icon, size: 16, color: Colors.white),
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

class _BrandMark extends StatelessWidget {
  const _BrandMark({required this.size});
  final double size;
  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      gradient: const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFF7777E7), Color(0xFF4B49BF)],
      ),
      borderRadius: BorderRadius.circular(14),
    ),
    child: Icon(Icons.school_outlined, color: Colors.white, size: size * .54),
  );
}

class _RoleButton extends StatelessWidget {
  const _RoleButton({
    super.key,
    required this.role,
    required this.detail,
    required this.icon,
    required this.onTap,
  });
  final String role;
  final String detail;
  final IconData icon;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => OutlinedButton(
    onPressed: onTap,
    style: OutlinedButton.styleFrom(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 13),
      alignment: Alignment.centerLeft,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
    child: Row(
      children: [
        Icon(icon, size: 20),
        const SizedBox(width: 9),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(role),
              const SizedBox(height: 2),
              Text(
                detail,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
      ],
    ),
  );
}
