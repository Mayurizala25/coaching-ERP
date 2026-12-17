import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';
import '../auth/local_login_service.dart';

TimeOfDay _dashboardTime(String value) {
  final parts = value.split(':');
  return TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
}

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

  bool get _isStudent => role == LocalUserRole.student;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final title = _isStudent ? 'Student Dashboard' : 'Teacher Dashboard';
    final name = _isStudent ? 'Student Demo' : 'Teacher Demo';
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final localizations = MaterialLocalizations.of(context);
    final today = DateUtils.dateOnly(DateTime.now());
    final studentAttendance = _isStudent
        ? ref.watch(studentAttendanceProvider).asData?.value ??
              const <LocalAttendanceRecord>[]
        : const <LocalAttendanceRecord>[];
    final studentSessions = _isStudent
        ? ref.watch(studentSessionsProvider).asData?.value ??
              const <LocalClassSession>[]
        : const <LocalClassSession>[];
    final teacherData = _isStudent
        ? null
        : ref.watch(teacherOperationsDataProvider).asData?.value;
    final presentMarks = studentAttendance
        .where((record) => record.status == 'present')
        .length;
    final absentMarks = studentAttendance
        .where((record) => record.status == 'absent')
        .length;
    final upcomingStudentSessions =
        studentSessions
            .where((session) => session.endsAt.isAfter(DateTime.now()))
            .toList()
          ..sort((a, b) => a.startsAt.compareTo(b.startsAt));
    final teacherSessions = teacherData?.sessions ?? const [];
    final teacherLearnerCount = teacherData?.learners.length ?? 0;
    final teacherMarks =
        teacherData?.attendance.values
            .expand((session) => session.values)
            .toList() ??
        const <String>[];
    final teacherPresentCount = teacherMarks
        .where((status) => status == 'present')
        .length;
    final teacherAbsentCount = teacherMarks
        .where((status) => status == 'absent')
        .length;
    final teacherMarkedCount = teacherPresentCount + teacherAbsentCount;
    final teacherAttendancePercent = teacherMarkedCount == 0
        ? 0
        : (teacherPresentCount * 100 / teacherMarkedCount).round();
    final todayTeacherSessions = teacherSessions
        .where((session) => DateUtils.isSameDay(session.date, today))
        .toList();
    final pendingTeacherSessions = teacherSessions.where((session) {
      final markedCount = teacherData?.attendance[session.id]?.length ?? 0;
      return !session.date.isAfter(today) && markedCount < teacherLearnerCount;
    }).toList();
    final upcomingTeacherSessions =
        teacherSessions.where((session) => session.date.isAfter(today)).toList()
          ..sort((a, b) => a.date.compareTo(b.date));
    final teacherCourseCount =
        teacherData?.batches.map((batch) => batch.courseId).toSet().length ?? 0;

    return SingleChildScrollView(
      padding: responsivePagePadding(context),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1120),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${_isStudent ? 'Student' : 'Teacher'}  /  Dashboard',
                style: theme.textTheme.bodySmall,
              ),
              const SizedBox(height: 10),
              Text(
                title,
                key: const ValueKey('dashboard-title'),
                style: theme.textTheme.titleLarge?.copyWith(
                  fontSize: 27,
                  letterSpacing: -0.5,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                _isStudent
                    ? 'Your courses, progress, and upcoming learning activity.'
                    : 'Your assigned classes, attendance, and teaching activity.',
                style: theme.textTheme.bodyMedium,
              ),
              const SizedBox(height: 18),
              _DemoNotice(isStudent: _isStudent),
              const SizedBox(height: 16),
              if (_isStudent) ...[
                _StudentProfile(name: name),
                const SizedBox(height: 16),
                _ResponsiveGrid(
                  minItemWidth: 155,
                  children: [
                    _MetricCard(
                      label: 'Attendance marks',
                      value: '${studentAttendance.length}',
                      detail: studentAttendance.isEmpty
                          ? 'No recorded marks'
                          : '$presentMarks present · $absentMarks absent',
                      icon: Icons.fact_check_outlined,
                      tone: _MetricTone.purple,
                    ),
                    const _MetricCard(
                      label: 'Enrolled courses',
                      value: '1',
                      detail: '1 enrolled batch',
                      icon: Icons.menu_book_outlined,
                      tone: _MetricTone.blue,
                    ),
                    _MetricCard(
                      label: 'Upcoming classes',
                      value: '${upcomingStudentSessions.length}',
                      detail: 'Scheduled sessions',
                      icon: Icons.calendar_month_outlined,
                      tone: _MetricTone.green,
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                _ResponsiveGrid(
                  minItemWidth: 360,
                  children: [
                    _DashboardPanel(
                      title: 'Enrolled courses',
                      subtitle:
                          'Courses and batches linked to your demo account',
                      child: const _CourseRow(
                        title: 'Mathematics',
                        detail: 'MTH-101 · Foundation Batch',
                        icon: Icons.functions,
                      ),
                    ),
                    _DashboardPanel(
                      title: 'Attendance',
                      subtitle: 'Existing Student marks only',
                      child: studentAttendance.isEmpty
                          ? const _ActivityRow(
                              title: 'No recorded attendance',
                              detail:
                                  'Attendance summaries appear when recorded marks are available.',
                              meta: 'No Student marks in this local demo',
                              icon: Icons.fact_check_outlined,
                            )
                          : _AttendanceSummary(
                              percentage:
                                  (presentMarks *
                                          100 /
                                          studentAttendance.length)
                                      .round(),
                              present: presentMarks,
                              absent: absentMarks,
                              note:
                                  'Based on ${studentAttendance.length} recorded session marks.',
                            ),
                    ),
                    _DashboardPanel(
                      title: 'Upcoming classes',
                      subtitle: 'Sample sessions for your demo batch',
                      child: upcomingStudentSessions.isEmpty
                          ? const _ActivityRow(
                              title: 'No upcoming classes',
                              detail:
                                  'Scheduled sessions for your enrolled batch will appear here.',
                              meta: 'No upcoming local sessions',
                              icon: Icons.calendar_today_outlined,
                            )
                          : Column(
                              children: upcomingStudentSessions
                                  .take(3)
                                  .map(
                                    (session) => _ActivityRow(
                                      title: session.subject,
                                      detail:
                                          '${session.courseName} · ${session.batchName}',
                                      meta:
                                          '${localizations.formatMediumDate(session.startsAt)} · ${localizations.formatTimeOfDay(TimeOfDay.fromDateTime(session.startsAt))}',
                                      icon: Icons.functions,
                                    ),
                                  )
                                  .toList(),
                            ),
                    ),
                    _DashboardPanel(
                      title: 'Assignments',
                      subtitle: 'Sample items for your demo account',
                      child: const Column(
                        children: [
                          _ActivityRow(
                            title: 'Linear equations',
                            detail: 'Mathematics · Foundation Batch',
                            meta: 'Due Friday',
                            icon: Icons.assignment_outlined,
                          ),
                        ],
                      ),
                    ),
                    _DashboardPanel(
                      title: 'Announcements',
                      subtitle: 'Local demo updates',
                      child: const _ActivityRow(
                        title: 'Welcome to your learning dashboard',
                        detail:
                            'Your demo courses and schedule are ready to explore.',
                        meta: 'Local demo',
                        icon: Icons.campaign_outlined,
                      ),
                    ),
                    _DashboardPanel(
                      title: 'Notifications',
                      subtitle: 'Updates for your account only',
                      child: const _ActivityRow(
                        title: 'No notifications are available.',
                        detail:
                            'Notifications appear only when an approved event and recipient rule are available.',
                        meta: 'Local demo',
                        icon: Icons.notifications_none_outlined,
                      ),
                    ),
                    _QuickActions(
                      title: 'Quick links',
                      actions: const [
                        _QuickActionData(
                          'My Courses',
                          'my-courses',
                          Icons.menu_book_outlined,
                        ),
                        _QuickActionData(
                          'My Batches',
                          'my-batches',
                          Icons.groups_2_outlined,
                        ),
                        _QuickActionData(
                          'My Timetable',
                          'my-timetable',
                          Icons.calendar_month_outlined,
                        ),
                        _QuickActionData(
                          'Attendance',
                          'my-attendance',
                          Icons.fact_check_outlined,
                        ),
                        _QuickActionData(
                          'Fees & Receipts',
                          'fees',
                          Icons.receipt_long_outlined,
                        ),
                        _QuickActionData(
                          'Assignments',
                          'assignments',
                          Icons.assignment_outlined,
                        ),
                        _QuickActionData(
                          'Notes & Downloads',
                          'study-materials',
                          Icons.download_outlined,
                        ),
                        _QuickActionData(
                          'Live Classes',
                          'live-classes',
                          Icons.videocam_outlined,
                        ),
                        _QuickActionData(
                          'Notifications',
                          'notifications',
                          Icons.notifications_none_outlined,
                        ),
                        _QuickActionData(
                          'My Profile',
                          'my-profile',
                          Icons.person_outline,
                        ),
                      ],
                      onNavigate: onNavigate,
                    ),
                  ],
                ),
              ] else ...[
                _TeacherWelcome(name: name, email: email),
                const SizedBox(height: 16),
                _ResponsiveGrid(
                  minItemWidth: 155,
                  children: [
                    _MetricCard(
                      label: 'Assigned courses',
                      value: '$teacherCourseCount',
                      detail: 'Linked to assigned batches',
                      icon: Icons.menu_book_outlined,
                      tone: _MetricTone.purple,
                    ),
                    _MetricCard(
                      label: 'Assigned learners',
                      value: '$teacherLearnerCount',
                      detail: 'Anonymized roster count',
                      icon: Icons.people_outline,
                      tone: _MetricTone.blue,
                    ),
                    _MetricCard(
                      label: "Today's classes",
                      value: '${todayTeacherSessions.length}',
                      detail: todayTeacherSessions.isEmpty
                          ? 'No sessions today'
                          : 'Scheduled for today',
                      icon: Icons.calendar_month_outlined,
                      tone: _MetricTone.green,
                    ),
                    _MetricCard(
                      label: 'Pending attendance',
                      value: '${pendingTeacherSessions.length}',
                      detail: 'Existing sessions only',
                      icon: Icons.fact_check_outlined,
                      tone: _MetricTone.orange,
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                _ResponsiveGrid(
                  minItemWidth: 360,
                  children: [
                    _DashboardPanel(
                      title: 'Attendance overview',
                      subtitle: 'Assigned-batch marks only',
                      child: _AttendanceSummary(
                        percentage: teacherAttendancePercent,
                        present: teacherPresentCount,
                        absent: teacherAbsentCount,
                        note:
                            'Aggregate local records for your assigned batches.',
                      ),
                    ),
                    _DashboardPanel(
                      title: "Today's schedule",
                      subtitle: localizations.formatFullDate(today),
                      child: todayTeacherSessions.isEmpty
                          ? const _ActivityRow(
                              title: 'No classes scheduled',
                              detail: 'No assigned sessions today.',
                              meta: 'Today',
                              icon: Icons.event_available_outlined,
                            )
                          : Column(
                              children: todayTeacherSessions.map((session) {
                                return _ActivityRow(
                                  title: session.topic,
                                  detail:
                                      '${session.courseName} · ${session.batchName}',
                                  meta:
                                      'Today · ${localizations.formatTimeOfDay(_dashboardTime(session.startTime))} – ${localizations.formatTimeOfDay(_dashboardTime(session.endTime))}',
                                  icon: Icons.functions,
                                );
                              }).toList(),
                            ),
                    ),
                    _DashboardPanel(
                      title: 'Pending tasks',
                      subtitle: 'Attendance for existing sessions',
                      child: pendingTeacherSessions.isEmpty
                          ? const _ActivityRow(
                              title: 'Attendance up to date',
                              detail: 'No past or current sessions need marks.',
                              meta: 'Assigned sessions',
                              icon: Icons.task_alt_outlined,
                            )
                          : _ActivityRow(
                              title: 'Review session attendance',
                              detail:
                                  '${teacherData?.attendance[pendingTeacherSessions.first.id]?.length ?? 0} of $teacherLearnerCount assigned learners marked',
                              meta:
                                  '${pendingTeacherSessions.first.courseName} · ${pendingTeacherSessions.first.batchName}',
                              icon: Icons.pending_actions_outlined,
                            ),
                    ),
                    _DashboardPanel(
                      title: 'Upcoming sessions',
                      subtitle: 'Schedule metadata for assigned batches',
                      child: upcomingTeacherSessions.isEmpty
                          ? const _ActivityRow(
                              title: 'No upcoming sessions',
                              detail:
                                  'No future assigned sessions are recorded.',
                              meta: 'Assigned schedule',
                              icon: Icons.calendar_today_outlined,
                            )
                          : _ActivityRow(
                              title: upcomingTeacherSessions.first.topic,
                              detail:
                                  '${upcomingTeacherSessions.first.courseName} · ${upcomingTeacherSessions.first.batchName}',
                              meta:
                                  '${localizations.formatMediumDate(upcomingTeacherSessions.first.date)} · ${localizations.formatTimeOfDay(_dashboardTime(upcomingTeacherSessions.first.startTime))} – ${localizations.formatTimeOfDay(_dashboardTime(upcomingTeacherSessions.first.endTime))}',
                              icon: Icons.calendar_today_outlined,
                            ),
                    ),
                    _DashboardPanel(
                      title: 'Notifications',
                      subtitle: 'Read-only local demo reminders',
                      child: _ActivityRow(
                        title: pendingTeacherSessions.isEmpty
                            ? 'You are all caught up'
                            : 'Attendance needs review',
                        detail: pendingTeacherSessions.isEmpty
                            ? 'No pending attendance in assigned sessions.'
                            : '${pendingTeacherSessions.length} assigned session${pendingTeacherSessions.length == 1 ? '' : 's'} need attendance marks.',
                        meta: 'Local records',
                        icon: Icons.notifications_none_outlined,
                      ),
                    ),
                    _DashboardPanel(
                      title: 'Teaching insights',
                      subtitle:
                          'Local summaries from demo schedule and attendance',
                      child: _ActivityRow(
                        title: 'Attendance summary',
                        detail:
                            '$teacherPresentCount of $teacherMarkedCount recorded marks are present.',
                        meta: 'Generated from assigned local records',
                        icon: Icons.insights_outlined,
                      ),
                    ),
                    _QuickActions(
                      title: 'Quick actions',
                      actions: const [
                        _QuickActionData(
                          'My Students',
                          'my-students',
                          Icons.people_outline,
                        ),
                        _QuickActionData(
                          'My Batches',
                          'my-batches',
                          Icons.groups_2_outlined,
                        ),
                        _QuickActionData(
                          'Mark attendance',
                          'attendance',
                          Icons.fact_check_outlined,
                        ),
                        _QuickActionData(
                          'My Timetable',
                          'my-timetable',
                          Icons.calendar_month_outlined,
                        ),
                        _QuickActionData(
                          'Live Classes',
                          'live-classes',
                          Icons.videocam_outlined,
                        ),
                        _QuickActionData(
                          'Assignments',
                          'assignments',
                          Icons.assignment_outlined,
                        ),
                        _QuickActionData(
                          'Course Content',
                          'course-content',
                          Icons.library_books_outlined,
                        ),
                        _QuickActionData(
                          'My Courses',
                          'my-courses',
                          Icons.menu_book_outlined,
                        ),
                        _QuickActionData(
                          'Study Materials',
                          'study-materials',
                          Icons.folder_outlined,
                        ),
                        _QuickActionData(
                          'Notifications',
                          'notifications',
                          Icons.notifications_none_outlined,
                        ),
                        _QuickActionData(
                          'My Profile',
                          'my-profile',
                          Icons.person_outline,
                        ),
                      ],
                      onNavigate: onNavigate,
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 20),
              Center(
                child: Text(
                  'Skillora Institute ERP · Local demo data only',
                  textAlign: TextAlign.center,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DemoNotice extends StatelessWidget {
  const _DemoNotice({required this.isStudent});

  final bool isStudent;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      decoration: BoxDecoration(
        color: colors.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: colors.primary.withValues(alpha: 0.18)),
      ),
      child: Row(
        children: [
          Icon(Icons.info_outline, size: 18, color: colors.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Preview dashboard · sample ${isStudent ? 'student' : 'teacher'} data, not live records',
              style: Theme.of(
                context,
              ).textTheme.bodySmall?.copyWith(color: colors.onSurface),
            ),
          ),
        ],
      ),
    );
  }
}

class _StudentProfile extends StatelessWidget {
  const _StudentProfile({required this.name});

  final String name;

  @override
  Widget build(BuildContext context) {
    return _DashboardPanel(
      title: 'Profile summary',
      subtitle: 'Your demo student account',
      child: LayoutBuilder(
        builder: (context, constraints) {
          final identity = Row(
            children: [
              const _ProfileAvatar(initials: 'SD'),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: Theme.of(context).textTheme.titleMedium),
                    const SizedBox(height: 3),
                    Text(
                      'Student · Mathematics',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            ],
          );
          final detail = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Admission number',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 3),
              Text(
                'STU-DEMO-001',
                style: Theme.of(context).textTheme.labelLarge,
              ),
            ],
          );
          return Row(
            children: [
              Expanded(child: identity),
              const SizedBox(width: 12),
              detail,
            ],
          );
        },
      ),
    );
  }
}

class _TeacherWelcome extends StatelessWidget {
  const _TeacherWelcome({required this.name, required this.email});

  final String name;
  final String email;

  @override
  Widget build(BuildContext context) {
    return _DashboardPanel(
      title: 'Teaching overview',
      subtitle: email,
      child: Row(
        children: [
          const _ProfileAvatar(initials: 'TD'),
          const SizedBox(width: 14),
          Expanded(
            child: Text(name, style: Theme.of(context).textTheme.titleMedium),
          ),
          Icon(
            Icons.school_outlined,
            color: Theme.of(context).colorScheme.primary,
          ),
        ],
      ),
    );
  }
}

class _ProfileAvatar extends StatelessWidget {
  const _ProfileAvatar({required this.initials});

  final String initials;

  @override
  Widget build(BuildContext context) {
    final color = Theme.of(context).colorScheme.primary;
    return Container(
      width: 48,
      height: 48,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: [color.withValues(alpha: 0.7), color]),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Text(
        initials,
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

enum _MetricTone { purple, blue, green, orange }

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.label,
    required this.value,
    required this.detail,
    required this.icon,
    required this.tone,
  });

  final String label;
  final String value;
  final String detail;
  final IconData icon;
  final _MetricTone tone;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final accent = switch (tone) {
      _MetricTone.purple => colors.primary,
      _MetricTone.blue => const Color(0xFF3B82F6),
      _MetricTone.green => const Color(0xFF16A36A),
      _MetricTone.orange => const Color(0xFFEA8A20),
    };
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: accent.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(12),
              ),
              alignment: Alignment.center,
              child: Icon(icon, size: 19, color: accent),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    value,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      color: accent,
                      fontSize: 23,
                      height: 1.1,
                    ),
                  ),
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
      ),
    );
  }
}

