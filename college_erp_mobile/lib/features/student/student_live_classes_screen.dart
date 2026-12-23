import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';
import '../../shared/ui/skillora_brand.dart';

class StudentLiveClassesScreen extends ConsumerStatefulWidget {
  const StudentLiveClassesScreen({super.key});

  @override
  ConsumerState<StudentLiveClassesScreen> createState() =>
      _StudentLiveClassesScreenState();
}

class _StudentLiveClassesScreenState
    extends ConsumerState<StudentLiveClassesScreen> {
  final _searchController = TextEditingController();
  String _courseFilter = '';
  String _batchFilter = '';
  String _statusTab = 'all'; // 'all' | 'upcoming' | 'live' | 'completed'
  DateTime? _dateFilter;
  TimeOfDay? _startTimeFilter;
  _StudentLiveClassRecord? _selectedClass;
  final Set<String> _reminders = {};

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  String _sessionStatus(_StudentLiveClassRecord session, DateTime now) {
    final start = DateTime(
      session.date.year,
      session.date.month,
      session.date.day,
      session.startTime.hour,
      session.startTime.minute,
    );
    var end = DateTime(
      session.date.year,
      session.date.month,
      session.date.day,
      session.endTime.hour,
      session.endTime.minute,
    );
    if (!end.isAfter(start)) {
      end = start.add(const Duration(minutes: 60));
    }
    if (now.isAfter(end)) return 'completed';
    if (!now.isBefore(start) && !now.isAfter(end)) return 'live';
    return 'upcoming';
  }

  int _durationMinutes(_StudentLiveClassRecord session) {
    final diff = _minutes(session.endTime) - _minutes(session.startTime);
    return diff > 0 ? diff : 60;
  }

  @override
  Widget build(BuildContext context) {
    final liveClassesAsync = ref.watch(studentLiveClassesProvider);
    final courses = ref.watch(studentCoursesProvider).asData?.value ?? const [];
    final batches = ref.watch(studentBatchesProvider).asData?.value ?? const [];

    return liveClassesAsync.when(
      loading: () => SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: Column(
          children: [
            const SkilloraTopWaveStrip(),
            Padding(
              padding: responsivePagePadding(context).copyWith(top: 4),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 780),
                  child: const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SkilloraPageHeader(
                        title: 'Live Classes',
                        titleKey: ValueKey('student-live-classes-title'),
                        subtitle:
                            'Join live sessions, set reminders, and review scheduled classes.',
                      ),
                      SizedBox(height: 24),
                      Center(child: Text('Loading live classes...')),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      error: (error, _) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.wifi_off_rounded,
                size: 42,
                color: Color(0xFFDC2626),
              ),
              const SizedBox(height: 10),
              Text(
                'Unable to load Live Classes',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 4),
              Text(
                '$error',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () => ref.invalidate(studentLiveClassesProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      ),
      data: (liveClasses) {
        final now = DateTime.now();
        final recordedClasses = liveClasses
            .map(
              (session) => _StudentLiveClassRecord(
                id: session.id,
                title: session.title,
                courseId: session.courseId,
                courseName: session.courseName,
                batchId: session.batchId,
                batchName: session.batchName,
                date: session.date,
                startTime: _parseTime(session.startTime),
                endTime: _parseTime(session.endTime),
                joinUrl: session.joinUrl,
              ),
            )
            .toList();

        if (_selectedClass != null) {
          final current = _selectedClass!;
          final status = _sessionStatus(current, now);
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
                      child: _LiveClassDetailsView(
                        session: current,
                        status: status,
                        durationMinutes: _durationMinutes(current),
                        hasVerifiedLink: _isVerifiedJoinUrl(current.joinUrl),
                        reminderSet: _reminders.contains(current.id),
                        onBack: () => setState(() => _selectedClass = null),
                        onJoin: () => _joinClass(current.joinUrl),
                        onCopyLink: () {
                          Clipboard.setData(
                            ClipboardData(text: current.joinUrl.trim()),
                          );
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Meeting link copied.'),
                            ),
                          );
                        },
                        onToggleReminder: () => _toggleReminder(current),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        }

        final query = _searchController.text.trim().toLowerCase();
        final filteredClasses = recordedClasses.where((session) {
          final status = _sessionStatus(session, now);
          final matchesStatus = _statusTab == 'all' || status == _statusTab;
          return matchesStatus &&
              (_courseFilter.isEmpty || session.courseId == _courseFilter) &&
              (_batchFilter.isEmpty || session.batchId == _batchFilter) &&
              (_dateFilter == null ||
                  DateUtils.isSameDay(session.date, _dateFilter)) &&
              (_startTimeFilter == null ||
                  _minutes(session.startTime) == _minutes(_startTimeFilter!)) &&
              '${session.title} ${session.courseName} ${session.batchName} ${MaterialLocalizations.of(context).formatTimeOfDay(session.startTime)} ${MaterialLocalizations.of(context).formatTimeOfDay(session.endTime)}'
                  .toLowerCase()
                  .contains(query);
        }).toList();
        final filteredCount = filteredClasses.length;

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
                          title: 'Live Classes',
                          titleKey: ValueKey('student-live-classes-title'),
                          subtitle:
                              'Join live sessions, set reminders, and review scheduled classes.',
                        ),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            _LiveClassTabButton(
                              label: 'All',
                              selected: _statusTab == 'all',
                              onTap: () => setState(() => _statusTab = 'all'),
                            ),
                            _LiveClassTabButton(
                              label: 'Upcoming',
                              selected: _statusTab == 'upcoming',
                              onTap: () =>
                                  setState(() => _statusTab = 'upcoming'),
                            ),
                            _LiveClassTabButton(
                              label: 'Live',
                              selected: _statusTab == 'live',
                              onTap: () => setState(() => _statusTab = 'live'),
                            ),
                            _LiveClassTabButton(
                              label: 'Completed',
                              selected: _statusTab == 'completed',
                              onTap: () =>
                                  setState(() => _statusTab = 'completed'),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: const Color(0xFFE1E9F7)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              TextField(
                                key: const ValueKey(
                                  'student-live-class-search',
                                ),
                                controller: _searchController,
                                onChanged: (_) => setState(() {}),
                                decoration:
                                    const InputDecoration(
                                      prefixIcon: Icon(Icons.search_rounded),
                                      hintText:
                                          'Search title, course, batch, or time',
                                    ).copyWith(
                                      suffixIcon: _searchController.text.isEmpty
                                          ? null
                                          : IconButton(
                                              tooltip: 'Clear search',
                                              onPressed: () {
                                                _searchController.clear();
                                                setState(() {});
                                              },
                                              icon: const Icon(
                                                Icons.close_rounded,
                                              ),
                                            ),
                                    ),
                              ),
                              const SizedBox(height: 10),
                              LayoutBuilder(
                                builder: (context, constraints) {
                                  final courseFilter = _LiveClassFilterGroup(
                                    title: 'Enrolled course',
                                    selected: _courseFilter,
                                    options: [
                                      ('', 'All courses'),
                                      ...courses.map(
                                        (course) => (course.id, course.name),
                                      ),
                                    ],
                                    onSelected: (value) =>
                                        setState(() => _courseFilter = value),
                                  );
                                  final batchFilter = _LiveClassFilterGroup(
                                    title: 'Enrolled batch',
                                    selected: _batchFilter,
                                    options: [
                                      ('', 'All batches'),
                                      ...batches.map(
                                        (batch) => (batch.id, batch.name),
                                      ),
                                    ],
                                    onSelected: (value) =>
                                        setState(() => _batchFilter = value),
                                  );
                                  return constraints.maxWidth >= 560
                                      ? Row(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Expanded(child: courseFilter),
                                            const SizedBox(width: 12),
                                            Expanded(child: batchFilter),
                                          ],
                                        )
                                      : Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            courseFilter,
                                            const SizedBox(height: 8),
                                            batchFilter,
                                          ],
                                        );
                                },
                              ),
                              const SizedBox(height: 10),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  OutlinedButton.icon(
                                    key: const ValueKey(
                                      'student-live-class-date-filter',
                                    ),
                                    onPressed: _pickDate,
                                    icon: const Icon(
                                      Icons.calendar_today_outlined,
                                      size: 16,
                                    ),
                                    label: Text(
                                      _dateFilter == null
                                          ? 'Any date'
                                          : MaterialLocalizations.of(
                                              context,
                                            ).formatShortDate(_dateFilter!),
                                    ),
                                  ),
                                  OutlinedButton.icon(
                                    key: const ValueKey(
                                      'student-live-class-time-filter',
                                    ),
                                    onPressed: _pickStartTime,
                                    icon: const Icon(
                                      Icons.access_time,
                                      size: 16,
                                    ),
                                    label: Text(
                                      _startTimeFilter == null
                                          ? 'Any start time'
                                          : MaterialLocalizations.of(
                                              context,
                                            ).formatTimeOfDay(
                                              _startTimeFilter!,
                                            ),
                                    ),
                                  ),
                                  TextButton(
                                    key: const ValueKey(
                                      'student-live-class-clear-filters',
                                    ),
                                    onPressed: _clearFilters,
                                    child: const Text('Clear filters'),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                '$filteredCount matching classes',
                                key: const ValueKey(
                                  'student-live-class-result-count',
                                ),
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        if (recordedClasses.isEmpty || filteredClasses.isEmpty)
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(22),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(18),
                              border: Border.all(
                                color: const Color(0xFFE1E9F7),
                              ),
                            ),
                            child: Column(
                              children: [
                                Container(
                                  width: 54,
                                  height: 54,
                                  decoration: const BoxDecoration(
                                    color: Color(0xFFEAF1FF),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(
                                    Icons.videocam_outlined,
                                    size: 28,
                                    color: Color(0xFF0A4DA6),
                                  ),
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  recordedClasses.isEmpty
                                      ? 'No Live Classes are available'
                                      : 'No Live Classes match these filters',
                                  style: Theme.of(context).textTheme.titleMedium
                                      ?.copyWith(
                                        fontWeight: FontWeight.w800,
                                        color: skilloraNavy,
                                      ),
                                  textAlign: TextAlign.center,
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  'Class times and join links appear when scheduled for your enrolled batches.',
                                  textAlign: TextAlign.center,
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                              ],
                            ),
                          )
                        else
                          for (final session in filteredClasses) ...[
                            _StitchLiveClassCard(
                              session: session,
                              status: _sessionStatus(session, now),
                              durationMinutes: _durationMinutes(session),
                              hasVerifiedLink: _isVerifiedJoinUrl(
                                session.joinUrl,
                              ),
                              reminderSet: _reminders.contains(session.id),
                              onTapCard: () =>
                                  setState(() => _selectedClass = session),
                              onJoin: () => _joinClass(session.joinUrl),
                              onToggleReminder: () => _toggleReminder(session),
                            ),
                            const SizedBox(height: 10),
                          ],
                        const SizedBox(height: 6),
                        Center(
                          child: Text(
                            'Class times and join links appear only when present in local records.',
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
      },
    );
  }

  void _toggleReminder(_StudentLiveClassRecord session) {
    final added = !_reminders.contains(session.id);
    setState(() {
      if (added) {
        _reminders.add(session.id);
      } else {
        _reminders.remove(session.id);
      }
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          added
              ? 'Reminder set for ${session.title}.'
              : 'Reminder removed for ${session.title}.',
        ),
      ),
    );
  }

  bool _isVerifiedJoinUrl(String value) {
    final uri = Uri.tryParse(value.trim());
    return uri != null &&
        uri.scheme == 'https' &&
        uri.hasAuthority &&
        uri.host.isNotEmpty &&
        uri.userInfo.isEmpty;
  }

  Future<void> _joinClass(String value) async {
    final uri = Uri.tryParse(value.trim());
    if (uri == null ||
        uri.scheme != 'https' ||
        !uri.hasAuthority ||
        uri.host.isEmpty ||
        uri.userInfo.isNotEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('This class link is not valid.')),
        );
      }
      return;
    }
    try {
      final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!opened && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Unable to open the class link.')),
        );
      }
    } on PlatformException {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Unable to open the class link.')),
        );
      }
    }
  }

  Future<void> _pickDate() async {
    final today = DateUtils.dateOnly(DateTime.now());
    final selected = await showDatePicker(
      context: context,
      initialDate: _dateFilter ?? today,
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
    );
    if (selected != null && mounted) {
      setState(() => _dateFilter = DateUtils.dateOnly(selected));
    }
  }

  Future<void> _pickStartTime() async {
    final selected = await showTimePicker(
      context: context,
      initialTime: _startTimeFilter ?? const TimeOfDay(hour: 9, minute: 0),
    );
    if (selected != null && mounted) {
      setState(() => _startTimeFilter = selected);
    }
  }

  void _clearFilters() {
    setState(() {
      _searchController.clear();
      _courseFilter = '';
      _batchFilter = '';
      _statusTab = 'all';
      _dateFilter = null;
      _startTimeFilter = null;
    });
  }

  int _minutes(TimeOfDay value) => value.hour * 60 + value.minute;

  TimeOfDay _parseTime(String value) {
    final parts = value.split(':');
    return TimeOfDay(
      hour: int.tryParse(parts.first) ?? 0,
      minute: parts.length > 1 ? int.tryParse(parts[1]) ?? 0 : 0,
    );
  }
}

