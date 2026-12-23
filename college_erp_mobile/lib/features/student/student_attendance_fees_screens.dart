import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';

import '../../data/local/models/learning_models.dart';
import '../../shared/ui/page_layout.dart';
import '../../data/local/providers.dart';
import '../../shared/services/local_pdf_service.dart';
import '../../shared/ui/skillora_brand.dart';

class StudentAttendanceMonthSummary {
  const StudentAttendanceMonthSummary({
    required this.markedLectures,
    required this.presentMarks,
    required this.absentMarks,
    required this.presentDays,
    required this.absentDays,
    required this.mixedDays,
  });

  final int markedLectures;
  final int presentMarks;
  final int absentMarks;
  final int presentDays;
  final int absentDays;
  final int mixedDays;

  int? get attendancePercentage => markedLectures == 0
      ? null
      : (presentMarks * 100 / markedLectures).round();
}

StudentAttendanceMonthSummary summarizeStudentAttendanceMonth(
  List<LocalAttendanceRecord> records, {
  required DateTime month,
  String course = '',
  String batch = '',
}) {
  final monthlyRecords = records.where(
    (record) =>
        record.markedAt.year == month.year &&
        record.markedAt.month == month.month &&
        (course.isEmpty || record.courseName == course) &&
        (batch.isEmpty || record.batchName == batch),
  );
  final statusesByDate = <DateTime, Set<String>>{};
  var presentMarks = 0;
  var absentMarks = 0;
  var markedLectures = 0;
  for (final record in monthlyRecords) {
    markedLectures++;
    if (record.status == 'present') {
      presentMarks++;
    } else if (record.status == 'absent') {
      absentMarks++;
    }
    final date = DateUtils.dateOnly(record.markedAt);
    statusesByDate.putIfAbsent(date, () => <String>{}).add(record.status);
  }
  var presentDays = 0;
  var absentDays = 0;
  var mixedDays = 0;
  for (final statuses in statusesByDate.values) {
    if (statuses.contains('present') && statuses.contains('absent')) {
      mixedDays++;
    } else if (statuses.contains('present')) {
      presentDays++;
    } else if (statuses.contains('absent')) {
      absentDays++;
    }
  }
  return StudentAttendanceMonthSummary(
    markedLectures: markedLectures,
    presentMarks: presentMarks,
    absentMarks: absentMarks,
    presentDays: presentDays,
    absentDays: absentDays,
    mixedDays: mixedDays,
  );
}

class StudentAttendanceScreen extends ConsumerStatefulWidget {
  const StudentAttendanceScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<StudentAttendanceScreen> createState() =>
      _StudentAttendanceScreenState();
}