class _DashboardPanel extends StatelessWidget {
  const _DashboardPanel({
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 2),
            Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 10),
            child,
          ],
        ),
      ),
    );
  }
}

class _ResponsiveGrid extends StatelessWidget {
  const _ResponsiveGrid({required this.children, required this.minItemWidth});

  final List<Widget> children;
  final double minItemWidth;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        const spacing = 12.0;
        final columns = (constraints.maxWidth / minItemWidth).floor().clamp(
          1,
          4,
        );
        final itemWidth =
            (constraints.maxWidth - spacing * (columns - 1)) / columns;
        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          children: children
              .map((child) => SizedBox(width: itemWidth, child: child))
              .toList(),
        );
      },
    );
  }
}

class _CourseRow extends StatelessWidget {
  const _CourseRow({
    required this.title,
    required this.detail,
    required this.icon,
  });

  final String title;
  final String detail;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: colors.primary.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, color: colors.primary, size: 20),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: Theme.of(context).textTheme.labelLarge),
              const SizedBox(height: 2),
              Text(detail, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
      ],
    );
  }
}

class _AttendanceSummary extends StatelessWidget {
  const _AttendanceSummary({
    required this.percentage,
    required this.present,
    required this.absent,
    required this.note,
  });

  final int percentage;
  final int present;
  final int absent;
  final String note;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          crossAxisAlignment: WrapCrossAlignment.end,
          spacing: 10,
          children: [
            Text(
              '$percentage%',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                color: colors.primary,
                fontSize: 28,
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Text(
                '$present present · $absent absent',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        ClipRRect(
          borderRadius: BorderRadius.circular(8),
          child: LinearProgressIndicator(
            value: percentage / 100,
            minHeight: 8,
            backgroundColor: colors.primary.withValues(alpha: 0.12),
          ),
        ),
        const SizedBox(height: 9),
        Text(note, style: Theme.of(context).textTheme.bodySmall),
      ],
    );
  }
}

