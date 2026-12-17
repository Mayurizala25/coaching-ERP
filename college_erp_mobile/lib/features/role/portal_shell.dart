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
    final roleTitle = isStudent ? 'Student Portal' : 'Teacher Portal';
    final allModules = isStudent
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
              .toList();
    final modules = allModules.where((module) => module.showInMenu).toList();
    final selected = allModules.firstWhere(
      (module) => module.id == _selectedModule,
      orElse: () => allModules.first,
    );
    final themeMode = ref.watch(themeModeProvider);
    final isDark = themeMode == ThemeMode.dark;

    void navigateToModule(String moduleId) {
      if (!allModules.any((module) => module.id == moduleId)) return;
      setState(() {
        if (isStudent) {
          _selectedModule = moduleId;
          return;
        }
        switch (moduleId) {
          case 'course-content':
            _selectedModule = 'my-courses';
            _selectedAcademicTab = 'content';
            break;
          case 'study-materials':
            _selectedModule = 'my-courses';
            _selectedAcademicTab = 'materials';
            break;
          default:
            _selectedModule = moduleId;
            if (moduleId == 'my-courses') _selectedAcademicTab = 'courses';
        }
      });
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(selected.label),
        centerTitle: false,
        surfaceTintColor: Colors.transparent,
        actions: [
          IconButton(
            key: const ValueKey('role-notifications-shortcut'),
            tooltip: 'Notifications',
            onPressed: () => navigateToModule('notifications'),
            icon: const Icon(Icons.notifications_none_outlined),
          ),
          IconButton(
            key: const ValueKey('role-profile-shortcut'),
            tooltip: 'My profile',
            onPressed: () => navigateToModule('my-profile'),
            icon: const Icon(Icons.person_outline),
          ),
          IconButton(
            key: const ValueKey('role-theme-toggle'),
            tooltip: isDark ? 'Switch to light theme' : 'Switch to dark theme',
            onPressed: () => ref.read(themeModeProvider.notifier).toggle(),
            icon: Icon(
              isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
            ),
          ),
        ],
      ),
      drawer: Drawer(
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 14, 14, 10),
                child: Row(
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF7777E7), Color(0xFF4B49BF)],
                        ),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(
                        Icons.school_outlined,
                        color: Colors.white,
                        size: 21,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Skillora',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          Text(
                            roleTitle,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: ListView(
                  key: ValueKey(isStudent ? 'student-menu' : 'teacher-menu'),
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  children: modules.map((module) {
                    final selectedItem = module.id == _selectedModule;
                    return ListTile(
                      key: ValueKey('module-${module.id}'),
                      selected: selectedItem,
                      leading: Icon(module.icon),
                      title: Text(module.label),
                      selectedTileColor: Theme.of(
                        context,
                      ).colorScheme.primary.withValues(alpha: 0.12),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                      onTap: () {
                        navigateToModule(module.id);
                        Navigator.of(context).pop();
                      },
                    );
                  }).toList(),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(12),
                child: OutlinedButton.icon(
                  key: const ValueKey('logout-button'),
                  onPressed: () {
                    ref.read(authSessionProvider.notifier).signOut();
                    Navigator.of(
                      context,
                    ).pushNamedAndRemoveUntil('/login', (_) => false);
                  },
                  icon: const Icon(Icons.logout),
                  label: const Text('Sign out'),
                ),
              ),
            ],
          ),
        ),
      ),
      body: RefreshIndicator(
        key: const ValueKey('portal-pull-to-refresh'),
        onRefresh: _refreshLocalRecords,
        child: Theme(
          data: isStudent
              ? _studentTheme(Theme.of(context))
              : _teacherTheme(Theme.of(context)),
          child: selected.id == 'dashboard'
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
                    const {'notifications', 'my-profile'}.contains(selected.id)
              ? RoleAccountScreen(
                  role: widget.role,
                  email: widget.email,
                  moduleId: selected.id,
                )
              : !isStudent && selected.id == 'my-students'
              ? TeacherStudentManagementScreen(onNavigate: navigateToModule)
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
                    const {'notifications', 'my-profile'}.contains(selected.id)
              ? RoleAccountScreen(
                  role: widget.role,
                  email: widget.email,
                  moduleId: selected.id,
                )
              : Center(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 620),
                    child: SingleChildScrollView(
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
                                color: Theme.of(context).colorScheme.primary,
                              ),
                              const SizedBox(height: 12),
                              Text(
                                selected.label,
                                key: const ValueKey('module-title'),
                                style: Theme.of(context).textTheme.titleLarge,
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'Local demo module shell',
                                style: Theme.of(context).textTheme.bodyMedium,
                              ),
                              const SizedBox(height: 12),
                              Text(
                                'This module is not available in this mobile portal.',
                                style: Theme.of(context).textTheme.bodyLarge,
                              ),
                              const SizedBox(height: 12),
                              Text(
                                widget.email,
                                style: Theme.of(context).textTheme.bodySmall,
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
    );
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
      borderRadius: BorderRadius.circular(18),
      side: BorderSide(
        color: base.colorScheme.outlineVariant.withValues(alpha: 0.72),
      ),
    ),
  ),
);

ThemeData _teacherTheme(ThemeData base) => base.copyWith(
  scaffoldBackgroundColor: base.brightness == Brightness.dark
      ? const Color(0xFF101827)
      : const Color(0xFFF4F6FB),
  cardTheme: base.cardTheme.copyWith(
    elevation: 0,
    margin: EdgeInsets.zero,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(18),
      side: BorderSide(
        color: base.colorScheme.outlineVariant.withValues(alpha: 0.72),
      ),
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