class _StudentAttendanceScreenState
    extends ConsumerState<StudentAttendanceScreen> {
  DateTime _selectedDate = DateUtils.dateOnly(DateTime.now());
  String _course = '';
  String _batch = '';
  int _trendMonths = 3;
  bool _showAllHistory = false;

  DateTime get _month => DateTime(_selectedDate.year, _selectedDate.month);

  @override
  Widget build(BuildContext context) {
    final sessions =
        ref.watch(studentSessionsProvider).asData?.value ??
        const <LocalClassSession>[];
    return ref
        .watch(studentAttendanceProvider)
        .when(
          data: (records) => _buildAttendance(context, records, sessions),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load local attendance records: $error'),
            ),
          ),
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
        );
  }

  Widget _buildAttendance(
    BuildContext context,
    List<LocalAttendanceRecord> allRecords,
    List<LocalClassSession> sessions,
  ) {
    final courses =
        allRecords.map((record) => record.courseName).toSet().toList()..sort();
    final batches =
        allRecords
            .where((r) => _course.isEmpty || r.courseName == _course)
            .map((record) => record.batchName)
            .toSet()
            .toList()
          ..sort();

    final filtered =
        allRecords
            .where(
              (record) =>
                  (_course.isEmpty || record.courseName == _course) &&
                  (_batch.isEmpty || record.batchName == _batch),
            )
            .toList()
          ..sort((a, b) => b.markedAt.compareTo(a.markedAt));

    final presentCount = filtered.where((r) => r.status == 'present').length;
    final absentCount = filtered.where((r) => r.status == 'absent').length;
    final totalCount = filtered.length;
    final overallPct = totalCount == 0
        ? null
        : (presentCount * 100 / totalCount).round();

    final dayRecords = filtered
        .where((r) => DateUtils.isSameDay(r.markedAt, _selectedDate))
        .toList();
    final activeRecord = dayRecords.isNotEmpty
        ? dayRecords.first
        : filtered.isNotEmpty
        ? filtered.first
        : null;
    final matchedTeacher = activeRecord == null
        ? null
        : _resolveTeacher(activeRecord, sessions);

    final historyList = _showAllHistory ? filtered : filtered.take(5).toList();

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Column(
        children: [
          const SkilloraTopWaveStrip(),
          Padding(
            padding: responsivePagePadding(context).copyWith(top: 4),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 780),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SkilloraPageHeader(
                      title: 'Student Attendance',
                      titleKey: ValueKey('student-my-attendance-title'),
                      subtitle:
                          'Track your attendance summary, monthly calendar, and session history.',
                    ),
                    const SizedBox(height: 12),
                    _AttendanceHeroCard(percentage: overallPct),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: _AttendanceKpiTile(
                            count: '$presentCount',
                            label: 'Present',
                            icon: Icons.check_circle_rounded,
                            accent: const Color(0xFF15803D),
                            bgColors: const [
                              Color(0xFFEAFBF0),
                              Color(0xFFDDF7E6),
                            ],
                            borderColor: const Color(0xFFBAE6C9),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _AttendanceKpiTile(
                            count: '$absentCount',
                            label: 'Absent',
                            icon: Icons.cancel_rounded,
                            accent: const Color(0xFFDC2626),
                            bgColors: const [
                              Color(0xFFFEF2F2),
                              Color(0xFFFEE2E2),
                            ],
                            borderColor: const Color(0xFFFECACA),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _AttendanceKpiTile(
                            count: '$totalCount',
                            label: 'Total Classes',
                            icon: Icons.calendar_month_rounded,
                            accent: const Color(0xFF0A4DA6),
                            bgColors: const [
                              Color(0xFFF0F5FF),
                              Color(0xFFE4EDFF),
                            ],
                            borderColor: const Color(0xFFD6E2F7),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: _AttendanceFilterDropdown(
                            icon: Icons.menu_book_rounded,
                            value: _course,
                            allLabel: 'All Courses',
                            items: courses,
                            onChanged: (val) => setState(() {
                              _course = val;
                              _batch = '';
                            }),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: _AttendanceFilterDropdown(
                            icon: Icons.groups_rounded,
                            value: _batch,
                            allLabel: 'All Batches',
                            items: batches,
                            onChanged: (val) => setState(() => _batch = val),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    _MonthlyAttendanceCard(
                      month: _month,
                      selectedDate: _selectedDate,
                      records: filtered,
                      onPreviousMonth: () => _shiftMonth(-1),
                      onNextMonth: () => _shiftMonth(1),
                      onSelectDate: (date) =>
                          setState(() => _selectedDate = date),
                    ),
                    if (overallPct != null && overallPct < 85) ...[
                      const SizedBox(height: 12),
                      _AttendanceAlertBanner(
                        percentage: overallPct,
                        onViewDetails: () => setState(() {
                          _showAllHistory = true;
                        }),
                      ),
                    ],
                    const SizedBox(height: 14),
                    _AttendanceTrendsCard(
                      records: filtered,
                      referenceMonth: _month,
                      monthsCount: _trendMonths,
                      onChangeRange: (m) => setState(() => _trendMonths = m),
                    ),
                    const SizedBox(height: 14),
                    _SessionDetailsCard(
                      selectedDate: _selectedDate,
                      record: activeRecord,
                      teacher: matchedTeacher,
                    ),
                    const SizedBox(height: 14),
                    _AttendanceHistoryCard(
                      records: historyList,
                      totalCount: filtered.length,
                      showingAll: _showAllHistory,
                      onToggleViewAll: () =>
                          setState(() => _showAllHistory = !_showAllHistory),
                      onSelectRecord: (rec) => setState(() {
                        _selectedDate = DateUtils.dateOnly(rec.markedAt);
                      }),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Attendance is read-only and reflects recorded marks only. Unmarked sessions are not treated as absent.',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 12),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _resolveTeacher(
    LocalAttendanceRecord record,
    List<LocalClassSession> sessions,
  ) {
    final byId = sessions.where((s) => s.id == record.sessionId).firstOrNull;
    if (byId != null && byId.teacher.trim().isNotEmpty) return byId.teacher;
    final bySubject = sessions
        .where(
          (s) => s.subject == record.subject && s.batchName == record.batchName,
        )
        .firstOrNull;
    if (bySubject != null && bySubject.teacher.trim().isNotEmpty) {
      return bySubject.teacher;
    }
    return 'Assigned Faculty';
  }

  void _shiftMonth(int direction) {
    setState(() {
      _selectedDate = DateTime(_month.year, _month.month + direction, 1);
    });
  }
}

class _AttendanceHeroCard extends StatelessWidget {
  const _AttendanceHeroCard({required this.percentage});

  final int? percentage;

  @override
  Widget build(BuildContext context) {
    final pct = percentage;
    final onTrack = pct != null && pct >= 85;
    final title = pct == null
        ? 'No Records Yet'
        : onTrack
        ? 'Great Performance!'
        : 'Keep Improving!';
    final subtitle = pct == null
        ? 'Your attendance summary will appear once classes are marked.'
        : onTrack
        ? 'Keep it up to maintain above 85% attendance.'
        : 'Attend upcoming classes to reach 85% attendance.';
    final badgeText = pct == null
        ? 'No Data'
        : onTrack
        ? 'On Track'
        : 'Needs Attention';

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0A3482), skilloraNavy],
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: const [
          BoxShadow(
            color: Color(0x1E061B4A),
            blurRadius: 14,
            offset: Offset(0, 6),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned(
            right: -6,
            top: -8,
            bottom: -8,
            child: Icon(
              Icons.school_rounded,
              size: 118,
              color: Colors.white.withValues(alpha: 0.06),
            ),
          ),
          Row(
            children: [
              SizedBox(
                width: 102,
                height: 102,
                child: CustomPaint(
                  painter: _CircularAttendanceRingPainter(
                    fraction: (pct ?? 0) / 100.0,
                  ),
                  child: Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          pct == null ? '—' : '$pct%',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            height: 1.05,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Overall\nAttendance',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.8),
                            fontSize: 9.5,
                            height: 1.15,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              Container(
                width: 1,
                height: 82,
                margin: const EdgeInsets.symmetric(horizontal: 14),
                color: Colors.white.withValues(alpha: 0.16),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      subtitle,
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.86),
                        fontSize: 11.5,
                        height: 1.35,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 11,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: skilloraGold,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            pct == null
                                ? Icons.hourglass_empty_rounded
                                : onTrack
                                ? Icons.emoji_events_rounded
                                : Icons.trending_up_rounded,
                            size: 14,
                            color: skilloraNavy,
                          ),
                          const SizedBox(width: 5),
                          Text(
                            badgeText,
                            style: const TextStyle(
                              color: skilloraNavy,
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CircularAttendanceRingPainter extends CustomPainter {
  const _CircularAttendanceRingPainter({required this.fraction});

  final double fraction;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = (size.shortestSide - 12) / 2;
    const stroke = 9.0;

    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = Colors.white.withValues(alpha: 0.14)
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke,
    );

    final clamped = fraction.clamp(0.0, 1.0);
    if (clamped <= 0) return;

    final sweep = 2 * math.pi * clamped;
    final rect = Rect.fromCircle(center: center, radius: radius);
    canvas.drawArc(
      rect,
      -math.pi / 2,
      sweep,
      false,
      Paint()
        ..shader = const SweepGradient(
          startAngle: -math.pi / 2,
          endAngle: 1.5 * math.pi,
          colors: [skilloraGold, Color(0xFF60A5FA), Color(0xFF3B82F6)],
        ).createShader(rect)
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = stroke,
    );
  }

  @override
  bool shouldRepaint(covariant _CircularAttendanceRingPainter oldDelegate) =>
      oldDelegate.fraction != fraction;
}

class _AttendanceKpiTile extends StatelessWidget {
  const _AttendanceKpiTile({
    required this.count,
    required this.label,
    required this.icon,
    required this.accent,
    required this.bgColors,
    required this.borderColor,
  });

  final String count;
  final String label;
  final IconData icon;
  final Color accent;
  final List<Color> bgColors;
  final Color borderColor;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
    decoration: BoxDecoration(
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: bgColors,
      ),
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: borderColor),
    ),
    child: Row(
      children: [
        Icon(icon, color: accent, size: 24),
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                count,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 19,
                  fontWeight: FontWeight.w800,
                  height: 1.05,
                ),
              ),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  label,
                  maxLines: 1,
                  style: TextStyle(
                    color: skilloraNavy.withValues(alpha: 0.8),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _AttendanceFilterDropdown extends StatelessWidget {
  const _AttendanceFilterDropdown({
    required this.icon,
    required this.value,
    required this.allLabel,
    required this.items,
    required this.onChanged,
  });

  final IconData icon;
  final String value;
  final String allLabel;
  final List<String> items;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final effectiveValue = items.contains(value) ? value : '';
    return Container(
      height: 42,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFDCE6F7)),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          value: effectiveValue,
          isExpanded: true,
          icon: const Icon(
            Icons.keyboard_arrow_down_rounded,
            color: skilloraNavy,
            size: 18,
          ),
          style: const TextStyle(
            color: skilloraNavy,
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
          ),
          items: [
            DropdownMenuItem(
              value: '',
              child: Row(
                children: [
                  Icon(icon, size: 16, color: skilloraNavy),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(allLabel, overflow: TextOverflow.ellipsis),
                  ),
                ],
              ),
            ),
            for (final item in items)
              DropdownMenuItem(
                value: item,
                child: Row(
                  children: [
                    Icon(icon, size: 16, color: const Color(0xFF0A4DA6)),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(item, overflow: TextOverflow.ellipsis),
                    ),
                  ],
                ),
              ),
          ],
          onChanged: (val) => onChanged(val ?? ''),
        ),
      ),
    );
  }
}

class _MonthlyAttendanceCard extends StatelessWidget {
  const _MonthlyAttendanceCard({
    required this.month,
    required this.selectedDate,
    required this.records,
    required this.onPreviousMonth,
    required this.onNextMonth,
    required this.onSelectDate,
  });

  final DateTime month;
  final DateTime selectedDate;
  final List<LocalAttendanceRecord> records;
  final VoidCallback onPreviousMonth;
  final VoidCallback onNextMonth;
  final ValueChanged<DateTime> onSelectDate;

  @override
  Widget build(BuildContext context) {
    final firstOfMonth = DateTime(month.year, month.month);
    final offset = firstOfMonth.weekday % 7; // Sunday = 0
    final firstCell = firstOfMonth.subtract(Duration(days: offset));
    final daysInMonth = DateTime(month.year, month.month + 1, 0).day;
    final cellCount = ((offset + daysInMonth + 6) ~/ 7) * 7;
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    final hasMonthMarks = records.any(
      (r) => r.markedAt.year == month.year && r.markedAt.month == month.month,
    );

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
            padding: const EdgeInsets.fromLTRB(14, 8, 8, 8),
            color: skilloraNavy,
            child: Row(
              children: [
                const Icon(
                  Icons.calendar_month_rounded,
                  color: skilloraGold,
                  size: 18,
                ),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Monthly Attendance',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                IconButton(
                  key: const ValueKey('attendance-previous-month'),
                  tooltip: 'Previous month',
                  onPressed: onPreviousMonth,
                  visualDensity: VisualDensity.compact,
                  icon: const Icon(
                    Icons.chevron_left_rounded,
                    color: Colors.white,
                    size: 20,
                  ),
                ),
                Flexible(
                  child: Text(
                    MaterialLocalizations.of(context).formatMonthYear(month),
                    key: const ValueKey('attendance-month-label'),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                IconButton(
                  key: const ValueKey('attendance-next-month'),
                  tooltip: 'Next month',
                  onPressed: onNextMonth,
                  visualDensity: VisualDensity.compact,
                  icon: const Icon(
                    Icons.chevron_right_rounded,
                    color: Colors.white,
                    size: 20,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
            child: Column(
              children: [
                Row(
                  children: weekdays
                      .map(
                        (d) => Expanded(
                          child: Center(
                            child: Text(
                              d,
                              style: const TextStyle(
                                color: Color(0xFF475569),
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 8),
                GridView.builder(
                  key: const ValueKey('attendance-month-calendar'),
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: cellCount,
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 7,
                    crossAxisSpacing: 6,
                    mainAxisSpacing: 6,
                    childAspectRatio: 1.15,
                  ),
                  itemBuilder: (context, index) {
                    final date = firstCell.add(Duration(days: index));
                    final inMonth = date.month == month.month;
                    final selected = DateUtils.isSameDay(date, selectedDate);
                    final dayRecs = records
                        .where((r) => DateUtils.isSameDay(r.markedAt, date))
                        .toList();
                    final hasPresent = dayRecs.any(
                      (r) => r.status == 'present',
                    );
                    final hasAbsent = dayRecs.any((r) => r.status == 'absent');

                    Color bg;
                    Color fg;
                    if (selected) {
                      bg = skilloraNavy;
                      fg = Colors.white;
                    } else if (!inMonth) {
                      bg = const Color(0xFFF1F5F9);
                      fg = const Color(0xFF94A3B8);
                    } else if (hasAbsent && !hasPresent) {
                      bg = const Color(0xFFFCA5A5).withValues(alpha: 0.72);
                      fg = const Color(0xFF7F1D1D);
                    } else if (hasPresent) {
                      bg = const Color(0xFF86EFAC).withValues(alpha: 0.72);
                      fg = const Color(0xFF14532D);
                    } else {
                      bg = const Color(0xFFE2E8F0).withValues(alpha: 0.75);
                      fg = const Color(0xFF475569);
                    }

                    return Semantics(
                      button: inMonth,
                      label:
                          '${MaterialLocalizations.of(context).formatFullDate(date)}: ${dayRecs.isEmpty ? 'no recorded attendance' : '${dayRecs.length} recorded marks'}',
                      child: InkWell(
                        key: ValueKey(
                          'attendance-day-${date.year}-${date.month}-${date.day}',
                        ),
                        borderRadius: BorderRadius.circular(20),
                        onTap: inMonth ? () => onSelectDate(date) : null,
                        child: Center(
                          child: Container(
                            width: 30,
                            height: 30,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: bg,
                              shape: BoxShape.circle,
                            ),
                            child: Text(
                              '${date.day}',
                              style: TextStyle(
                                color: fg,
                                fontSize: 12,
                                fontWeight: selected || dayRecs.isNotEmpty
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 12),
                const Wrap(
                  spacing: 14,
                  runSpacing: 6,
                  alignment: WrapAlignment.center,
                  children: [
                    _LegendDot(color: Color(0xFF86EFAC), label: 'Present'),
                    _LegendDot(color: Color(0xFFFCA5A5), label: 'Absent'),
                    _LegendDot(color: Color(0xFFE2E8F0), label: 'Unmarked'),
                    _LegendDot(color: skilloraNavy, label: 'Selected'),
                  ],
                ),
                if (!hasMonthMarks) ...[
                  const SizedBox(height: 12),
                  const _EmptyState(
                    title: 'No attendance marks this month',
                    message:
                        'The calendar contains no recorded marks. Empty dates do not indicate absence.',
                    icon: Icons.event_available_outlined,
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.color, required this.label});

  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 10,
        height: 10,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
      ),
      const SizedBox(width: 5),
      Text(
        label,
        style: const TextStyle(
          color: Color(0xFF334155),
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    ],
  );
}

class _AttendanceAlertBanner extends StatelessWidget {
  const _AttendanceAlertBanner({
    required this.percentage,
    required this.onViewDetails,
  });

  final int percentage;
  final VoidCallback onViewDetails;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
    decoration: BoxDecoration(
      color: const Color(0xFFFFF8E6),
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: const Color(0xFFF5D78E)),
    ),
    child: Row(
      children: [
        Container(
          width: 34,
          height: 34,
          decoration: BoxDecoration(
            color: skilloraGold.withValues(alpha: 0.3),
            borderRadius: BorderRadius.circular(10),
          ),
          child: const Icon(
            Icons.warning_amber_rounded,
            color: Color(0xFFB45309),
            size: 20,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Low Attendance Alert!',
                style: TextStyle(
                  color: skilloraNavy,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
              Text(
                'Your attendance is $percentage%. Keep it above 85% to avoid restrictions.',
                style: const TextStyle(color: Color(0xFF475569), fontSize: 11),
              ),
            ],
          ),
        ),
        const SizedBox(width: 6),
        FilledButton(
          onPressed: onViewDetails,
          style: FilledButton.styleFrom(
            backgroundColor: skilloraGold,
            foregroundColor: skilloraNavy,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            minimumSize: const Size(0, 32),
            shape: const StadiumBorder(),
          ),
          child: const Text(
            'View Details →',
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800),
          ),
        ),
      ],
    ),
  );
}

class _AttendanceTrendsCard extends StatelessWidget {
  const _AttendanceTrendsCard({
    required this.records,
    required this.referenceMonth,
    required this.monthsCount,
    required this.onChangeRange,
  });

  final List<LocalAttendanceRecord> records;
  final DateTime referenceMonth;
  final int monthsCount;
  final ValueChanged<int> onChangeRange;

  @override
  Widget build(BuildContext context) {
    const monthNames = [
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
    final points = <(String label, int? pct)>[];
    for (var i = monthsCount - 1; i >= 0; i--) {
      final m = DateTime(referenceMonth.year, referenceMonth.month - i, 1);
      final mRecords = records.where(
        (r) => r.markedAt.year == m.year && r.markedAt.month == m.month,
      );
      final total = mRecords.length;
      final present = mRecords.where((r) => r.status == 'present').length;
      final pct = total == 0 ? null : (present * 100 / total).round();
      points.add((monthNames[m.month - 1], pct));
    }
    final hasAnyData = points.any((p) => p.$2 != null);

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
            padding: const EdgeInsets.fromLTRB(14, 9, 10, 9),
            color: skilloraNavy,
            child: Row(
              children: [
                const Icon(
                  Icons.trending_up_rounded,
                  color: skilloraGold,
                  size: 18,
                ),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Attendance Trends',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                for (final (label, count) in [('3M', 3), ('6M', 6), ('1Y', 12)])
                  Padding(
                    padding: const EdgeInsets.only(left: 4),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => onChangeRange(count),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 9,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: monthsCount == count
                              ? skilloraGold
                              : Colors.white.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          label,
                          style: TextStyle(
                            color: monthsCount == count
                                ? skilloraNavy
                                : Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 14, 14, 12),
            child: !hasAnyData
                ? const _EmptyState(
                    title: 'No trend data yet',
                    message:
                        'Monthly attendance percentages will appear here once marks are recorded.',
                    icon: Icons.show_chart_rounded,
                  )
                : SizedBox(
                    height: 118,
                    width: double.infinity,
                    child: CustomPaint(
                      painter: _AttendanceTrendPainter(points: points),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}

class _AttendanceTrendPainter extends CustomPainter {
  const _AttendanceTrendPainter({required this.points});

  final List<(String label, int? pct)> points;

  @override
  void paint(Canvas canvas, Size size) {
    const leftPad = 36.0;
    const rightPad = 14.0;
    const topPad = 18.0;
    const bottomPad = 22.0;
    final chartW = size.width - leftPad - rightPad;
    final chartH = size.height - topPad - bottomPad;

    final gridPaint = Paint()
      ..color = const Color(0xFFE2E8F0)
      ..strokeWidth = 1;
    final textStyle = const TextStyle(
      color: Color(0xFF64748B),
      fontSize: 10,
      fontWeight: FontWeight.w600,
    );

    for (final (pct, label) in [(100, '100%'), (75, '75%'), (50, '50%')]) {
      final y = topPad + chartH * (1 - (pct - 50) / 50);
      canvas.drawLine(
        Offset(leftPad, y),
        Offset(size.width - rightPad, y),
        gridPaint,
      );
      final tp = TextPainter(
        text: TextSpan(text: label, style: textStyle),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(0, y - tp.height / 2));
    }

    final coords = <(Offset, int?, String)>[];
    final step = points.length <= 1 ? 0.0 : chartW / (points.length - 1);
    for (var i = 0; i < points.length; i++) {
      final x = points.length == 1 ? leftPad + chartW / 2 : leftPad + step * i;
      final pct = points[i].$2;
      final clampedPct = (pct ?? 50).clamp(50, 100);
      final y = topPad + chartH * (1 - (clampedPct - 50) / 50);
      coords.add((Offset(x, y), pct, points[i].$1));
    }

    final valid = coords.where((c) => c.$2 != null).toList();
    if (valid.length >= 2) {
      final line = Path()..moveTo(valid.first.$1.dx, valid.first.$1.dy);
      for (var i = 1; i < valid.length; i++) {
        line.lineTo(valid[i].$1.dx, valid[i].$1.dy);
      }
      final fill = Path.from(line)
        ..lineTo(valid.last.$1.dx, topPad + chartH)
        ..lineTo(valid.first.$1.dx, topPad + chartH)
        ..close();
      canvas.drawPath(
        fill,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              const Color(0xFF0A4DA6).withValues(alpha: 0.2),
              const Color(0xFF0A4DA6).withValues(alpha: 0.01),
            ],
          ).createShader(Rect.fromLTWH(leftPad, topPad, chartW, chartH)),
      );
      canvas.drawPath(
        line,
        Paint()
          ..color = const Color(0xFF0A4DA6)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.4,
      );
    }

    for (var i = 0; i < coords.length; i++) {
      final (pt, pct, label) = coords[i];
      final tp = TextPainter(
        text: TextSpan(text: label, style: textStyle),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(pt.dx - tp.width / 2, topPad + chartH + 6));

      if (pct == null) continue;
      final isLast = i == coords.length - 1;
      canvas.drawCircle(
        pt,
        4.5,
        Paint()..color = isLast ? skilloraGold : const Color(0xFF0A4DA6),
      );
      canvas.drawCircle(
        pt,
        4.5,
        Paint()
          ..color = Colors.white
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.6,
      );

      final valTp = TextPainter(
        text: TextSpan(
          text: '$pct%',
          style: TextStyle(
            color: skilloraNavy,
            fontSize: 10,
            fontWeight: FontWeight.w800,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      if (isLast) {
        final r = RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset(pt.dx, pt.dy - 14),
            width: valTp.width + 10,
            height: 16,
          ),
          const Radius.circular(8),
        );
        canvas.drawRRect(r, Paint()..color = skilloraGold);
        valTp.paint(
          canvas,
          Offset(pt.dx - valTp.width / 2, pt.dy - 14 - valTp.height / 2),
        );
      } else {
        valTp.paint(canvas, Offset(pt.dx - valTp.width / 2, pt.dy - 16));
      }
    }
  }

  @override
  bool shouldRepaint(covariant _AttendanceTrendPainter oldDelegate) =>
      oldDelegate.points != points;
}

class _SessionDetailsCard extends StatelessWidget {
  const _SessionDetailsCard({
    required this.selectedDate,
    required this.record,
    required this.teacher,
  });

  final DateTime selectedDate;
  final LocalAttendanceRecord? record;
  final String? teacher;

  @override
  Widget build(BuildContext context) {
    final dateText = MaterialLocalizations.of(
      context,
    ).formatMediumDate(record?.markedAt ?? selectedDate);
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE1E9F7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 7,
                ),
                decoration: const BoxDecoration(
                  color: skilloraNavy,
                  borderRadius: BorderRadius.only(
                    bottomRight: Radius.circular(14),
                  ),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.groups_rounded, color: skilloraGold, size: 16),
                    SizedBox(width: 7),
                    Text(
                      'Session Details',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      const Icon(
                        Icons.access_time_rounded,
                        size: 14,
                        color: Color(0xFF475569),
                      ),
                      const SizedBox(width: 4),
                      Flexible(
                        child: Text(
                          'Session: $dateText',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Color(0xFF475569),
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: record == null
                ? const _EmptyState(
                    title: 'No recorded attendance',
                    message:
                        'No attendance mark is recorded for this date. Unmarked sessions are not treated as absent.',
                    icon: Icons.fact_check_outlined,
                  )
                : Row(
                    children: [
                      Expanded(
                        child: _SessionMetaCell(
                          icon: Icons.menu_book_rounded,
                          label: 'Subject',
                          value: record!.subject,
                        ),
                      ),
                      Container(
                        width: 1,
                        height: 34,
                        margin: const EdgeInsets.symmetric(horizontal: 8),
                        color: const Color(0xFFE2E8F0),
                      ),
                      Expanded(
                        child: _SessionMetaCell(
                          icon: Icons.groups_rounded,
                          label: 'Batch',
                          value: record!.batchName,
                        ),
                      ),
                      Container(
                        width: 1,
                        height: 34,
                        margin: const EdgeInsets.symmetric(horizontal: 8),
                        color: const Color(0xFFE2E8F0),
                      ),
                      Expanded(
                        child: _SessionMetaCell(
                          icon: Icons.person_rounded,
                          label: 'Teacher',
                          value: teacher ?? 'Assigned Faculty',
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

class _SessionMetaCell extends StatelessWidget {
  const _SessionMetaCell({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Icon(icon, size: 17, color: const Color(0xFF0A4DA6)),
      const SizedBox(width: 6),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: const TextStyle(color: Color(0xFF64748B), fontSize: 10.5),
            ),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: skilloraNavy,
                fontSize: 12,
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
      ),
    ],
  );
}

class _AttendanceHistoryCard extends StatelessWidget {
  const _AttendanceHistoryCard({
    required this.records,
    required this.totalCount,
    required this.showingAll,
    required this.onToggleViewAll,
    required this.onSelectRecord,
  });

  final List<LocalAttendanceRecord> records;
  final int totalCount;
  final bool showingAll;
  final VoidCallback onToggleViewAll;
  final ValueChanged<LocalAttendanceRecord> onSelectRecord;

  @override
  Widget build(BuildContext context) {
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
            padding: const EdgeInsets.fromLTRB(14, 9, 10, 9),
            color: skilloraNavy,
            child: Row(
              children: [
                const Icon(
                  Icons.list_alt_rounded,
                  color: Colors.white,
                  size: 18,
                ),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Attendance History',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                if (totalCount > 5)
                  InkWell(
                    onTap: onToggleViewAll,
                    child: Text(
                      showingAll ? 'Show Less' : 'View All →',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          if (records.isEmpty)
            const Padding(
              padding: EdgeInsets.all(14),
              child: _EmptyState(
                title: 'No attendance history',
                message: 'Recorded attendance entries will appear here.',
                icon: Icons.history_rounded,
              ),
            )
          else
            Column(
              children: [
                for (var i = 0; i < records.length; i++) ...[
                  if (i > 0) const Divider(height: 1, color: Color(0xFFEEF2FA)),
                  InkWell(
                    onTap: () => onSelectRecord(records[i]),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 10,
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 44,
                            padding: const EdgeInsets.symmetric(vertical: 5),
                            decoration: BoxDecoration(
                              color: const Color(0xFFEAF1FF),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Column(
                              children: [
                                Text(
                                  '${records[i].markedAt.day}',
                                  style: const TextStyle(
                                    color: skilloraNavy,
                                    fontSize: 14,
                                    fontWeight: FontWeight.w800,
                                    height: 1.05,
                                  ),
                                ),
                                Text(
                                  months[records[i].markedAt.month - 1],
                                  style: const TextStyle(
                                    color: Color(0xFF0A4DA6),
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 11),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  records[i].subject,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: skilloraNavy,
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  '${records[i].courseName} · ${records[i].batchName}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Color(0xFF64748B),
                                    fontSize: 11.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 9,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: records[i].status == 'present'
                                  ? const Color(0xFFDCFCE7)
                                  : const Color(0xFFFEE2E2),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  records[i].status == 'present'
                                      ? Icons.check_circle_rounded
                                      : Icons.cancel_rounded,
                                  size: 14,
                                  color: records[i].status == 'present'
                                      ? const Color(0xFF15803D)
                                      : const Color(0xFFDC2626),
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  records[i].status == 'present'
                                      ? 'Present'
                                      : 'Absent',
                                  style: TextStyle(
                                    color: records[i].status == 'present'
                                        ? const Color(0xFF166534)
                                        : const Color(0xFF991B1B),
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 4),
                          const Icon(
                            Icons.chevron_right_rounded,
                            size: 18,
                            color: Color(0xFF94A3B8),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
        ],
      ),
    );
  }
}

class StudentFeesScreen extends ConsumerWidget {
  const StudentFeesScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final account = ref.watch(roleAccountProvider('student')).asData?.value;
    return ref
        .watch(studentFeesProvider)
        .when(
          data: (fees) => _buildFees(context, fees, account),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load local fee records: $error'),
            ),
          ),
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
        );
  }

  Widget _buildFees(
    BuildContext context,
    List<LocalFeeRecord> fees,
    RoleAccountData? account,
  ) {
    final total = fees.fold<double>(0, (sum, fee) => sum + fee.amount);
    final paid = fees.fold<double>(0, (sum, fee) => sum + fee.paidAmount);
    final outstanding = total - paid;
    final progress = total > 0 ? (paid / total).clamp(0.0, 1.0) : 0.0;
    final progressPct = (progress * 100).round();
    final unpaidFees = fees.where((fee) => !fee.isPaid).toList();
    final courseSummary = account?.courseNames.isNotEmpty == true
        ? account!.courseNames.join(', ')
        : 'Enrolled courses';
    final batchSummary = account?.batchNames.isNotEmpty == true
        ? ' · ${account!.batchNames.first}'
        : '';

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Column(
        children: [
          const SkilloraTopWaveStrip(),
          Padding(
            padding: responsivePagePadding(context).copyWith(top: 4),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 780),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SkilloraPageHeader(
                      title: 'Fees & Receipts',
                      titleKey: ValueKey('student-fees-title'),
                      subtitle:
                          'Track your fee balance, payment history, and official receipts.',
                    ),
                    const SizedBox(height: 12),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [Color(0xFF0A2E72), skilloraNavy],
                        ),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                          color: skilloraGold.withValues(alpha: 0.45),
                        ),
                      ),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: _FeeSummaryValue(
                                  label: 'Total Fees',
                                  value: _formatCurrency(total),
                                ),
                              ),
                              Expanded(
                                child: _FeeSummaryValue(
                                  label: 'Paid',
                                  value: _formatCurrency(paid),
                                  valueColor: const Color(0xFF86EFAC),
                                ),
                              ),
                              Expanded(
                                child: _FeeSummaryValue(
                                  label: 'Pending',
                                  value: _formatCurrency(outstanding),
                                  valueColor: skilloraGold,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Align(
                            alignment: Alignment.centerLeft,
                            child: Text(
                              unpaidFees.isEmpty
                                  ? 'All recorded fees are paid.'
                                  : '${unpaidFees.length} pending ${unpaidFees.length == 1 ? 'fee record' : 'fee records'} · ${_formatCurrency(outstanding)} remaining',
                              style: const TextStyle(
                                color: Colors.white70,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'Course-wise Fee Progress',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: skilloraNavy,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFE1E9F7)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  '$courseSummary$batchSummary',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                    color: skilloraNavy,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                '$progressPct%',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF0A4DA6),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          LinearProgressIndicator(
                            value: progress,
                            minHeight: 7,
                            borderRadius: BorderRadius.circular(6),
                            backgroundColor: const Color(0xFFE5E7EB),
                            color: const Color(0xFF0A4DA6),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'Installment-wise History',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: skilloraNavy,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (fees.isEmpty)
                      const _EmptyState(
                        title: 'No fee records',
                        message:
                            'No fee records are linked to your Student account.',
                        icon: Icons.receipt_long_outlined,
                      )
                    else
                      ...fees.map(
                        (fee) => Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: _FeeRecordCard(fee: fee),
                        ),
                      ),
                    const SizedBox(height: 8),
                    Center(
                      child: Text(
                        'Local fee entries are not payment-provider confirmations.',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FeeRecordCard extends StatelessWidget {
  const _FeeRecordCard({required this.fee});

  final LocalFeeRecord fee;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final statusColor = fee.isPaid ? const Color(0xFF16834A) : colors.tertiary;
    final statusBackground = fee.isPaid
        ? const Color(0xFF16834A).withValues(alpha: 0.12)
        : colors.tertiary.withValues(alpha: 0.12);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ONE-TIME FEE',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        fee.description,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      Text(
                        'Recorded ${MaterialLocalizations.of(context).formatMediumDate(fee.createdAt)}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: statusBackground,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    fee.isPaid ? 'Paid' : 'Outstanding',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: statusColor,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              _formatCurrency(fee.amount),
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            _AmountRow(label: 'Paid', amount: fee.paidAmount),
            _AmountRow(label: 'Outstanding', amount: fee.outstanding),
            const SizedBox(height: 8),
            if (fee.paidAt != null)
              OutlinedButton.icon(
                key: ValueKey('view-receipt-${fee.id}'),
                onPressed: () => showModalBottomSheet<void>(
                  context: context,
                  isScrollControlled: true,
                  useSafeArea: true,
                  builder: (context) => _ReceiptSheet(fee: fee),
                ),
                icon: const Icon(Icons.receipt_long_outlined),
                label: const Text('View receipt'),
              )
            else
              Text(
                'A receipt is available after payment is confirmed.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
        ),
      ),
    );
  }
}

class _ReceiptSheet extends ConsumerWidget {
  const _ReceiptSheet({required this.fee});

  final LocalFeeRecord fee;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final account = ref.watch(roleAccountProvider('student')).asData?.value;
    final studentName = account?.student?.name ?? 'Student Demo';
    final enrollmentId = account?.student?.id ?? 'STU-DEMO-001';
    final batchName = account?.batchNames.isNotEmpty == true
        ? account!.batchNames.join(', ')
        : 'Enrolled Batch';

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 20),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: SkilloraBrandLockup(
                  markSize: 36,
                  wordmarkSize: 18,
                  subtitle: 'Skillora Academy · Academic ERP',
                  showDivider: true,
                ),
              ),
              IconButton(
                key: const ValueKey('close-demo-receipt'),
                tooltip: 'Close receipt',
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(Icons.close_rounded),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: fee.isPaid
                  ? const Color(0xFFDCFCE7)
                  : const Color(0xFFFEF3C7),
              borderRadius: BorderRadius.circular(12),
              border: Border(
                top: BorderSide(color: skilloraGold, width: 3),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  fee.isPaid
                      ? Icons.verified_rounded
                      : Icons.pending_actions_rounded,
                  color: fee.isPaid
                      ? const Color(0xFF166534)
                      : const Color(0xFF92400E),
                  size: 20,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '${fee.isPaid ? 'PAID' : 'PARTIAL'} · ${_formatCurrency(fee.paidAmount)}',
                    style: TextStyle(
                      color: fee.isPaid
                          ? const Color(0xFF166534)
                          : const Color(0xFF92400E),
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                const Text(
                  'PAYMENT RECEIPT',
                  style: TextStyle(
                    color: skilloraNavy,
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _ReceiptRow(label: 'Student Name', value: studentName),
                _ReceiptRow(label: 'Enrollment No', value: enrollmentId),
                _ReceiptRow(label: 'Batch', value: batchName),
                const Divider(height: 8, color: Color(0xFFE2E8F0)),
                _ReceiptRow(label: 'Description', value: fee.description),
                _ReceiptRow(
                  label: 'Total fee',
                  value: _formatCurrency(fee.amount),
                ),
                _ReceiptRow(
                  label: 'Amount received',
                  value: _formatCurrency(fee.paidAmount),
                ),
                _ReceiptRow(
                  label: 'Balance due',
                  value: _formatCurrency(fee.outstanding),
                ),
                _ReceiptRow(
                  label: 'Payment confirmed',
                  value: MaterialLocalizations.of(
                    context,
                  ).formatMediumDate(fee.paidAt!),
                ),
                _ReceiptRow(label: 'Receipt reference', value: fee.id),
              ],
            ),
          ),
          const SizedBox(height: 10),
          const _InfoNote(
            'Generated from the saved local fee entry. No bank or payment provider reference is recorded.',
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  key: ValueKey('print-receipt-${fee.id}'),
                  onPressed: () => _runReceiptAction(
                    context,
                    print: true,
                    studentName: studentName,
                    enrollmentId: enrollmentId,
                    batchName: batchName,
                  ),
                  icon: const Icon(Icons.print_outlined, size: 18),
                  label: const Text('Print'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton.icon(
                  key: ValueKey('download-receipt-${fee.id}'),
                  onPressed: () => _runReceiptAction(
                    context,
                    print: false,
                    studentName: studentName,
                    enrollmentId: enrollmentId,
                    batchName: batchName,
                  ),
                  icon: const Icon(Icons.download_outlined, size: 18),
                  label: const Text('Download PDF'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _runReceiptAction(
    BuildContext context, {
    required bool print,
    required String studentName,
    required String enrollmentId,
    required String batchName,
  }) async {
    try {
      final paidAt = MaterialLocalizations.of(
        context,
      ).formatMediumDate(fee.paidAt!);
      final action = print
          ? LocalPdfService.printReceipt
          : LocalPdfService.saveReceipt;
      await action(
        description: fee.description,
        amount: _formatCurrency(fee.paidAmount),
        paidAt: paidAt,
        reference: fee.id,
        studentName: studentName,
        enrollmentId: enrollmentId,
        batchName: batchName,
        totalAmount: _formatCurrency(fee.amount),
        balanceDue: _formatCurrency(fee.outstanding),
        status: fee.isPaid ? 'PAID' : 'PARTIAL',
      );
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              print
                  ? 'Receipt sent to Android print service.'
                  : 'Receipt PDF saved to Downloads/Skillora.',
            ),
          ),
        );
      }
    } on PlatformException catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(error.message ?? 'Unable to create the receipt PDF.'),
          ),
        );
      }
    } on MissingPluginException {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Receipt PDF actions are available on Android.'),
          ),
        );
      }
    }
  }
}

class _ReceiptRow extends StatelessWidget {
  const _ReceiptRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 9),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: Theme.of(context).textTheme.bodySmall),
          ),
          const SizedBox(width: 12),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: Theme.of(context).textTheme.labelLarge,
            ),
          ),
        ],
      ),
    );
  }
}

class _AmountRow extends StatelessWidget {
  const _AmountRow({required this.label, required this.amount});

  final String label;
  final double amount;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: Theme.of(context).textTheme.bodySmall),
          ),
          Text(
            _formatCurrency(amount),
            style: Theme.of(context).textTheme.labelLarge,
          ),
        ],
      ),
    );
  }
}

class _FeeSummaryValue extends StatelessWidget {
  const _FeeSummaryValue({
    required this.label,
    required this.value,
    this.valueColor = Colors.white,
  });

  final String label;
  final String value;
  final Color valueColor;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          label,
          style: const TextStyle(color: Colors.white70, fontSize: 11),
        ),
        const SizedBox(height: 4),
        Text(
          value,
          textAlign: TextAlign.center,
          style: TextStyle(
            color: valueColor,
            fontSize: 16,
            fontWeight: FontWeight.w800,
          ),
        ),
      ],
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({
    required this.title,
    required this.message,
    required this.icon,
  });

  final String title;
  final String message;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: colors.surfaceContainerHighest.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        children: [
          Icon(icon, color: colors.primary, size: 26),
          const SizedBox(height: 8),
          Text(title, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(
            message,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ),
    );
  }
}

class _InfoNote extends StatelessWidget {
  const _InfoNote(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(text, style: Theme.of(context).textTheme.bodySmall);
  }
}

String _formatCurrency(double amount) => '₹${amount.toStringAsFixed(2)}';
