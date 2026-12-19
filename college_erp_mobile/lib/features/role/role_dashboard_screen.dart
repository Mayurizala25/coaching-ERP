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
    final name = _isStudent ? 'Student account' : 'Teacher account';
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final localizations = MaterialLocalizations.of(context);
    final today = DateUtils.dateOnly(DateTime.now());
    final studentAttendance = _isStudent
        ? ref.watch(studentAttendanceProvider).asData?.value ??
              const <LocalAttendanceRecord>[]
        : const <LocalAttendanceRecord>[];
    final studentCourses = _isStudent
        ? ref.watch(studentCoursesProvider).asData?.value ??
              const <LocalCourse>[]
        : const <LocalCourse>[];
    final studentBatches = _isStudent
        ? ref.watch(studentBatchesProvider).asData?.value ??
              const <LocalBatch>[]
        : const <LocalBatch>[];
    final studentSessions = _isStudent
        ? ref.watch(studentSessionsProvider).asData?.value ??
              const <LocalClassSession>[]
        : const <LocalClassSession>[];
    final studentWork = _isStudent
        ? ref.watch(studentWorkProvider).asData?.value
        : null;
    final pendingStudentAssignments = studentWork?.assignments
        .where((assignment) => assignment.submittedAt == null)
        .length;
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
      physics: const AlwaysScrollableScrollPhysics(),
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
              const SizedBox(height: 6),
              Text(
                title,
                key: const ValueKey('dashboard-title'),
                style: theme.textTheme.titleLarge?.copyWith(
                  fontSize: 23,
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
              const SizedBox(height: 10),
              _FigmaDashboardHero(
                role: _isStudent ? 'Learning workspace' : 'Faculty workspace',
                name: name,
                isStudent: _isStudent,
              ),
              const SizedBox(height: 10),
              if (_isStudent) ...[
                _ResponsiveGrid(
                  minItemWidth: 172,
                  children: [
                    _MetricCard(
                      label: 'Total attendance',
                      value: '${studentAttendance.length}',
                      detail: studentAttendance.isEmpty
                          ? 'No recorded marks'
                          : '$presentMarks present · $absentMarks absent',
                      icon: Icons.fact_check_outlined,
                      tone: _MetricTone.purple,
                      onTap: () => onNavigate('my-attendance'),
                    ),
                    _MetricCard(
                      label: 'Enrolled courses',
                      value: '${studentCourses.length}',
                      detail:
                          '${studentBatches.length} enrolled ${studentBatches.length == 1 ? 'batch' : 'batches'}',
                      icon: Icons.menu_book_outlined,
                      tone: _MetricTone.blue,
                      onTap: () => onNavigate('my-courses'),
                    ),
                    _MetricCard(
                      label: 'Upcoming classes',
                      value: '${upcomingStudentSessions.length}',
                      detail: 'Scheduled sessions',
                      icon: Icons.calendar_month_outlined,
                      tone: _MetricTone.green,
                      onTap: () => onNavigate('my-timetable'),
                    ),
                    _MetricCard(
                      label: 'Pending assignments',
                      value: pendingStudentAssignments?.toString() ?? '—',
                      detail: pendingStudentAssignments == null
                          ? 'Loading assignment status'
                          : pendingStudentAssignments == 0
                          ? 'You’re all caught up'
                          : 'Awaiting your submission',
                      icon: Icons.assignment_outlined,
                      tone: _MetricTone.orange,
                      onTap: () => onNavigate('assignments'),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                _StudentAcademicOverview(
                  sessions: upcomingStudentSessions,
                  pendingAssignments: pendingStudentAssignments,
                  attendancePercentage: studentAttendance.isEmpty
                      ? null
                      : (presentMarks * 100 / studentAttendance.length).round(),
                  presentCount: presentMarks,
                  absentCount: absentMarks,
                  onNavigate: onNavigate,
                  localizations: localizations,
                ),
                const SizedBox(height: 12),
                _QuickActions(
                  title: 'Quick actions',
                  actions: const [
                    _QuickActionData(
                      'My batches',
                      'my-batches',
                      Icons.groups_2_outlined,
                    ),
                    _QuickActionData(
                      'Live classes',
                      'live-classes',
                      Icons.videocam_outlined,
                    ),
                    _QuickActionData(
                      'Notes',
                      'study-materials',
                      Icons.download_outlined,
                    ),
                    _QuickActionData(
                      'Fees',
                      'fees',
                      Icons.receipt_long_outlined,
                    ),
                  ],
                  onNavigate: onNavigate,
                ),
              ] else ...[
                _TeacherWelcome(name: name, email: email),
                const SizedBox(height: 12),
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
                const SizedBox(height: 14),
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
                      subtitle: 'Reminders for your account',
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
                      subtitle: 'Summaries from your schedule and attendance',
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
              const SizedBox(height: 12),
              Center(
                child: Text(
                  'Skillora Institute ERP',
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

class _FigmaDashboardHero extends StatelessWidget {
  const _FigmaDashboardHero({
    required this.role,
    required this.name,
    required this.isStudent,
  });

  final String role;
  final String name;
  final bool isStudent;

  @override
  Widget build(BuildContext context) {
    final firstName = name.split(' ').first;
    return Container(
      width: double.infinity,
      constraints: BoxConstraints(minHeight: isStudent ? 100 : 112),
      padding: EdgeInsets.fromLTRB(
        16,
        isStudent ? 14 : 18,
        16,
        isStudent ? 14 : 18,
      ),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isStudent
              ? const [Color(0xFF373779), Color(0xFF514EB2)]
              : const [Color(0xFF17445B), Color(0xFF276A7C)],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isStudent ? const Color(0xFF6764C4) : const Color(0xFF478B9B),
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  role.toUpperCase(),
                  style: const TextStyle(
                    color: Color(0xFFEEEBFF),
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.1,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Hello, $firstName!',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: isStudent ? 22 : 24,
                    height: 1.05,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  isStudent
                      ? 'Here’s what’s ahead on your learning journey.'
                      : 'Here’s what’s happening in your classes.',
                  style: TextStyle(
                    color: Color(0xFFEFEDFF),
                    fontSize: isStudent ? 12 : 14,
                    height: 1.3,
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: isStudent ? 54 : 72,
            height: isStudent ? 54 : 72,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color:
                  (isStudent
                          ? const Color(0xFF8581EF)
                          : const Color(0xFF70C5CC))
                      .withValues(alpha: 0.2),
              border: Border.all(
                color: isStudent
                    ? const Color(0xFFA9A5FA)
                    : const Color(0xFF8AD7D8),
              ),
            ),
            child: Icon(
              Icons.school_outlined,
              color: Colors.white,
              size: isStudent ? 27 : 34,
            ),
          ),
        ],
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
    this.onTap,
    this.compact = false,
  });

  final String label;
  final String value;
  final String detail;
  final IconData icon;
  final _MetricTone tone;
  final VoidCallback? onTap;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final accent = switch (tone) {
      _MetricTone.purple => colors.primary,
      _MetricTone.blue => const Color(0xFF3B82F6),
      _MetricTone.green => const Color(0xFF16A36A),
      _MetricTone.orange => const Color(0xFFEA8A20),
    };
    final iconBadge = Container(
      width: compact ? 32 : 38,
      height: compact ? 32 : 38,
      decoration: BoxDecoration(
        color: accent.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(12),
      ),
      alignment: Alignment.center,
      child: Icon(icon, size: compact ? 17 : 19, color: accent),
    );
    final content = compact
        ? Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              iconBadge,
              const SizedBox(width: 7),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      label,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        fontSize: 10,
                        height: 1.05,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      value,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        color: accent,
                        fontSize: 21,
                        height: 1.05,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      detail,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        fontSize: 9.5,
                        height: 1.05,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          )
        : Row(
            children: [
              iconBadge,
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      maxLines: 2,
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
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
            ],
          );
    final card = Card(
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(minHeight: compact ? 82 : 76),
        child: Padding(
          padding: EdgeInsets.all(compact ? 11 : 12),
          child: content,
        ),
      ),
    );
    return onTap == null
        ? card
        : InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(18),
            child: card,
          );
  }
}

class _StudentAcademicOverview extends StatelessWidget {
  const _StudentAcademicOverview({
    required this.sessions,
    required this.pendingAssignments,
    required this.attendancePercentage,
    required this.presentCount,
    required this.absentCount,
    required this.onNavigate,
    required this.localizations,
  });

  final List<LocalClassSession> sessions;
  final int? pendingAssignments;
  final int? attendancePercentage;
  final int presentCount;
  final int absentCount;
  final ValueChanged<String> onNavigate;
  final MaterialLocalizations localizations;

  @override
  Widget build(BuildContext context) {
    final nextSession = sessions.isEmpty ? null : sessions.first;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          InkWell(
            onTap: () => onNavigate('my-timetable'),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  _AcademicIcon(
                    icon: Icons.calendar_month_outlined,
                    color: Theme.of(context).colorScheme.primary,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Next class',
                          style: Theme.of(context).textTheme.labelLarge,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          nextSession == null
                              ? 'No upcoming class'
                              : '${nextSession.subject} · ${DateUtils.isSameDay(nextSession.startsAt, DateTime.now()) ? 'Today' : localizations.formatShortDate(nextSession.startsAt)} · ${localizations.formatTimeOfDay(TimeOfDay.fromDateTime(nextSession.startsAt))}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right),
                ],
              ),
            ),
          ),
          const Divider(height: 1),
          InkWell(
            onTap: () => onNavigate('assignments'),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  const _AcademicIcon(
                    icon: Icons.assignment_outlined,
                    color: Color(0xFFEA8A20),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Assignments',
                          style: Theme.of(context).textTheme.labelLarge,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          pendingAssignments == null
                              ? 'Checking assignment status…'
                              : pendingAssignments == 0
                              ? 'No outstanding submissions'
                              : '$pendingAssignments awaiting submission',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right),
                ],
              ),
            ),
          ),
          const Divider(height: 1),
          InkWell(
            onTap: () => onNavigate('my-attendance'),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  const _AcademicIcon(
                    icon: Icons.fact_check_outlined,
                    color: Color(0xFF16A36A),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Attendance',
                          style: Theme.of(context).textTheme.labelLarge,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          attendancePercentage == null
                              ? 'No recorded marks'
                              : '$attendancePercentage% attendance',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                        if (attendancePercentage != null) ...[
                          const SizedBox(height: 7),
                          Wrap(
                            spacing: 6,
                            runSpacing: 5,
                            children: [
                              _AttendanceCountBadge(
                                label: 'Present',
                                count: presentCount,
                                color: Theme.of(context).colorScheme.tertiary,
                              ),
                              _AttendanceCountBadge(
                                label: 'Absent',
                                count: absentCount,
                                color: Theme.of(context).colorScheme.error,
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AcademicIcon extends StatelessWidget {
  const _AcademicIcon({required this.icon, required this.color});
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    width: 38,
    height: 38,
    decoration: BoxDecoration(
      color: color.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(12),
    ),
    alignment: Alignment.center,
    child: Icon(icon, color: color, size: 20),
  );
}

class _AttendanceCountBadge extends StatelessWidget {
  const _AttendanceCountBadge({
    required this.label,
    required this.count,
    required this.color,
  });

  final String label;
  final int count;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        '$label $count',
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: color,
          fontWeight: FontWeight.w700,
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
        const spacing = 8.0;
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
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            for (var index = 0; index < actions.length; index++) ...[
              if (index > 0) const SizedBox(width: 8),
              OutlinedButton.icon(
                onPressed: () => onNavigate(actions[index].route),
                icon: Icon(
                  actions[index].icon,
                  size: 17,
                  color: colors.primary,
                ),
                label: Text(actions[index].label),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