class _StudentLiveClassRecord {
  const _StudentLiveClassRecord({
    required this.id,
    required this.title,
    required this.courseId,
    required this.courseName,
    required this.batchId,
    required this.batchName,
    required this.date,
    required this.startTime,
    required this.endTime,
    required this.joinUrl,
  });

  final String id;
  final String title;
  final String courseId;
  final String courseName;
  final String batchId;
  final String batchName;
  final DateTime date;
  final TimeOfDay startTime;
  final TimeOfDay endTime;
  final String joinUrl;
}

class _LiveClassTabButton extends StatelessWidget {
  const _LiveClassTabButton({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Expanded(
    child: InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(
          border: Border(
            bottom: BorderSide(
              color: selected ? const Color(0xFF0A4DA6) : const Color(0xFFE2E8F0),
              width: selected ? 2.5 : 1,
            ),
          ),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
            color: selected ? skilloraNavy : const Color(0xFF64748B),
          ),
        ),
      ),
    ),
  );
}

class _StitchLiveClassCard extends StatelessWidget {
  const _StitchLiveClassCard({
    required this.session,
    required this.status,
    required this.durationMinutes,
    required this.hasVerifiedLink,
    required this.reminderSet,
    required this.onTapCard,
    required this.onJoin,
    required this.onToggleReminder,
  });

