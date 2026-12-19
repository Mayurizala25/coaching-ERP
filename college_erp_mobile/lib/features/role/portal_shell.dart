import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/theme_mode_provider.dart';
import '../../data/local/providers.dart';
import '../auth/auth_session_provider.dart';
import '../auth/local_login_service.dart';
import 'role_dashboard_screen.dart';
import '../student/student_academic_screens.dart';
import '../student/student_attendance_fees_screens.dart';
import '../student/student_live_classes_screen.dart';
import '../student/student_modules.dart';
import '../student/student_read_only_screens.dart';
import '../teacher/teacher_modules.dart';
import '../teacher/teacher_attendance_live_classes_screens.dart';
import '../teacher/teacher_academic_management_screen.dart';
import '../teacher/teacher_student_management_screen.dart';
import 'role_account_screens.dart';

class PortalShell extends ConsumerStatefulWidget {
  const PortalShell({
    super.key,
    required this.role,
    required this.email,
    this.initialModule = 'dashboard',
  });

  final LocalUserRole role;
  final String email;
  final String initialModule;

  @override
  ConsumerState<PortalShell> createState() => _PortalShellState();
}

class _PortalShellState extends ConsumerState<PortalShell> {
  late String _selectedModule;
  String _selectedAcademicTab = 'courses';
  final List<({String moduleId, String academicTab})> _moduleHistory = [];

  @override
  void initState() {
    super.initState();
    if (widget.role == LocalUserRole.student) {
      _selectedModule = widget.initialModule;
      return;
    }
    switch (widget.initialModule) {
      case 'course-content':
        _selectedModule = 'my-courses';
        _selectedAcademicTab = 'content';
        break;
      case 'study-materials':
        _selectedModule = 'my-courses';
        _selectedAcademicTab = 'materials';
        break;
      default:
        _selectedModule = widget.initialModule;
    }
  }

