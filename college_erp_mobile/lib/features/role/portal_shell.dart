import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/providers.dart';
import '../auth/local_login_service.dart';
import '../auth/logout_confirmation.dart';
import 'role_dashboard_screen.dart';
import '../student/student_academic_screens.dart';
import '../student/student_attendance_fees_screens.dart';
import '../student/student_live_classes_screen.dart';
import '../student/student_dashboard_screen.dart';
import '../student/student_modules.dart';
import '../student/student_read_only_screens.dart';
import '../../shared/ui/skillora_brand.dart';
import '../teacher/teacher_modules.dart';
import '../teacher/teacher_attendance_live_classes_screens.dart';
import '../teacher/teacher_academic_management_screen.dart';
import '../teacher/teacher_student_management_screen.dart';
import 'role_account_screens.dart';

enum _StudentAccountAction { profile, signOut }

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
    final studentAccount = isStudent
        ? ref.watch(roleAccountProvider('student')).asData?.value
        : null;
    final studentName = studentAccount?.student?.name.trim();
    final studentInitials = studentName == null || studentName.isEmpty
        ? 'ST'
        : studentName
              .split(RegExp(r'\s+'))
              .take(2)
              .map((part) => part.isEmpty ? '' : part[0].toUpperCase())
              .join();
    final teacherAccount = isStudent
        ? null
        : ref.watch(roleAccountProvider('teacher')).asData?.value;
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
          backgroundColor: skilloraNavy,
          foregroundColor: Colors.white,
          leading: isStudent || selected.id == 'dashboard'
              ? null
              : IconButton(
                  tooltip: 'Back',
                  onPressed: _handleSystemBack,
                  icon: const Icon(Icons.arrow_back_rounded),
                ),
          title: isStudent
              ? const SkilloraBrandLockup(
                  light: true,
                  markSize: 34,
                  wordmarkSize: 19,
                  subtitle: 'DEMO STUDENT DATA',
                  showDivider: true,
                )
              : selected.id == 'dashboard'
              ? const SkilloraBrandLockup(
                  light: true,
                  markSize: 28,
                  wordmarkSize: 16,
                  subtitle: 'Academic ERP',
                  showDivider: false,
                )
              : Text(
                  selected.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
          centerTitle: false,
          surfaceTintColor: Colors.transparent,
          actions: [
            if (isStudent) ...[
              IconButton(
                tooltip: 'Notifications',
                onPressed: () => navigateToModule('notifications'),
                icon: Badge(
                  isLabelVisible:
                      (studentAccount?.notifications.isNotEmpty ?? false),
                  smallSize: 8,
                  backgroundColor: const Color(0xFFEF4444),
                  child: const Icon(Icons.notifications_none_rounded),
                ),
              ),
              PopupMenuButton<_StudentAccountAction>(
                key: const ValueKey('student-profile-avatar'),
                tooltip: 'Account options',
                onSelected: (action) {
                  switch (action) {
                    case _StudentAccountAction.profile:
                      navigateToModule('my-profile');
                    case _StudentAccountAction.signOut:
                      confirmAndSignOut(context, ref);
                  }
                },
                itemBuilder: (context) => const [
                  PopupMenuItem(
                    value: _StudentAccountAction.profile,
                    child: ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(Icons.person_outline_rounded),
                      title: Text('My profile'),
                    ),
                  ),
                  PopupMenuItem(
                    value: _StudentAccountAction.signOut,
                    child: ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(Icons.logout_rounded),
                      title: Text('Log out'),
                    ),
                  ),
                ],
                child: Padding(
                  padding: const EdgeInsets.only(right: 12, left: 1),
                  child: CircleAvatar(
                    radius: 17,
                    backgroundColor: Colors.white,
                    foregroundColor: skilloraNavy,
                    child: Text(
                      studentInitials,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
              ),
            ] else ...[
              IconButton(
                key: const ValueKey('teacher-notifications-bell'),
                tooltip: 'Notifications',
                onPressed: () => navigateToModule('notifications'),
                icon: Badge(
                  isLabelVisible:
                      (teacherAccount?.notifications.isNotEmpty ?? false),
                  smallSize: 8,
                  backgroundColor: const Color(0xFFEF4444),
                  child: const Icon(Icons.notifications_none_rounded),
                ),
              ),
              IconButton(
                key: const ValueKey('teacher-profile-shortcut'),
                tooltip: 'My profile',
                onPressed: () => navigateToModule('my-profile'),
                icon: const CircleAvatar(
                  radius: 14,
                  backgroundColor: Colors.white,
                  foregroundColor: skilloraNavy,
                  child: Icon(Icons.person_outline_rounded, size: 18),
                ),
              ),
            ],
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
                child: _TeacherReferencePage(
                  role: widget.role,
                  moduleId: selected.id,
                  child: selected.id == 'more'
                      ? _MorePage(
                          role: widget.role,
                          onNavigate: navigateToModule,
                        )
                      : selected.id == 'dashboard' && isStudent
                      ? StudentDashboardScreen(onNavigate: navigateToModule)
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
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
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
            child: NavigationBarTheme(
              data: isStudent
                  ? const NavigationBarThemeData()
                  : NavigationBarThemeData(
                      height: 68,
                      labelTextStyle: WidgetStateProperty.resolveWith(
                        (states) => const TextStyle(
                          fontSize: 11,
                          height: 1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
              child: NavigationBar(
                height: isStudent ? 64 : 68,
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
                        'notifications' => 3,
                        'my-profile' => 4,
                        _ => 0,
                      }
                    : switch (selected.id) {
                        'dashboard' => 0,
                        'my-timetable' => 1,
                        'attendance' => 2,
                        'assignments' => 3,
                        _ => 4,
                      },
                onDestinationSelected: (index) {
                  if (isStudent) {
                    const ids = [
                      'dashboard',
                      'my-courses',
                      'my-timetable',
                      'notifications',
                      'my-profile',
                    ];
                    navigateToModule(ids[index]);
                  } else {
                    const ids = [
                      'dashboard',
                      'my-timetable',
                      'attendance',
                      'assignments',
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
                          icon: Icon(Icons.notifications_none_outlined),
                          selectedIcon: Icon(Icons.notifications),
                          label: 'Updates',
                        ),
                        NavigationDestination(
                          icon: Icon(Icons.person_outline),
                          selectedIcon: Icon(Icons.person),
                          label: 'Profile',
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
                          icon: Icon(Icons.assignment_outlined),
                          selectedIcon: Icon(Icons.assignment),
                          label: 'Assignments',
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
  colorScheme: base.colorScheme.copyWith(
    primary: const Color(0xFF0A4DA6),
    primaryContainer: const Color(0xFFEAF1FF),
    onPrimaryContainer: skilloraNavy,
    secondary: skilloraGold,
    tertiary: const Color(0xFF15803D),
  ),
  scaffoldBackgroundColor: const Color(0xFFF4F7FD),
  cardTheme: base.cardTheme.copyWith(
    color: Colors.white,
    elevation: 0,
    margin: EdgeInsets.zero,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(18),
      side: const BorderSide(color: Color(0xFFE1E9F7)),
    ),
  ),
  inputDecorationTheme: base.inputDecorationTheme.copyWith(
    filled: true,
    fillColor: Colors.white,
    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Color(0xFFD6E2F5)),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Color(0xFFD6E2F5)),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Color(0xFF0A4DA6), width: 1.5),
    ),
  ),
  chipTheme: base.chipTheme.copyWith(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    shape: const StadiumBorder(side: BorderSide(color: Color(0xFFD6E2F5))),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: base.filledButtonTheme.style?.copyWith(
      backgroundColor: const WidgetStatePropertyAll(Color(0xFF0A4DA6)),
      foregroundColor: const WidgetStatePropertyAll(Colors.white),
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 16),
      ),
      shape: const WidgetStatePropertyAll(StadiumBorder()),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: base.outlinedButtonTheme.style?.copyWith(
      foregroundColor: const WidgetStatePropertyAll(skilloraNavy),
      side: const WidgetStatePropertyAll(BorderSide(color: Color(0xFFD6E2F5))),
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 16),
      ),
      shape: const WidgetStatePropertyAll(StadiumBorder()),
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
    primary: const Color(0xFF0A4DA6),
    onPrimary: Colors.white,
    primaryContainer: const Color(0xFFEAF1FF),
    onPrimaryContainer: skilloraNavy,
    secondary: skilloraGold,
    tertiary: const Color(0xFF15803D),
    surface: Colors.white,
  ),
  scaffoldBackgroundColor: const Color(0xFFF4F7FD),
  cardTheme: base.cardTheme.copyWith(
    color: Colors.white,
    elevation: 0,
    margin: EdgeInsets.zero,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(18),
      side: const BorderSide(color: Color(0xFFE1E9F7)),
    ),
  ),
  inputDecorationTheme: base.inputDecorationTheme.copyWith(
    filled: true,
    fillColor: Colors.white,
    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Color(0xFFD6E2F5)),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Color(0xFFD6E2F5)),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Color(0xFF0A4DA6), width: 1.5),
    ),
  ),
  chipTheme: base.chipTheme.copyWith(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    shape: const StadiumBorder(side: BorderSide(color: Color(0xFFD6E2F5))),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: base.filledButtonTheme.style?.copyWith(
      backgroundColor: const WidgetStatePropertyAll(Color(0xFF0A4DA6)),
      foregroundColor: const WidgetStatePropertyAll(Colors.white),
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 16),
      ),
      shape: const WidgetStatePropertyAll(StadiumBorder()),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: base.outlinedButtonTheme.style?.copyWith(
      foregroundColor: const WidgetStatePropertyAll(skilloraNavy),
      side: const WidgetStatePropertyAll(BorderSide(color: Color(0xFFD6E2F5))),
      minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(horizontal: 16),
      ),
      shape: const WidgetStatePropertyAll(StadiumBorder()),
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

