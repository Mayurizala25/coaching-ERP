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
    final displayName =
        teacherName == null || teacherName.isEmpty ? 'Teacher' : teacherName;
    final firstName = displayName.split(RegExp(r'\s+')).first;
    final notifications = teacherAccount?.notifications ?? const [];
    final today = DateUtils.dateOnly(DateTime.now());
    final todaySessions = data.sessions
        .where((session) => DateUtils.isSameDay(session.date, today))
        .toList()
      ..sort((a, b) => a.startTime.compareTo(b.startTime));
    final upcomingLive = data.liveClasses
        .where((session) => !session.date.isBefore(today))
        .toList()
      ..sort((a, b) => a.date.compareTo(b.date));

    final pendingToday = todaySessions.where((session) {
      final marked = data.attendance[session.id]?.length ?? 0;
      return marked < data.learners
          .where((learner) => learner.batchId == session.batchId)
          .length;
    }).length;
    final completedToday = todaySessions.length - pendingToday;
    final subjectCount =
        teacherAcademic.courses.map((course) => course.id).toSet().length;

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
                              onTap: () =>
                                  _navigate(context, 'my-timetable'),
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
                              onAction: () =>
                                  _navigate(context, 'attendance'),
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
                              onAction: () =>
                                  _navigate(context, 'assignments'),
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
                        childAspectRatio:
                            MediaQuery.sizeOf(context).width < 370 ? 1 : 1.12,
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
                            onTap: () =>
                                _navigate(context, 'study-materials'),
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
                              onTap: () =>
                                  _navigate(context, 'live-classes'),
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
                              onTap: () =>
                                  _navigate(context, 'notifications'),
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
    final greeting =
        hour < 12 ? 'Good morning,' : hour < 17 ? 'Good afternoon,' : 'Good evening,';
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
              style: const TextStyle(
                color: Color(0xFF475569),
                fontSize: 11,
              ),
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
