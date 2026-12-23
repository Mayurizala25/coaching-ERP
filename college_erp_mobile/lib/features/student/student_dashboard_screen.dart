import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/skillora_brand.dart';

class StudentDashboardScreen extends ConsumerWidget {
  const StudentDashboardScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final attendance = ref.watch(studentAttendanceProvider).asData?.value ?? [];
    final sessions = ref.watch(studentSessionsProvider).asData?.value ?? [];
    final work = ref.watch(studentWorkProvider).asData?.value;
    final account = ref.watch(roleAccountProvider('student')).asData?.value;
    final studentName = account?.student?.name.trim();
    final firstName = studentName == null || studentName.isEmpty
        ? 'Student'
        : studentName.split(RegExp(r'\s+')).first;
    final present = attendance
        .where((record) => record.status == 'present')
        .length;
    final attendancePercent = attendance.isEmpty
        ? null
        : (present * 100 / attendance.length).round();
    final upcoming =
        sessions
            .where((session) => session.endsAt.isAfter(DateTime.now()))
            .toList()
          ..sort((a, b) => a.startsAt.compareTo(b.startsAt));
    final nextClass = upcoming.isEmpty ? null : upcoming.first;
    final courses = work?.courses ?? const <LocalCourse>[];
    final batches = work?.batches ?? const <LocalBatch>[];
    final actions = const <_Action>[
      _Action('Courses', 'my-courses', Icons.menu_book_rounded),
      _Action('My Batches', 'my-batches', Icons.groups_rounded),
      _Action('Timetable', 'my-timetable', Icons.calendar_month_rounded),
      _Action('Attendance', 'my-attendance', Icons.check_circle_rounded),
      _Action('Assignments', 'assignments', Icons.assignment_rounded),
      _Action('Notes &\nDownloads', 'study-materials', Icons.download_rounded),
    ];
    final updates = _recentUpdates(account, work);

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _DashboardGreeting(firstName: firstName),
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
                              title: 'Attendance',
                              value: attendancePercent == null
                                  ? '—'
                                  : '$attendancePercent%',
                              icon: Icons.calendar_month_rounded,
                              tone: _MetricTone.blue,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MetricTile(
                              title: 'Courses',
                              value: '${courses.length}',
                              icon: Icons.menu_book_rounded,
                              tone: _MetricTone.gold,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MetricTile(
                              title: 'Upcoming\nClasses',
                              value: '${upcoming.length}',
                              icon: Icons.schedule_rounded,
                              tone: _MetricTone.blue,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      _NextClassCard(
                        session: nextClass,
                        onTap: () => onNavigate('my-timetable'),
                      ),
                      const SizedBox(height: 14),
                      _SectionHeading(
                        title: 'Quick Access',
                        onTap: () => onNavigate('more'),
                      ),
                      const SizedBox(height: 7),
                      GridView.builder(
                        itemCount: actions.length,
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 3,
                          mainAxisSpacing: 8,
                          crossAxisSpacing: 8,
                          childAspectRatio:
                              MediaQuery.sizeOf(context).width < 370
                              ? 1.16
                              : 1.28,
                        ),
                        itemBuilder: (context, index) => _ActionTile(
                          action: actions[index],
                          onTap: () => onNavigate(actions[index].id),
                        ),
                      ),
                      const SizedBox(height: 14),
                      _SectionHeading(
                        title: 'Recent Updates',
                        onTap: () => onNavigate('notifications'),
                      ),
                      const SizedBox(height: 7),
                      if (updates.isEmpty)
                        const _EmptyUpdates()
                      else
                        for (final update in updates) ...[
                          _UpdateTile(
                            update: update,
                            onTap: () => onNavigate(update.destination),
                          ),
                          if (update != updates.last)
                            const SizedBox(height: 7),
                        ],
                      const SizedBox(height: 6),
                      if (batches.isEmpty && courses.isEmpty)
                        Text(
                          'Your academic details will appear here when they are linked to your account.',
                          style: Theme.of(context).textTheme.bodySmall,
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

  List<_RecentUpdate> _recentUpdates(
    RoleAccountData? account,
    StudentWorkData? work,
  ) {
    final updates = <_RecentUpdate>[
      for (final notification in (account?.notifications ?? const []).take(1))
        _RecentUpdate(
          title: notification.title,
          detail: notification.message,
          icon: Icons.campaign_rounded,
          tone: _MetricTone.blue,
          destination: 'notifications',
        ),
      for (final assignment
          in (work?.assignments ?? const <LocalStudentAssignment>[]).take(1))
        _RecentUpdate(
          title: assignment.title,
          detail: '${assignment.courseName} · Assignment',
          icon: Icons.assignment_rounded,
          tone: _MetricTone.gold,
          destination: 'assignments',
        ),
      for (final material
          in (work?.materials ?? const <LocalStudentMaterial>[]).take(1))
        _RecentUpdate(
          title: material.name,
          detail: '${material.courseName} · Study material',
          icon: Icons.info_rounded,
          tone: _MetricTone.gold,
          destination: 'study-materials',
        ),
    ];
    return updates.take(2).toList();
  }
}

class _DashboardGreeting extends StatelessWidget {
  const _DashboardGreeting({required this.firstName});

  final String firstName;

  @override
  Widget build(BuildContext context) {
    final hour = TimeOfDay.now().hour;
    final greeting = hour < 12
        ? 'Good morning,'
        : hour < 17
        ? 'Good afternoon,'
        : 'Good evening,';
    return ClipPath(
      clipper: _HeaderClipper(),
      child: Stack(
        children: [
          Container(
            height: 118,
            width: double.infinity,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFF0A2A66), skilloraNavy],
              ),
            ),
            padding: const EdgeInsets.fromLTRB(18, 6, 18, 26),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  greeting,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: .9),
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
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
                    height: 1.06,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -.5,
                  ),
                ),
              ],
            ),
          ),
          Positioned(
            right: 16,
            top: -6,
            bottom: 20,
            child: Icon(
              Icons.school_rounded,
              size: 110,
              color: Colors.white.withValues(alpha: .06),
            ),
          ),
          Positioned.fill(
            child: CustomPaint(painter: _HeaderGoldLinePainter()),
          ),
        ],
      ),
    );
  }
}