  final _StudentLiveClassRecord session;
  final String status;
  final int durationMinutes;
  final bool hasVerifiedLink;
  final bool reminderSet;
  final VoidCallback onTapCard;
  final VoidCallback onJoin;
  final VoidCallback onToggleReminder;

  @override
  Widget build(BuildContext context) {
    final loc = MaterialLocalizations.of(context);
    final isLive = status == 'live';
    final isCompleted = status == 'completed';
    final (badgeLabel, badgeBg, badgeFg) = isLive
        ? ('• LIVE NOW', const Color(0xFF16A34A), Colors.white)
        : isCompleted
        ? ('Completed', const Color(0xFFE2E8F0), const Color(0xFF334155))
        : ('Upcoming', const Color(0xFFEAF1FF), const Color(0xFF0A4DA6));

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isLive
              ? const Color(0xFF86EFAC)
              : const Color(0xFFE1E9F7),
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0A061B4A),
            blurRadius: 10,
            offset: Offset(0, 3),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTapCard,
          child: Padding(
            padding: const EdgeInsets.all(13),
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
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: badgeBg,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              badgeLabel,
                              style: TextStyle(
                                color: badgeFg,
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            session.title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: skilloraNavy,
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${session.courseName} · ${session.batchName}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Color(0xFF475569),
                              fontSize: 12,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              const Icon(
                                Icons.access_time_rounded,
                                size: 13,
                                color: Color(0xFF64748B),
                              ),
                              const SizedBox(width: 4),
                              Flexible(
                                child: Text(
                                  '${loc.formatMediumDate(session.date)}, ${loc.formatTimeOfDay(session.startTime)} · $durationMinutes min',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Color(0xFF475569),
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: isLive
                            ? const Color(0xFFDCFCE7)
                            : const Color(0xFFEAF1FF),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(
                        Icons.videocam_rounded,
                        color: isLive
                            ? const Color(0xFF15803D)
                            : const Color(0xFF0A4DA6),
                        size: 24,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (hasVerifiedLink && !isCompleted)
                  SizedBox(
                    width: double.infinity,
                    height: 38,
                    child: FilledButton.icon(
                      key: ValueKey('student-join-live-class-${session.title}'),
                      onPressed: onJoin,
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF15803D),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      icon: const Icon(Icons.play_arrow_rounded, size: 18),
                      label: const Text(
                        'Join Class',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  )
                else if (isCompleted)
                  SizedBox(
                    width: double.infinity,
                    height: 36,
                    child: OutlinedButton.icon(
                      onPressed: onTapCard,
                      icon: const Icon(Icons.play_circle_outline_rounded, size: 17),
                      label: const Text(
                        'View Class Details',
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  )
                else
                  SizedBox(
                    width: double.infinity,
                    height: 36,
                    child: OutlinedButton.icon(
                      onPressed: onToggleReminder,
                      icon: Icon(
                        reminderSet
                            ? Icons.notifications_active_rounded
                            : Icons.notifications_none_rounded,
                        size: 17,
                      ),
                      label: Text(
                        reminderSet ? 'Reminder Set' : 'Set Reminder',
                        style: const TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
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

class _LiveClassDetailsView extends StatelessWidget {
  const _LiveClassDetailsView({
    required this.session,
    required this.status,
    required this.durationMinutes,
    required this.hasVerifiedLink,
    required this.reminderSet,
    required this.onBack,
    required this.onJoin,
    required this.onCopyLink,
    required this.onToggleReminder,
  });

  final _StudentLiveClassRecord session;
  final String status;
  final int durationMinutes;
  final bool hasVerifiedLink;
  final bool reminderSet;
  final VoidCallback onBack;
  final VoidCallback onJoin;
  final VoidCallback onCopyLink;
  final VoidCallback onToggleReminder;

  @override
  Widget build(BuildContext context) {
    final loc = MaterialLocalizations.of(context);
    final isLive = status == 'live';
    final isCompleted = status == 'completed';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            IconButton(
              onPressed: onBack,
              icon: const Icon(Icons.arrow_back_rounded, color: skilloraNavy),
              tooltip: 'Back to Live Classes',
            ),
            const Expanded(
              child: Text(
                'Class Details',
                style: TextStyle(
                  color: skilloraNavy,
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
          decoration: BoxDecoration(
            color: isLive
                ? const Color(0xFFDCFCE7)
                : isCompleted
                ? const Color(0xFFE2E8F0)
                : const Color(0xFFEAF1FF),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Text(
            isLive
                ? '• LIVE NOW'
                : isCompleted
                ? 'COMPLETED'
                : 'UPCOMING',
            style: TextStyle(
              color: isLive
                  ? const Color(0xFF166534)
                  : isCompleted
                  ? const Color(0xFF334155)
                  : const Color(0xFF0A4DA6),
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          session.title,
          style: const TextStyle(
            color: skilloraNavy,
            fontSize: 20,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          '${session.courseName} · ${session.batchName}',
          style: const TextStyle(
            color: Color(0xFF475569),
            fontSize: 13,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: _DetailChip(
                icon: Icons.calendar_today_rounded,
                label: 'Date',
                value: loc.formatMediumDate(session.date),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _DetailChip(
                icon: Icons.access_time_rounded,
                label: 'Time',
                value: loc.formatTimeOfDay(session.startTime),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _DetailChip(
                icon: Icons.hourglass_bottom_rounded,
                label: 'Duration',
                value: '$durationMinutes min',
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        const Text(
          'Meeting Information',
          style: TextStyle(
            color: skilloraNavy,
            fontSize: 14.5,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 8),
        if (hasVerifiedLink && !isCompleted) ...[
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFEAF1FF),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFC7DAFA)),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.link_rounded,
                  color: Color(0xFF0A4DA6),
                  size: 20,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Join Class',
                        style: TextStyle(
                          color: skilloraNavy,
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      SelectableText(
                        session.joinUrl,
                        style: const TextStyle(
                          color: Color(0xFF0A4DA6),
                          fontSize: 11.5,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: onCopyLink,
                  icon: const Icon(
                    Icons.copy_rounded,
                    size: 18,
                    color: skilloraNavy,
                  ),
                  tooltip: 'Copy link',
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 46,
            child: FilledButton(
              key: ValueKey('student-join-live-class-${session.title}'),
              onPressed: onJoin,
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF15803D),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: const Text(
                'Join Live Class',
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        ] else if (isCompleted) ...[
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: const Row(
              children: [
                Icon(
                  Icons.videocam_off_outlined,
                  color: Color(0xFF475569),
                  size: 22,
                ),
                SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Recording',
                        style: TextStyle(
                          color: skilloraNavy,
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        'Recording is not available for this session.',
                        style: TextStyle(
                          color: Color(0xFF64748B),
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ] else ...[
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE1E9F7)),
            ),
            child: Column(
              children: [
                const Icon(
                  Icons.event_available_rounded,
                  size: 38,
                  color: Color(0xFF0A4DA6),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Meeting Link Not Available',
                  style: TextStyle(
                    color: skilloraNavy,
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'The meeting link will be available closer to the class time.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Color(0xFF64748B), fontSize: 12),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: onToggleReminder,
                  icon: Icon(
                    reminderSet
                        ? Icons.notifications_active_rounded
                        : Icons.notifications_none_rounded,
                    size: 17,
                  ),
                  label: Text(reminderSet ? 'Reminder Set' : 'Set Reminder'),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 12),
        CheckboxListTile(
          value: reminderSet,
          onChanged: (_) => onToggleReminder(),
          title: const Text(
            'Remind me before class',
            style: TextStyle(
              color: skilloraNavy,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
          controlAffinity: ListTileControlAffinity.leading,
          contentPadding: EdgeInsets.zero,
        ),
      ],
    );
  }
}

class _DetailChip extends StatelessWidget {
  const _DetailChip({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: const Color(0xFFE1E9F7)),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, size: 13, color: const Color(0xFF0A4DA6)),
            const SizedBox(width: 4),
            Text(
              label,
              style: const TextStyle(color: Color(0xFF64748B), fontSize: 10.5),
            ),
          ],
        ),
        const SizedBox(height: 3),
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
  );
}

class _LiveClassFilterGroup extends StatelessWidget {
  const _LiveClassFilterGroup({
    required this.title,
    required this.selected,
    required this.options,
    required this.onSelected,
  });

  final String title;
  final String selected;
  final List<(String, String)> options;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: Theme.of(context).textTheme.labelSmall),
        const SizedBox(height: 4),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (var index = 0; index < options.length; index++) ...[
                if (index > 0) const SizedBox(width: 7),
                ChoiceChip(
                  key: ValueKey(
                    'student-live-class-${title.toLowerCase().replaceAll(' ', '-')}-${options[index].$1.isEmpty ? 'all' : options[index].$1}',
                  ),
                  label: Text(options[index].$2),
                  selected: selected == options[index].$1,
                  onSelected: (_) => onSelected(options[index].$1),
                  visualDensity: VisualDensity.compact,
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}