  @override
  Widget build(BuildContext context) {
    final isStudent = widget.role == LocalUserRole.student;
    final allModules =
        (isStudent
              ? studentModules
                    .map(
                      (module) => _MenuItem(
                        id: module.id,
                        label: module.label,
                        icon: module.icon,
                        showInMenu: module.showInMenu,
                      ),
                    )
                    .toList()
              : teacherModules
                    .map(
                      (module) => _MenuItem(
                        id: module.id,
                        label: module.label,
                        icon: module.icon,
                        showInMenu: module.showInMenu,
                      ),
                    )
                    .toList())
          ..add(
            const _MenuItem(
              id: 'more',
              label: 'More',
              icon: Icons.more_horiz,
              showInMenu: false,
            ),
          );
    final selected = allModules.firstWhere(
      (module) => module.id == _selectedModule,
      orElse: () => allModules.first,
    );
    void navigateToModule(String moduleId) {
      if (!allModules.any((module) => module.id == moduleId)) return;
      final targetModule =
          !isStudent &&
              (moduleId == 'course-content' || moduleId == 'study-materials')
          ? 'my-courses'
          : moduleId;
      final targetTab = moduleId == 'course-content'
          ? 'content'
          : moduleId == 'study-materials'
          ? 'materials'
          : moduleId == 'my-courses'
          ? 'courses'
          : _selectedAcademicTab;
      if (_selectedModule == targetModule &&
          _selectedAcademicTab == targetTab) {
        return;
      }
      if (targetModule == 'dashboard') {
        _moduleHistory.clear();
      } else {
        _moduleHistory.add((
          moduleId: _selectedModule,
          academicTab: _selectedAcademicTab,
        ));
      }
      setState(() {
        _selectedModule = targetModule;
        _selectedAcademicTab = targetTab;
      });
    }

    return PopScope<Object?>(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _handleSystemBack();
      },
      child: Scaffold(
        appBar: AppBar(
          automaticallyImplyLeading: false,
          title: selected.id == 'dashboard'
              ? const Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Skillora',
                      style: TextStyle(
                        fontSize: 16,
                        height: 1.05,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    SizedBox(height: 3),
                    Text(
                      'Institute ERP',
                      style: TextStyle(fontSize: 12, height: 1.05),
                    ),
                  ],
                )
              : Text(selected.label),
          centerTitle: false,
          surfaceTintColor: Colors.transparent,
          actions: [
            IconButton(
              key: const ValueKey('role-theme-toggle'),
              tooltip: Theme.of(context).brightness == Brightness.dark
                  ? 'Switch to light theme'
                  : 'Switch to dark theme',
              onPressed: () => ref.read(themeModeProvider.notifier).toggle(),
              icon: Icon(
                Theme.of(context).brightness == Brightness.dark
                    ? Icons.light_mode_outlined
                    : Icons.dark_mode_outlined,
              ),
            ),
          ],
        ),
        body: RefreshIndicator(
          key: const ValueKey('portal-pull-to-refresh'),
          onRefresh: _refreshLocalRecords,
          child: Theme(
            data: isStudent
                ? _studentTheme(Theme.of(context))
                : _teacherTheme(Theme.of(context)),
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 200),
              switchInCurve: Curves.easeOutCubic,
              switchOutCurve: Curves.easeInCubic,
              transitionBuilder: (child, animation) => FadeTransition(
                opacity: animation,
                child: SlideTransition(
                  position: Tween<Offset>(
                    begin: const Offset(0, 0.012),
                    end: Offset.zero,
                  ).animate(animation),
                  child: child,
                ),
              ),
              child: KeyedSubtree(
                key: ValueKey('$_selectedModule-$_selectedAcademicTab'),
                child: selected.id == 'more'
                    ? _MorePage(role: widget.role, onNavigate: navigateToModule)
                    : selected.id == 'dashboard'
                    ? RoleDashboardScreen(
                        role: widget.role,
                        email: widget.email,
                        onNavigate: navigateToModule,
                      )
                    : isStudent &&
                          const {
                            'my-courses',
                            'my-batches',
                            'my-timetable',
                          }.contains(selected.id)
                    ? StudentAcademicScreen(
                        moduleId: selected.id,
                        onNavigate: navigateToModule,
                      )
                    : isStudent &&
                          const {
                            'assignments',
                            'study-materials',
                          }.contains(selected.id)
                    ? StudentReadOnlyScreen(
                        moduleId: selected.id,
                        onNavigate: navigateToModule,
                      )
                    : isStudent && selected.id == 'my-attendance'
                    ? StudentAttendanceScreen(onNavigate: navigateToModule)
                    : isStudent && selected.id == 'fees'
                    ? StudentFeesScreen(onNavigate: navigateToModule)
                    : isStudent && selected.id == 'live-classes'
                    ? const StudentLiveClassesScreen()
                    : isStudent &&
                          const {
                            'notifications',
                            'my-profile',
                          }.contains(selected.id)
                    ? RoleAccountScreen(
                        role: widget.role,
                        email: widget.email,
                        moduleId: selected.id,
                      )
                    : !isStudent && selected.id == 'my-students'
                    ? TeacherStudentManagementScreen(
                        onNavigate: navigateToModule,
                      )
                    : !isStudent && selected.id == 'my-batches'
                    ? TeacherBatchesScreen(onNavigate: navigateToModule)
                    : !isStudent && selected.id == 'my-timetable'
                    ? TeacherTimetableScreen(onNavigate: navigateToModule)
                    : !isStudent && selected.id == 'my-courses'
                    ? TeacherAcademicManagementScreen(
                        key: ValueKey(_selectedAcademicTab),
                        initialTab: _selectedAcademicTab,
                      )
                    : !isStudent && selected.id == 'attendance'
                    ? TeacherAttendanceScreen(onNavigate: navigateToModule)
                    : !isStudent && selected.id == 'live-classes'
                    ? TeacherLiveClassesScreen(onNavigate: navigateToModule)
                    : !isStudent && selected.id == 'assignments'
                    ? TeacherAssignmentsScreen(onNavigate: navigateToModule)
                    : !isStudent &&
                          const {
                            'notifications',
                            'my-profile',
                          }.contains(selected.id)
                    ? RoleAccountScreen(
                        role: widget.role,
                        email: widget.email,
                        moduleId: selected.id,
                      )
                    : Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 620),
                          child: SingleChildScrollView(
                            physics: const AlwaysScrollableScrollPhysics(),
                            padding: const EdgeInsets.all(24),
                            child: Card(
                              child: Padding(
                                padding: const EdgeInsets.all(20),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      selected.icon,
                                      size: 36,
                                      color: Theme.of(
                                        context,
                                      ).colorScheme.primary,
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      selected.label,
                                      key: const ValueKey('module-title'),
                                      style: Theme.of(
                                        context,
                                      ).textTheme.titleLarge,
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      'Local workspace',
                                      style: Theme.of(
                                        context,
                                      ).textTheme.bodyMedium,
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      'This module is not available in this mobile portal.',
                                      style: Theme.of(
                                        context,
                                      ).textTheme.bodyLarge,
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      widget.email,
                                      style: Theme.of(
                                        context,
                                      ).textTheme.bodySmall,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
              ),
            ),
          ),
        ),
        bottomNavigationBar: SafeArea(
          top: false,
          child: Container(
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.surface,
              border: Border(
                top: BorderSide(
                  color: Theme.of(context).colorScheme.outlineVariant,
                ),
              ),
            ),
            child: NavigationBar(
              height: 64,
              elevation: 0,
              backgroundColor: Theme.of(context).colorScheme.surface,
              indicatorColor: Theme.of(context).colorScheme.primaryContainer,
              indicatorShape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
              labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
              selectedIndex: isStudent
                  ? switch (selected.id) {
                      'dashboard' => 0,
                      'my-courses' => 1,
                      'my-timetable' => 2,
                      _ => 3,
                    }
                  : switch (selected.id) {
                      'dashboard' => 0,
                      'my-timetable' => 1,
                      'attendance' => 2,
                      _ => 3,
                    },
              onDestinationSelected: (index) {
                if (isStudent) {
                  const ids = [
                    'dashboard',
                    'my-courses',
                    'my-timetable',
                    'more',
                  ];
                  navigateToModule(ids[index]);
                } else {
                  const ids = [
                    'dashboard',
                    'my-timetable',
                    'attendance',
                    'more',
                  ];
                  navigateToModule(ids[index]);
                }
              },
              destinations: isStudent
                  ? const [
                      NavigationDestination(
                        icon: Icon(Icons.dashboard_outlined),
                        selectedIcon: Icon(Icons.dashboard),
                        label: 'Home',
                      ),
                      NavigationDestination(
                        icon: Icon(Icons.menu_book_outlined),
                        selectedIcon: Icon(Icons.menu_book),
                        label: 'Courses',
                      ),
                      NavigationDestination(
                        icon: Icon(Icons.calendar_month_outlined),
                        selectedIcon: Icon(Icons.calendar_month),
                        label: 'Timetable',
                      ),
                      NavigationDestination(
                        icon: Icon(Icons.more_horiz),
                        selectedIcon: Icon(Icons.more_horiz),
                        label: 'More',
                      ),
                    ]
                  : const [
                      NavigationDestination(
                        icon: Icon(Icons.dashboard_outlined),
                        selectedIcon: Icon(Icons.dashboard),
                        label: 'Home',
                      ),
                      NavigationDestination(
                        icon: Icon(Icons.calendar_month_outlined),
                        selectedIcon: Icon(Icons.calendar_month),
                        label: 'Timetable',
                      ),
                      NavigationDestination(
                        icon: Icon(Icons.fact_check_outlined),
                        selectedIcon: Icon(Icons.fact_check),
                        label: 'Attendance',
                      ),
                      NavigationDestination(
                        icon: Icon(Icons.more_horiz),
                        selectedIcon: Icon(Icons.more_horiz),
                        label: 'More',
                      ),
                    ],
            ),
          ),
        ),
      ),
    );
  }

  void _handleSystemBack() {
    if (_moduleHistory.isNotEmpty) {
      final previous = _moduleHistory.removeLast();
      setState(() {
        _selectedModule = previous.moduleId;
        _selectedAcademicTab = previous.academicTab;
      });
      return;
    }
    if (_selectedModule != 'dashboard') {
      setState(() {
        _selectedModule = 'dashboard';
        _selectedAcademicTab = 'courses';
      });
    }
  }

  Future<void> _refreshLocalRecords() async {
    if (widget.role == LocalUserRole.student) {
      ref.invalidate(studentCoursesProvider);
      ref.invalidate(studentBatchesProvider);
      ref.invalidate(studentSessionsProvider);
      ref.invalidate(studentAttendanceProvider);
      ref.invalidate(studentFeesProvider);
      ref.invalidate(studentLiveClassesProvider);
      ref.invalidate(studentWorkProvider);
      ref.invalidate(roleAccountProvider('student'));
    } else {
      ref.invalidate(teacherStudentRosterProvider);
      ref.invalidate(teacherAssignmentsProvider);
      ref.invalidate(teacherAcademicDataProvider);
      ref.invalidate(teacherAttendanceDatabaseProvider);
      ref.invalidate(teacherOperationsDataProvider);
      ref.invalidate(roleAccountProvider('teacher'));
    }
    await Future<void>.delayed(const Duration(milliseconds: 300));
  }
}