class _HeaderClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) => Path()
    ..moveTo(0, 0)
    ..lineTo(size.width, 0)
    ..lineTo(size.width, size.height * .72)
    ..cubicTo(
      size.width * .74,
      size.height * .72,
      size.width * .56,
      size.height * .97,
      size.width * .28,
      size.height * .90,
    )
    ..quadraticBezierTo(
      size.width * .12,
      size.height * .85,
      0,
      size.height * .74,
    )
    ..close();

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}

class _HeaderGoldLinePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(0, size.height * .74)
      ..quadraticBezierTo(
        size.width * .2,
        size.height * .90,
        size.width * .37,
        size.height * .87,
      )
      ..cubicTo(
        size.width * .62,
        size.height * .84,
        size.width * .72,
        size.height * .71,
        size.width,
        size.height * .72,
      );
    canvas.drawPath(
      path,
      Paint()
        ..color = skilloraGold
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.5,
    );
  }

  @override
  bool shouldRepaint(covariant _HeaderGoldLinePainter oldDelegate) => false;
}

enum _MetricTone { blue, gold }

class _MetricTile extends StatelessWidget {
  const _MetricTile({
    required this.title,
    required this.value,
    required this.icon,
    required this.tone,
  });

  final String title;
  final String value;
  final IconData icon;
  final _MetricTone tone;