class _TeacherReferencePage extends StatelessWidget {
  const _TeacherReferencePage({
    required this.role,
    required this.moduleId,
    required this.child,
  });

  final LocalUserRole role;
  final String moduleId;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (role != LocalUserRole.teacher || moduleId == 'dashboard') return child;

    return ColoredBox(
      color: const Color(0xFFF4F7FD),
      child: Column(
        children: [
          Container(
            height: 8,
            width: double.infinity,
            color: const Color(0xFFF4F7FD),
            child: const DecoratedBox(
              decoration: BoxDecoration(
                color: skilloraNavy,
                borderRadius: BorderRadius.vertical(
                  bottom: Radius.circular(18),
                ),
              ),
            ),
          ),
          Expanded(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 780),
                child: DecoratedBox(
                  decoration: const BoxDecoration(
                    color: Color(0xFFF4F7FD),
                    border: Border(
                      left: BorderSide(color: Color(0xFFE1E9F7)),
                      right: BorderSide(color: Color(0xFFE1E9F7)),
                    ),
                  ),
                  child: child,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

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
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xFF0A2E72), skilloraNavy],
                ),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: skilloraGold.withValues(alpha: 0.4)),
              ),
              child: Row(
                children: [
                  CircleAvatar(
                    backgroundColor: Colors.white.withValues(alpha: 0.14),
                    foregroundColor: skilloraGold,
                    child: const Icon(Icons.grid_view_rounded),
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
              onPressed: () => confirmAndSignOut(context, ref),
              icon: const Icon(Icons.logout_rounded),
              label: const Text('Log out'),
            ),
          ],
        ),
      ),
    );
  }
}