ThemeData _studentTheme(ThemeData base) => base.copyWith(
  scaffoldBackgroundColor: base.brightness == Brightness.dark
      ? const Color(0xFF101827)
      : const Color(0xFFF4F6FB),
  cardTheme: base.cardTheme.copyWith(
    elevation: 0,
    margin: EdgeInsets.zero,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: BorderSide(
        color: base.colorScheme.outlineVariant.withValues(alpha: 0.72),
      ),
    ),
  ),
  inputDecorationTheme: base.inputDecorationTheme.copyWith(
    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
  ),
  chipTheme: base.chipTheme.copyWith(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: base.filledButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 14),
      ),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: base.outlinedButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 14),
      ),
    ),
  ),
  textButtonTheme: TextButtonThemeData(
    style: base.textButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size(0, 36)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 10),
      ),
    ),
  ),
  iconButtonTheme: IconButtonThemeData(
    style: base.iconButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size.square(40)),
      padding: const WidgetStatePropertyAll(EdgeInsets.all(8)),
    ),
  ),
);

ThemeData _teacherTheme(ThemeData base) => base.copyWith(
  colorScheme: base.colorScheme.copyWith(
    secondary: const Color(0xFF327A91),
    tertiary: const Color(0xFF327A91),
  ),
  scaffoldBackgroundColor: base.brightness == Brightness.dark
      ? const Color(0xFF101827)
      : const Color(0xFFF4F6FB),
  cardTheme: base.cardTheme.copyWith(
    elevation: 0,
    margin: EdgeInsets.zero,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: BorderSide(
        color: base.colorScheme.outlineVariant.withValues(alpha: 0.72),
      ),
    ),
  ),
  inputDecorationTheme: base.inputDecorationTheme.copyWith(
    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
  ),
  chipTheme: base.chipTheme.copyWith(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: base.filledButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 14),
      ),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: base.outlinedButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 14),
      ),
    ),
  ),
  textButtonTheme: TextButtonThemeData(
    style: base.textButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size(0, 36)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 10),
      ),
    ),
  ),
  iconButtonTheme: IconButtonThemeData(
    style: base.iconButtonTheme.style?.copyWith(
      minimumSize: const WidgetStatePropertyAll(Size.square(40)),
      padding: const WidgetStatePropertyAll(EdgeInsets.all(8)),
    ),
  ),
);