class _ActivityRow extends StatelessWidget {
  const _ActivityRow({
    required this.title,
    required this.detail,
    required this.meta,
    required this.icon,
  });

  final String title;
  final String detail;
  final String meta;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: BoxDecoration(
        border: Border(
          bottom: BorderSide(
            color: colors.outlineVariant.withValues(alpha: 0.6),
          ),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 19, color: colors.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: Theme.of(context).textTheme.labelLarge),
                const SizedBox(height: 2),
                Text(detail, style: Theme.of(context).textTheme.bodySmall),
                const SizedBox(height: 2),
                Text(
                  meta,
                  style: Theme.of(
                    context,
                  ).textTheme.bodySmall?.copyWith(color: colors.primary),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickActionData {
  const _QuickActionData(this.label, this.route, this.icon);

  final String label;
  final String route;
  final IconData icon;
}

class _QuickActions extends StatelessWidget {
  const _QuickActions({
    required this.title,
    required this.actions,
    required this.onNavigate,
  });

  final String title;
  final List<_QuickActionData> actions;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return _DashboardPanel(
      title: title,
      subtitle: 'Open your portal tools',
      child: Wrap(
        spacing: 8,
        runSpacing: 8,
        children: actions
            .map(
              (action) => OutlinedButton.icon(
                onPressed: () => onNavigate(action.route),
                icon: Icon(action.icon, size: 17, color: colors.primary),
                label: Text(action.label),
              ),
            )
            .toList(),
      ),
    );
  }
}