  @override
  Widget build(BuildContext context) {
    final gold = tone == _MetricTone.gold;
    final accent = gold ? const Color(0xFFB87909) : const Color(0xFF0A4CB4);
    return Container(
      height: 100,
      padding: const EdgeInsets.fromLTRB(10, 9, 8, 8),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: gold
              ? const [Color(0xFFFFF8EA), Color(0xFFFFF0D4)]
              : const [Color(0xFFF2F6FF), Color(0xFFE6EEFF)],
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: gold ? const Color(0xFFF4E2BE) : const Color(0xFFDCE7FA),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: .12),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: accent, size: 16),
          ),
          const Spacer(),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              title.replaceAll('\n', ' '),
              maxLines: 1,
              softWrap: false,
              style: TextStyle(
                color: skilloraNavy.withValues(alpha: .88),
                fontSize: 11,
                height: 1.15,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          const SizedBox(height: 1),
          Text(
            value,
            style: const TextStyle(
              color: skilloraNavy,
              fontSize: 22,
              height: 1.02,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}

class _NextClassCard extends StatelessWidget {
  const _NextClassCard({required this.session, required this.onTap});

  final LocalClassSession? session;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final localizations = MaterialLocalizations.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final time = session == null
        ? null
        : localizations.formatTimeOfDay(
            TimeOfDay.fromDateTime(session!.startsAt),
          );
    final rightBg = isDark ? const Color(0xFF141E2E) : Colors.white;
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: rightBg,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isDark ? const Color(0xFF283548) : const Color(0xFFDCE6F7),
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x16092D67),
            blurRadius: 16,
            offset: Offset(0, 6),
          ),
        ],
      ),
      child: IntrinsicHeight(
        child: Stack(
          children: [
            Positioned.fill(
              child: CustomPaint(painter: _NextClassWavePainter()),
            ),
            Row(
              children: [
                Expanded(
                  flex: 12,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(14, 11, 8, 11),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFDCE8FF),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: const Text(
                            'Next Class',
                            style: TextStyle(
                              color: skilloraNavy,
                              fontSize: 10.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          session?.subject ?? 'No upcoming classes',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 16.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Icon(
                              Icons.calendar_today_rounded,
                              size: 12,
                              color: Colors.white.withValues(alpha: .85),
                            ),
                            const SizedBox(width: 5),
                            Expanded(
                              child: Text(
                                session == null
                                    ? 'Your timetable is up to date'
                                    : '$time  |  ${localizations.formatMediumDate(session!.startsAt)}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: Colors.white.withValues(alpha: .88),
                                  fontSize: 11,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
                Expanded(
                  flex: 8,
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.only(right: 10, left: 4),
                      child: FilledButton(
                        onPressed: onTap,
                        style: FilledButton.styleFrom(
                          backgroundColor: skilloraNavy,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 8,
                          ),
                          shape: const StadiumBorder(),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Flexible(
                              child: Text(
                                'View Timetable',
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            SizedBox(width: 3),
                            Icon(Icons.chevron_right_rounded, size: 16),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _NextClassWavePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final navyWave = Path()
      ..moveTo(0, 0)
      ..lineTo(size.width * .60, 0)
      ..cubicTo(
        size.width * .66,
        size.height * .32,
        size.width * .62,
        size.height * .72,
        size.width * .72,
        size.height,
      )
      ..lineTo(0, size.height)
      ..close();

    canvas.drawPath(
      navyWave,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0A2C6B), skilloraNavy],
        ).createShader(Offset.zero & size),
    );

    final goldEdge = Path()
      ..moveTo(size.width * .60, 0)
      ..cubicTo(
        size.width * .66,
        size.height * .32,
        size.width * .62,
        size.height * .72,
        size.width * .72,
        size.height,
      );
    canvas.drawPath(
      goldEdge,
      Paint()
        ..color = skilloraGold
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );
  }

  @override
  bool shouldRepaint(covariant _NextClassWavePainter oldDelegate) => false;
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({required this.title, required this.onTap});

  final String title;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: isDark ? Colors.white : const Color(0xFF091B46),
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 3),
              Container(
                width: 34,
                height: 3,
                decoration: BoxDecoration(
                  color: skilloraGold,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ],
          ),
        ),
        TextButton.icon(
          onPressed: onTap,
          style: TextButton.styleFrom(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
          ),
          iconAlignment: IconAlignment.end,
          icon: const Icon(Icons.chevron_right_rounded, size: 18),
          label: const Text(
            'See All',
            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
          ),
        ),
      ],
    );
  }
}

class _Action {
  const _Action(this.label, this.id, this.icon);

  final String label;
  final String id;
  final IconData icon;
}

class _ActionTile extends StatelessWidget {
  const _ActionTile({required this.action, required this.onTap});

  final _Action action;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF141E2E) : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? const Color(0xFF283548) : const Color(0xFFE6ECF7),
        ),
        boxShadow: isDark
            ? null
            : const [
                BoxShadow(
                  color: Color(0x0D061B4A),
                  blurRadius: 10,
                  offset: Offset(0, 3),
                ),
              ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 6),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF1E2D45)
                        : const Color(0xFFEAF1FF),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    action.icon,
                    color: isDark ? skilloraGold : skilloraNavy,
                    size: 18,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  action.label,
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: isDark ? Colors.white : const Color(0xFF081942),
                    fontSize: 10.5,
                    height: 1.12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _RecentUpdate {
  const _RecentUpdate({
    required this.title,
    required this.detail,
    required this.icon,
    required this.tone,
    required this.destination,
  });

  final String title;
  final String detail;
  final IconData icon;
  final _MetricTone tone;
  final String destination;
}

class _UpdateTile extends StatelessWidget {
  const _UpdateTile({required this.update, required this.onTap});

  final _RecentUpdate update;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final gold = update.tone == _MetricTone.gold;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark
        ? const Color(0xFF141E2E)
        : gold
        ? const Color(0xFFFDF6E9)
        : const Color(0xFFEDF3FF);
    return Container(
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark
              ? const Color(0xFF283548)
              : gold
              ? const Color(0xFFF4E4C4)
              : const Color(0xFFDCE7FA),
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
            child: Row(
              children: [
                Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: gold
                        ? const Color(0xFFFBE7C0)
                        : const Color(0xFFD8E6FF),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    update.icon,
                    color: gold
                        ? const Color(0xFFB87800)
                        : const Color(0xFF0A4CB4),
                    size: 18,
                  ),
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        update.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleSmall?.copyWith(
                          color: isDark ? Colors.white : skilloraNavy,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        update.detail,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
                const Icon(
                  Icons.chevron_right_rounded,
                  color: Color(0xFF64728C),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _EmptyUpdates extends StatelessWidget {
  const _EmptyUpdates();

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          const Icon(
            Icons.notifications_none_rounded,
            color: Color(0xFF0A4CB4),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'No recent updates yet. New assignments and materials will appear here.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ],
      ),
    ),
  );
}