class _MenuItem {
  const _MenuItem({
    required this.id,
    required this.label,
    required this.icon,
    required this.showInMenu,
  });

  final String id;
  final String label;
  final IconData icon;
  final bool showInMenu;
}

class _MorePage extends ConsumerWidget {
  const _MorePage({required this.role, required this.onNavigate});

  final LocalUserRole role;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isStudent = role == LocalUserRole.student;
    final excluded = isStudent
        ? const {
            'dashboard',
            'my-courses',
            'my-timetable',
            'my-profile',
            'notifications',
          }
        : const {
            'dashboard',
            'my-timetable',
            'attendance',
            'my-profile',
            'notifications',
          };
    final features = isStudent
        ? studentModules
              .where((module) => !excluded.contains(module.id))
              .map((module) => (module.id, module.label, module.icon))
              .toList()
        : teacherModules
              .where((module) => !excluded.contains(module.id))
              .map((module) => (module.id, module.label, module.icon))
              .toList();

    Widget row(String title, IconData icon, VoidCallback onTap, {Key? key}) =>
        ListTile(
          key: key,
          dense: true,
          leading: Icon(icon, size: 21),
          title: Text(title),
          trailing: const Icon(Icons.chevron_right, size: 18),
          onTap: onTap,
        );

    return SingleChildScrollView(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF373779), Color(0xFF514EB2)],
                ),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Row(
                children: [
                  const CircleAvatar(
                    backgroundColor: Color(0x337777E7),
                    foregroundColor: Colors.white,
                    child: Icon(Icons.grid_view_rounded),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isStudent ? 'Student workspace' : 'Teacher workspace',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(color: Colors.white),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Skillora · ${isStudent ? 'Learning' : 'Teaching'} portal',
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: Colors.white.withValues(alpha: .78),
                              ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            Text('ALL FEATURES', style: Theme.of(context).textTheme.labelLarge),
            const SizedBox(height: 6),
            Card(
              child: Column(
                children: features
                    .map(
                      (item) =>
                          row(item.$2, item.$3, () => onNavigate(item.$1)),
                    )
                    .toList(),
              ),
            ),
            const SizedBox(height: 14),
            Text('ACCOUNT', style: Theme.of(context).textTheme.labelLarge),
            const SizedBox(height: 6),
            Card(
              child: Column(
                children: [
                  row(
                    'My Profile',
                    Icons.person_outline_rounded,
                    () => onNavigate('my-profile'),
                    key: const ValueKey('more-profile'),
                  ),
                  row(
                    'Notifications',
                    Icons.notifications_none_outlined,
                    () => onNavigate('notifications'),
                    key: const ValueKey('more-notifications'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            OutlinedButton.icon(
              key: const ValueKey('more-sign-out'),
              onPressed: () {
                ref.read(authSessionProvider.notifier).signOut();
                Navigator.of(
                  context,
                ).pushNamedAndRemoveUntil('/login', (_) => false);
              },
              icon: const Icon(Icons.logout_rounded),
              label: const Text('Sign out'),
            ),
          ],
        ),
      ),
    );
  }
}
