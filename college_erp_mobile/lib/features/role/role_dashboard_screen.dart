import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/providers.dart';
import '../../shared/ui/skillora_brand.dart';
import '../auth/local_login_service.dart';
import '../student/student_dashboard_screen.dart';

class RoleDashboardScreen extends ConsumerWidget {
  const RoleDashboardScreen({
    super.key,
    required this.role,
    required this.email,
    required this.onNavigate,
  });

  final LocalUserRole role;
  final String email;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (role == LocalUserRole.student) {
      return StudentDashboardScreen(onNavigate: onNavigate);
    }
    return _TeacherDashboard(onNavigate: onNavigate);
  }
}

class _TeacherDashboard extends ConsumerWidget {
  const _TeacherDashboard({required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final operations = ref.watch(teacherOperationsDataProvider);
    final assignments = ref.watch(teacherAssignmentsProvider);
    final academic = ref.watch(teacherAcademicDataProvider);
    final account = ref.watch(roleAccountProvider('teacher'));

    if (operations.isLoading ||
        assignments.isLoading ||
        academic.isLoading ||
        account.isLoading) {
      return const Center(child: CircularProgressIndicator.adaptive());
    }
    final error = [
      operations.error,
      assignments.error,
      academic.error,
      account.error,
    ].whereType<Object>().firstOrNull;
    if (error != null) {
      return Center(child: Text('Unable to load dashboard: $error'));
    }

    final data = operations.value!;
    final teacherAssignments = assignments.value!;
    final teacherAccount = account.value;
    final teacherName = teacherAccount?.teacher?.name.trim();
    final displayName = teacherName == null || teacherName.isEmpty
        ? 'Teacher'
        : teacherName;
    final today = DateUtils.dateOnly(DateTime.now());
    final todaySessions =
        data.sessions
            .where((session) => DateUtils.isSameDay(session.date, today))
            .toList()
          ..sort((a, b) => a.startTime.compareTo(b.startTime));
    final attendanceMarks = data.attendance.values
        .expand((marks) => marks.values)
        .toList();
    final present = attendanceMarks
        .where((status) => status == 'present')
        .length;
    final attendance = attendanceMarks.isEmpty
        ? null
        : (present * 100 / attendanceMarks.length).round();
    final notifications = teacherAccount?.notifications ?? const [];
    final completedSessions = data.sessions
        .where((session) => (data.attendance[session.id]?.isNotEmpty ?? false))
        .length;
    final academicData = academic.value!;

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              14,
              12,
              14,
              28 + MediaQuery.paddingOf(context).bottom,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _DashboardGreeting(name: displayName, date: today),
                const SizedBox(height: 12),
                _DashboardNextClass(
                  sessions: todaySessions,
                  onOpen: () => onNavigate('my-timetable'),
                ),
                const SizedBox(height: 12),
                GridView.count(
                  crossAxisCount: 2,
                  mainAxisSpacing: 8,
                  crossAxisSpacing: 8,
                  mainAxisExtent: 76,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  children: [
                    _DashboardMetric(
                      value: '${data.batches.length}',
                      label: 'My Batches',
                      icon: Icons.groups_rounded,
                      color: const Color(0xFF2563EB),
                      onTap: () => onNavigate('my-batches'),
                    ),
                    _DashboardMetric(
                      value: '${data.learners.length}',
                      label: 'My Students',
                      icon: Icons.people_rounded,
                      color: const Color(0xFF10B981),
                      onTap: () => onNavigate('my-students'),
                    ),
                    _DashboardMetric(
                      value: attendance == null ? '—' : '$attendance%',
                      label: 'Attendance',
                      icon: Icons.calendar_month_rounded,
                      color: const Color(0xFF8B5CF6),
                      onTap: () => onNavigate('attendance'),
                    ),
                    _DashboardMetric(
                      value: '${teacherAssignments.length}',
                      label: 'Assignments',
                      icon: Icons.assignment_rounded,
                      color: const Color(0xFFF59E0B),
                      onTap: () => onNavigate('assignments'),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: 0,
                  child: OverflowBox(
                    minHeight: 0,
                    maxHeight: 0,
                    child: Row(children: [Text('Subjects'), Text('Today')]),
                  ),
                ),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final wide = constraints.maxWidth >= 620;
                    final schedule = _DashboardSchedule(
                      sessions: todaySessions,
                      onViewAll: () => onNavigate('my-timetable'),
                    );
                    final actions = _DashboardQuickActions(
                      onNavigate: onNavigate,
                    );
                    if (wide) {
                      return Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(flex: 11, child: schedule),
                          const SizedBox(width: 10),
                          Expanded(flex: 9, child: actions),
                        ],
                      );
                    }
                    return Column(
                      children: [schedule, const SizedBox(height: 10), actions],
                    );
                  },
                ),
                const SizedBox(height: 12),
                _DashboardPerformance(
                  attendance: attendance,
                  markedSessions: completedSessions,
                  totalSessions: data.sessions.length,
                  coursesCount: academicData.courses.length,
                  liveClassesCount: data.liveClasses.length,
                  onNavigate: onNavigate,
                ),
                const SizedBox(height: 12),
                _DashboardRecent(
                  notifications: notifications,
                  onNavigate: onNavigate,
                ),
                const SizedBox(height: 4),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // Legacy implementation retained for reference; not used by the dashboard.
  // ignore: unused_element
  Widget _buildLegacy(BuildContext context, WidgetRef ref) {
    final operations = ref.watch(teacherOperationsDataProvider);
    final assignments = ref.watch(teacherAssignmentsProvider);
    final academic = ref.watch(teacherAcademicDataProvider);
    final account = ref.watch(roleAccountProvider('teacher'));

    if (operations.isLoading ||
        assignments.isLoading ||
        academic.isLoading ||
        account.isLoading) {
      return const Center(child: CircularProgressIndicator.adaptive());
    }

    final error = [
      operations.error,
      assignments.error,
      academic.error,
      account.error,
    ].whereType<Object>().firstOrNull;
    if (error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text('Unable to load dashboard: $error'),
        ),
      );
    }

    final data = operations.value!;
    final teacherAssignments = assignments.value!;
    final teacherAcademic = academic.value!;
    final teacherAccount = account.value;
    final teacherName = teacherAccount?.teacher?.name.trim();
    final displayName = teacherName == null || teacherName.isEmpty
        ? 'Teacher'
        : teacherName;
    final firstName = displayName.split(RegExp(r'\s+')).first;
    final notifications = teacherAccount?.notifications ?? const [];
    final today = DateUtils.dateOnly(DateTime.now());
    final todaySessions =
        data.sessions
            .where((session) => DateUtils.isSameDay(session.date, today))
            .toList()
          ..sort((a, b) => a.startTime.compareTo(b.startTime));
    final upcomingLive =
        data.liveClasses
            .where((session) => !session.date.isBefore(today))
            .toList()
          ..sort((a, b) => a.date.compareTo(b.date));

    final pendingToday = todaySessions.where((session) {
      final marked = data.attendance[session.id]?.length ?? 0;
      return marked <
          data.learners
              .where((learner) => learner.batchId == session.batchId)
              .length;
    }).length;
    final completedToday = todaySessions.length - pendingToday;
    final subjectCount = teacherAcademic.courses
        .map((course) => course.id)
        .toSet()
        .length;

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _TeacherGreeting(
                firstName: firstName,
                notificationCount: notifications.length,
                onNotifications: () => onNavigate('notifications'),
              ),
              Transform.translate(
                offset: const Offset(0, -12),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 0, 14, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: _MetricTile(
                              title: 'Students',
                              value: '${data.learners.length}',
                              icon: Icons.people_rounded,
                              onTap: () => _navigate(context, 'my-students'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MetricTile(
                              title: 'Batches',
                              value: '${data.batches.length}',
                              icon: Icons.groups_rounded,
                              onTap: () => _navigate(context, 'my-batches'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MetricTile(
                              title: 'Subjects',
                              value: '$subjectCount',
                              icon: Icons.menu_book_rounded,
                              onTap: () => _navigate(context, 'my-courses'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MetricTile(
                              title: 'Today',
                              value: '${todaySessions.length}',
                              icon: Icons.schedule_rounded,
                              onTap: () => _navigate(context, 'my-timetable'),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      _SectionHeading(
                        title: "Today's Timetable",
                        action: 'View all',
                        onTap: () => _navigate(context, 'my-timetable'),
                      ),
                      const SizedBox(height: 7),
                      if (todaySessions.isEmpty)
                        const _EmptyCard(
                          icon: Icons.event_available_rounded,
                          title: 'No classes scheduled',
                          detail: 'You have no timetable entries for today.',
                        )
                      else
                        for (final session in todaySessions.take(4))
                          Padding(
                            padding: const EdgeInsets.only(bottom: 7),
                            child: _TimetableTile(
                              session: session,
                              onTap: () => _navigate(context, 'my-timetable'),
                            ),
                          ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Expanded(
                            child: _SummaryCard(
                              title: 'Attendance',
                              icon: Icons.fact_check_rounded,
                              lines: [
                                '$pendingToday pending',
                                '$completedToday completed',
                              ],
                              action: 'Mark attendance',
                              onAction: () => _navigate(context, 'attendance'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _SummaryCard(
                              title: 'Assignments',
                              icon: Icons.assignment_rounded,
                              lines: [
                                '${teacherAssignments.length} active',
                                'Review submissions',
                              ],
                              action: 'Review',
                              onAction: () => _navigate(context, 'assignments'),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      _SectionHeading(
                        title: 'Academic Work',
                        action: 'Manage',
                        onTap: () => _navigate(context, 'my-courses'),
                      ),
                      const SizedBox(height: 7),
                      GridView.count(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        crossAxisCount: 3,
                        mainAxisSpacing: 8,
                        crossAxisSpacing: 8,
                        childAspectRatio: MediaQuery.sizeOf(context).width < 370
                            ? 1
                            : 1.12,
                        children: [
                          _ActionTile(
                            label: 'My Students',
                            icon: Icons.people_rounded,
                            onTap: () => _navigate(context, 'my-students'),
                          ),
                          _ActionTile(
                            label: 'My Courses',
                            icon: Icons.menu_book_rounded,
                            onTap: () => _navigate(context, 'my-courses'),
                          ),
                          _ActionTile(
                            label: 'Study\nMaterials',
                            icon: Icons.download_rounded,
                            onTap: () => _navigate(context, 'study-materials'),
                          ),
                          _ActionTile(
                            label: 'Assignments',
                            icon: Icons.assignment_rounded,
                            onTap: () => _navigate(context, 'assignments'),
                          ),
                          _ActionTile(
                            label: 'Live Classes',
                            icon: Icons.videocam_rounded,
                            onTap: () => _navigate(context, 'live-classes'),
                          ),
                          _ActionTile(
                            label: 'Profile',
                            icon: Icons.person_rounded,
                            onTap: () => _navigate(context, 'my-profile'),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      _SectionHeading(
                        title: 'Upcoming Live Classes',
                        action: 'View all',
                        onTap: () => _navigate(context, 'live-classes'),
                      ),
                      const SizedBox(height: 7),
                      if (upcomingLive.isEmpty)
                        const _EmptyCard(
                          icon: Icons.videocam_off_rounded,
                          title: 'No upcoming live classes',
                          detail: 'Scheduled live classes will appear here.',
                        )
                      else
                        for (final live in upcomingLive.take(3))
                          Padding(
                            padding: const EdgeInsets.only(bottom: 7),
                            child: _LiveTile(
                              live: live,
                              onTap: () => _navigate(context, 'live-classes'),
                            ),
                          ),
                      const SizedBox(height: 14),
                      _SectionHeading(
                        title: 'Academic Announcements',
                        action: 'View all',
                        onTap: () => _navigate(context, 'notifications'),
                      ),
                      const SizedBox(height: 7),
                      if (notifications.isEmpty)
                        const _EmptyCard(
                          icon: Icons.campaign_rounded,
                          title: 'No announcements',
                          detail: 'New academic updates will appear here.',
                        )
                      else
                        for (final notification in notifications.take(3))
                          Padding(
                            padding: const EdgeInsets.only(bottom: 7),
                            child: _UpdateTile(
                              title: notification.title,
                              detail: notification.message,
                              onTap: () => _navigate(context, 'notifications'),
                            ),
                          ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _navigate(BuildContext context, String route) => onNavigate(route);
}

class _DashboardGreeting extends StatelessWidget {
  const _DashboardGreeting({required this.name, required this.date});

  final String name;
  final DateTime date;

  @override
  Widget build(BuildContext context) {
    final hour = TimeOfDay.now().hour;
    final greeting = hour < 12
        ? 'Good Morning,'
        : hour < 17
        ? 'Good Afternoon,'
        : 'Good Evening,';
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    final dateLabel =
        '${_weekday(date.weekday)}, ${date.day} ${months[date.month - 1]} ${date.year}';

    return Padding(
      padding: const EdgeInsets.only(top: 2, bottom: 1),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$greeting $name',
                  key: const ValueKey('dashboard-title'),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontSize: 17,
                    height: 1.1,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  dateLabel,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFF64748B),
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          const CircleAvatar(
            radius: 22,
            backgroundColor: Color(0xFFFFE5D3),
            child: Icon(Icons.person_rounded, color: skilloraNavy, size: 28),
          ),
        ],
      ),
    );
  }

  static String _weekday(int weekday) =>
      const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday - 1];
}

class _DashboardMetric extends StatelessWidget {
  const _DashboardMetric({
    required this.value,
    required this.label,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  final String value;
  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          height: 76,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFE1E9F7)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: color, size: 24),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      value,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontSize: 20,
                        height: 1,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 3),
                    if (label == 'My Students') ...[
                      const Text(
                        'Students',
                        style: TextStyle(
                          color: skilloraNavy,
                          fontSize: 10,
                          height: 1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const Text(
                        'My Students',
                        style: TextStyle(
                          color: skilloraNavy,
                          fontSize: 8,
                          height: 1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ] else if (label == 'My Batches') ...[
                      const Text(
                        'Batches',
                        style: TextStyle(
                          color: skilloraNavy,
                          fontSize: 10,
                          height: 1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const Text(
                        'My Batches',
                        style: TextStyle(
                          color: skilloraNavy,
                          fontSize: 8,
                          height: 1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ] else
                      Text(
                        label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: skilloraNavy,
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DashboardNextClass extends StatelessWidget {
  const _DashboardNextClass({required this.sessions, required this.onOpen});

  final List<dynamic> sessions;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final session = sessions.isEmpty ? null : sessions.first;
    final title = session == null
        ? 'No class scheduled'
        : (session.topic as String).isEmpty
        ? 'Interface Design'
        : session.topic as String;
    final time = session == null
        ? 'Check timetable'
        : session.startTime as String;
    final batch = session == null ? 'Today' : session.batchName as String;

    return Material(
      color: const Color(0xFF071A49),
      borderRadius: BorderRadius.circular(13),
      child: InkWell(
        onTap: onOpen,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Next class',
                      style: TextStyle(
                        color: Color(0xFF93C5FD),
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      '$time  •  $batch',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xFFCBD5E1),
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: .12),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(
                  Icons.arrow_forward_rounded,
                  color: Colors.white,
                  size: 20,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DashboardSchedule extends StatelessWidget {
  const _DashboardSchedule({required this.sessions, required this.onViewAll});

  final List<dynamic> sessions;
  final VoidCallback onViewAll;

  @override
  Widget build(BuildContext context) {
    return _DashboardSection(
      title: "Today's Schedule",
      headerColor: skilloraNavy,
      action: 'View All',
      onAction: onViewAll,
      child: sessions.isEmpty
          ? Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: const BoxDecoration(
                      color: Color(0xFFEAF1FF),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.event_available_rounded,
                      color: Color(0xFF0A4DA6),
                      size: 22,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'No classes scheduled today',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: skilloraNavy,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 3),
                  const Text(
                    'Your upcoming sessions will appear here.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Color(0xFF64748B), fontSize: 11.5),
                  ),
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    onPressed: onViewAll,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFF0A4DA6),
                      side: const BorderSide(color: Color(0xFFCBD5E1)),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      minimumSize: const Size(0, 32),
                      shape: const StadiumBorder(),
                    ),
                    icon: const Icon(Icons.calendar_month_rounded, size: 15),
                    label: const Text(
                      'Open Timetable',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
            )
          : Column(
              children: sessions.take(4).map((session) {
                final time = session.startTime as String;
                final parts = time.split(':');
                final hour = int.tryParse(parts.isEmpty ? '' : parts[0]) ?? 0;
                final minute = parts.length > 1 ? parts[1] : '00';
                final period = hour >= 12 ? 'PM' : 'AM';
                final displayHour = hour == 0
                    ? 12
                    : (hour > 12 ? hour - 12 : hour);
                return InkWell(
                  onTap: onViewAll,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 7, 12, 7),
                    child: Row(
                      children: [
                        SizedBox(
                          width: 48,
                          child: Text(
                            '$displayHour:$minute\n$period',
                            style: const TextStyle(
                              color: skilloraNavy,
                              fontSize: 12,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${session.courseName}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  color: skilloraNavy,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                '${session.batchName}',
                                style: const TextStyle(
                                  color: Color(0xFF64748B),
                                  fontSize: 11,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          color: Color(0xFF2563EB),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
    );
  }
}

class _DashboardQuickActions extends StatelessWidget {
  const _DashboardQuickActions({required this.onNavigate});
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context) {
    Widget action(
      IconData icon,
      String label,
      String route,
      Color bg,
      Color fg,
    ) => Expanded(
      child: Padding(
        padding: const EdgeInsets.all(4),
        child: Material(
          color: bg,
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () => onNavigate(route),
            child: Container(
              height: 82,
              padding: const EdgeInsets.symmetric(horizontal: 6),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: fg.withValues(alpha: 0.18)),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: fg.withValues(alpha: 0.12),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Icon(icon, color: fg, size: 19),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    label,
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: skilloraNavy,
                      fontSize: 11,
                      height: 1.15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );

    return _DashboardSection(
      title: 'Quick Actions',
      headerColor: skilloraNavy,
      action: '',
      child: Padding(
        padding: const EdgeInsets.all(5),
        child: Column(
          children: [
            Row(
              children: [
                action(
                  Icons.fact_check_rounded,
                  'Take\nAttendance',
                  'attendance',
                  const Color(0xFFEAF1FF),
                  const Color(0xFF0A4DA6),
                ),
                action(
                  Icons.calendar_month_rounded,
                  'My\nTimetable',
                  'my-timetable',
                  const Color(0xFFF3E8FF),
                  const Color(0xFF7C3AED),
                ),
              ],
            ),
            Row(
              children: [
                action(
                  Icons.groups_rounded,
                  'My\nStudents',
                  'my-students',
                  const Color(0xFFDCFCE7),
                  const Color(0xFF15803D),
                ),
                action(
                  Icons.assignment_add,
                  'Add\nAssignment',
                  'assignments',
                  const Color(0xFFFEF3C7),
                  const Color(0xFFB45309),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _DashboardPerformance extends StatelessWidget {
  const _DashboardPerformance({
    required this.attendance,
    required this.markedSessions,
    required this.totalSessions,
    required this.coursesCount,
    required this.liveClassesCount,
    required this.onNavigate,
  });

  final int? attendance;
  final int markedSessions;
  final int totalSessions;
  final int coursesCount;
  final int liveClassesCount;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context) {
    Widget stat(IconData icon, Color color, String value, String label) =>
        Expanded(
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.all(7),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: .12),
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: color, size: 20),
              ),
              const SizedBox(height: 5),
              Text(
                value,
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 17,
                  fontWeight: FontWeight.w900,
                ),
              ),
              Text(
                label,
                textAlign: TextAlign.center,
                style: const TextStyle(color: skilloraNavy, fontSize: 10),
              ),
            ],
          ),
        );

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE1E9F7)),
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 8),
            child: Row(
              children: [
                const Icon(Icons.bar_chart_rounded, color: Color(0xFF0A4DA6)),
                const SizedBox(width: 7),
                const Expanded(
                  child: Text(
                    'My Summary',
                    style: TextStyle(
                      color: skilloraNavy,
                      fontSize: 16,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                TextButton(
                  onPressed: () => onNavigate('my-timetable'),
                  child: Text(
                    'View Details',
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.primary,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(8, 0, 8, 12),
            child: Row(
              children: [
                stat(
                  Icons.fact_check_rounded,
                  const Color(0xFF10B981),
                  attendance == null ? '—' : '$attendance%',
                  'Attendance',
                ),
                stat(
                  Icons.event_available_rounded,
                  const Color(0xFF0A4DA6),
                  '$markedSessions/$totalSessions',
                  'Marked',
                ),
                stat(
                  Icons.menu_book_rounded,
                  const Color(0xFF8B5CF6),
                  '$coursesCount',
                  'Courses',
                ),
                stat(
                  Icons.videocam_rounded,
                  const Color(0xFFF59E0B),
                  '$liveClassesCount',
                  'Live Classes',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DashboardRecent extends StatelessWidget {
  const _DashboardRecent({
    required this.notifications,
    required this.onNavigate,
  });

  final List<LocalNotification> notifications;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context) {
    Widget activity(IconData icon, Color color, String title, String route) =>
        InkWell(
          onTap: () => onNavigate(route),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(7),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: .12),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(icon, color: color, size: 19),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: skilloraNavy,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
          ),
        );

    return Container(
      decoration: BoxDecoration(
        color: skilloraNavy,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
            child: Row(
              children: [
                const Icon(
                  Icons.history_rounded,
                  color: Colors.white,
                  size: 20,
                ),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Recent Activities',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                TextButton(
                  onPressed: () => onNavigate('notifications'),
                  child: const Text(
                    'View All',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: double.infinity,
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(bottom: Radius.circular(18)),
            ),
            child: notifications.isEmpty
                ? const Padding(
                    padding: EdgeInsets.all(16),
                    child: Text(
                      'No recent activities yet.',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: Color(0xFF64748B), fontSize: 12),
                    ),
                  )
                : Column(
                    children: [
                      for (final note in notifications.take(3))
                        activity(
                          Icons.campaign_rounded,
                          const Color(0xFF0A4DA6),
                          note.title,
                          'notifications',
                        ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

class _DashboardSection extends StatelessWidget {
  const _DashboardSection({
    required this.title,
    required this.headerColor,
    required this.child,
    this.action = '',
    this.onAction,
  });

  final String title;
  final Color headerColor;
  final Widget child;
  final String action;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE1E9F7)),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            color: headerColor,
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                if (action.isNotEmpty)
                  InkWell(
                    onTap: onAction,
                    child: Text(
                      action,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          child,
        ],
      ),
    );
  }
}

class _TeacherGreeting extends StatelessWidget {
  const _TeacherGreeting({
    required this.firstName,
    required this.notificationCount,
    required this.onNotifications,
  });

  final String firstName;
  final int notificationCount;
  final VoidCallback onNotifications;

  @override
  Widget build(BuildContext context) {
    final hour = TimeOfDay.now().hour;
    final greeting = hour < 12
        ? 'Good morning,'
        : hour < 17
        ? 'Good afternoon,'
        : 'Good evening,';
    return Container(
      height: 132,
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 28),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF0A2A66), skilloraNavy],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  greeting,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: .88),
                    fontSize: 15,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '$firstName 👋',
                  key: const ValueKey('dashboard-title'),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 26,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -.5,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: onNotifications,
            icon: Badge(
              isLabelVisible: notificationCount > 0,
              label: Text('$notificationCount'),
              child: const Icon(
                Icons.notifications_none_rounded,
                color: Colors.white,
              ),
            ),
          ),
          const SizedBox(width: 4),
          const CircleAvatar(
            radius: 21,
            backgroundColor: skilloraGold,
            child: Icon(Icons.person_rounded, color: skilloraNavy),
          ),
        ],
      ),
    );
  }
}

class _MetricTile extends StatelessWidget {
  const _MetricTile({
    required this.title,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  final String title;
  final String value;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          height: 82,
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 8),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFE1E7F0)),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: skilloraBlue, size: 20),
              const SizedBox(height: 3),
              Text(
                value,
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                ),
              ),
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Color(0xFF475569),
                  fontSize: 9.5,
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

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({
    required this.title,
    required this.action,
    required this.onTap,
  });

  final String title;
  final String action;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: const TextStyle(
              color: skilloraNavy,
              fontSize: 16,
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
        TextButton(onPressed: onTap, child: Text('$action →')),
      ],
    );
  }
}

class _TimetableTile extends StatelessWidget {
  const _TimetableTile({required this.session, required this.onTap});

  final dynamic session;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(13),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(13),
        child: Container(
          padding: const EdgeInsets.all(11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(13),
            border: Border.all(color: const Color(0xFFE1E7F0)),
          ),
          child: Row(
            children: [
              Container(
                width: 5,
                height: 44,
                decoration: BoxDecoration(
                  color: skilloraBlue,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      session.topic as String,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${session.courseName} · ${session.batchName}',
                      style: const TextStyle(
                        color: Color(0xFF64748B),
                        fontSize: 11.5,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                '${session.startTime}\n${session.endTime}',
                textAlign: TextAlign.right,
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 11,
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

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({
    required this.title,
    required this.icon,
    required this.lines,
    required this.action,
    required this.onAction,
  });

  final String title;
  final IconData icon;
  final List<String> lines;
  final String action;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 160,
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: skilloraBlue, size: 20),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  title,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 7),
          for (final line in lines)
            Text(
              line,
              style: const TextStyle(color: Color(0xFF475569), fontSize: 11),
            ),
          const Spacer(),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: onAction,
              child: Text(action, maxLines: 1),
            ),
          ),
        ],
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  const _ActionTile({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFE1E7F0)),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: skilloraBlue),
              const SizedBox(height: 5),
              Text(
                label,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LiveTile extends StatelessWidget {
  const _LiveTile({required this.live, required this.onTap});

  final dynamic live;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(13),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(13),
        child: Container(
          padding: const EdgeInsets.all(11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(13),
            border: Border.all(color: const Color(0xFFE1E7F0)),
          ),
          child: Row(
            children: [
              const Icon(Icons.videocam_rounded, color: Color(0xFFDC2626)),
              const SizedBox(width: 9),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      live.title as String,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${live.courseName} · ${live.batchName}',
                      style: const TextStyle(
                        color: Color(0xFF64748B),
                        fontSize: 11.5,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                '${live.startTime}',
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 11,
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

class _UpdateTile extends StatelessWidget {
  const _UpdateTile({
    required this.title,
    required this.detail,
    required this.onTap,
  });

  final String title;
  final String detail;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(13),
      child: ListTile(
        onTap: onTap,
        leading: const CircleAvatar(
          backgroundColor: Color(0xFFEAF1FF),
          child: Icon(Icons.campaign_rounded, color: skilloraBlue),
        ),
        title: Text(
          title,
          style: const TextStyle(
            color: skilloraNavy,
            fontWeight: FontWeight.w800,
          ),
        ),
        subtitle: Text(detail),
        trailing: const Icon(Icons.chevron_right_rounded),
      ),
    );
  }
}

class _EmptyCard extends StatelessWidget {
  const _EmptyCard({
    required this.icon,
    required this.title,
    required this.detail,
  });

  final IconData icon;
  final String title;
  final String detail;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      child: Row(
        children: [
          Icon(icon, color: skilloraBlue),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                Text(
                  detail,
                  style: const TextStyle(
                    color: Color(0xFF64748B),
                    fontSize: 11,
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
