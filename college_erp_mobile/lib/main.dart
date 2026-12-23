import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';

import 'core/theme/app_theme.dart';
import 'core/theme/theme_mode_provider.dart';
import 'features/auth/auth_session_provider.dart';
import 'features/auth/local_login_service.dart';
import 'features/auth/login_screen.dart';
import 'features/auth/welcome_screen.dart';
import 'features/role/portal_shell.dart';
import 'features/student/student_modules.dart';
import 'features/teacher/teacher_modules.dart';

const _settingsChannel = MethodChannel('com.skillora.erp/local_settings');

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final settings = await _settingsChannel
      .invokeMapMethod<String, Object?>('load')
      .catchError((Object _) => null);
  runApp(
    ProviderScope(
      overrides: [
        themeModeProvider.overrideWith(
          () => _InitialThemeModeController(
            (settings?['dark'] as bool?) ?? false,
          ),
        ),
        authSessionProvider.overrideWith(
          () => _InitialAuthSessionController(
            role: settings?['role'] as String?,
            email: settings?['email'] as String?,
          ),
        ),
      ],
      child: const MyApp(),
    ),
  );
}

class _InitialThemeModeController extends ThemeModeController {
  _InitialThemeModeController(this.dark);
  final bool dark;
  @override
  ThemeMode build() => ThemeMode.light;
}

class _InitialAuthSessionController extends AuthSessionController {
  _InitialAuthSessionController({required this.role, required this.email});
  final String? role;
  final String? email;
  @override
  LocalLoginResult? build() {
    if (email == null || (role != 'student' && role != 'teacher')) return null;
    return LocalLoginResult(
      role: role == 'student' ? LocalUserRole.student : LocalUserRole.teacher,
      email: email!,
    );
  }
}

class MyApp extends ConsumerWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp(
      title: 'Skillora Academic ERP',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.light,
      themeMode: ThemeMode.light,
      initialRoute: '/',
      onGenerateRoute: (settings) => _createGuardedRoute(settings, ref),
    );
  }

  Route<dynamic> _createGuardedRoute(RouteSettings settings, WidgetRef ref) {
    final session = ref.read(authSessionProvider);
    final path = settings.name ?? '/login';

    if (path == '/' && session == null) {
      return MaterialPageRoute(
        settings: settings,
        builder: (_) => const WelcomeScreen(),
      );
    }

    if (path == '/login' || path == '/') {
      if (session == null) {
        return MaterialPageRoute(
          settings: settings,
          builder: (_) => const LoginScreen(),
        );
      }
      return MaterialPageRoute(
        settings: settings,
        builder: (_) => PortalShell(
          role: session.role,
          email: session.email,
          initialModule: 'dashboard',
        ),
      );
    }

    if (session == null) return _loginRoute(settings);

    final parts = path.split('/').where((part) => part.isNotEmpty).toList();
    if (parts.length != 2) return _unauthorizedRoute(settings);

    final rolePrefix = parts[0];
    final moduleId = parts[1];
    final isStudentRoute = rolePrefix == 'student';
    final isTeacherRoute = rolePrefix == 'teacher';
    if ((isStudentRoute && session.role != LocalUserRole.student) ||
        (isTeacherRoute && session.role != LocalUserRole.teacher)) {
      return _unauthorizedRoute(settings);
    }
    if (!isStudentRoute && !isTeacherRoute) {
      return _unauthorizedRoute(settings);
    }

    final modules = isStudentRoute
        ? studentModules.map((module) => module.id)
        : teacherModules.map((module) => module.id);
    if (!modules.contains(moduleId)) return _unauthorizedRoute(settings);

    return MaterialPageRoute(
      settings: settings,
      builder: (_) => PortalShell(
        role: session.role,
        email: session.email,
        initialModule: moduleId,
      ),
    );
  }

  Route<dynamic> _loginRoute(RouteSettings settings) {
    return MaterialPageRoute(
      settings: settings,
      builder: (_) => const LoginScreen(),
    );
  }

  Route<dynamic> _unauthorizedRoute(RouteSettings settings) {
    return MaterialPageRoute(
      settings: settings,
      builder: (_) => const UnauthorizedRouteScreen(),
    );
  }
}

class UnauthorizedRouteScreen extends ConsumerWidget {
  const UnauthorizedRouteScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Access blocked')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.block_outlined, size: 40),
                  const SizedBox(height: 12),
                  Text(
                    'You do not have access to this route.',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 16),
                  FilledButton(
                    onPressed: () {
                      ref.read(authSessionProvider.notifier).signOut();
                      Navigator.of(
                        context,
                      ).pushNamedAndRemoveUntil('/login', (_) => false);
                    },
                    child: const Text('Return to login'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
