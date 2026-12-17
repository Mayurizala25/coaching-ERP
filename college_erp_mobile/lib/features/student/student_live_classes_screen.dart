import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';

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
  DateTime? _dateFilter;
  TimeOfDay? _startTimeFilter;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final liveClasses =
        ref.watch(studentLiveClassesProvider).asData?.value ?? const [];
    final courses = ref.watch(studentCoursesProvider).asData?.value ?? const [];
    final batches = ref.watch(studentBatchesProvider).asData?.value ?? const [];
    final recordedClasses = liveClasses
        .map(
          (session) => _StudentLiveClassRecord(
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
    final titleStyle = Theme.of(context).textTheme.titleLarge;
    final query = _searchController.text.trim().toLowerCase();
    final filteredClasses = recordedClasses
        .where(
          (session) =>
              (_courseFilter.isEmpty || session.courseId == _courseFilter) &&
              (_batchFilter.isEmpty || session.batchId == _batchFilter) &&
              (_dateFilter == null ||
                  DateUtils.isSameDay(session.date, _dateFilter)) &&
              (_startTimeFilter == null ||
                  _minutes(session.startTime) == _minutes(_startTimeFilter!)) &&
              '${session.title} ${session.courseName} ${session.batchName} ${MaterialLocalizations.of(context).formatTimeOfDay(session.startTime)} ${MaterialLocalizations.of(context).formatTimeOfDay(session.endTime)}'
                  .toLowerCase()
                  .contains(query),
        )
        .toList();
    final filteredCount = filteredClasses.length;
    return SingleChildScrollView(
      padding: responsivePagePadding(context),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1000),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Student  /  Live Classes',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 10),
              Text(
                'Live Classes',
                key: const ValueKey('student-live-classes-title'),
                style: titleStyle,
              ),
              const SizedBox(height: 4),
              Text(
                'Review recorded schedules for your enrolled batches. Only an existing external link is shown; no in-app meeting is available.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 16),
              const _LiveClassNotice(),
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Find Live Classes',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Search and filter schedules linked to your enrolled batches.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 14),
                      TextField(
                        key: const ValueKey('student-live-class-search'),
                        controller: _searchController,
                        onChanged: (_) => setState(() {}),
                        decoration: const InputDecoration(
                          prefixIcon: Icon(Icons.search),
                          hintText: 'Search title, course, batch, or time',
                        ),
                      ),
                      const SizedBox(height: 12),
                      _LiveClassFilterGroup(
                        title: 'Enrolled course',
                        selected: _courseFilter,
                        options: [
                          ('', 'All courses'),
                          ...courses.map((course) => (course.id, course.name)),
                        ],
                        onSelected: (value) =>
                            setState(() => _courseFilter = value),
                      ),
                      const SizedBox(height: 10),
                      _LiveClassFilterGroup(
                        title: 'Enrolled batch',
                        selected: _batchFilter,
                        options: [
                          ('', 'All batches'),
                          ...batches.map((batch) => (batch.id, batch.name)),
                        ],
                        onSelected: (value) =>
                            setState(() => _batchFilter = value),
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
                              size: 17,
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
                            icon: const Icon(Icons.access_time, size: 17),
                            label: Text(
                              _startTimeFilter == null
                                  ? 'Any start time'
                                  : MaterialLocalizations.of(
                                      context,
                                    ).formatTimeOfDay(_startTimeFilter!),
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
                      const SizedBox(height: 8),
                      Text(
                        '$filteredCount matching classes',
                        key: const ValueKey('student-live-class-result-count'),
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: recordedClasses.isEmpty || filteredClasses.isEmpty
                      ? Column(
                          children: [
                            Icon(
                              Icons.videocam_outlined,
                              size: 34,
                              color: Theme.of(context).colorScheme.primary,
                            ),
                            const SizedBox(height: 10),
                            Text(
                              recordedClasses.isEmpty
                                  ? 'No Live Classes are available'
                                  : 'No Live Classes match these filters',
                              style: Theme.of(context).textTheme.titleMedium,
                              textAlign: TextAlign.center,
                            ),
                          ],
                        )
                      : Column(
                          children: filteredClasses
                              .map(
                                (session) => Column(
                                  children: [
                                    ListTile(
                                      leading: const Icon(
                                        Icons.videocam_outlined,
                                      ),
                                      title: Text(session.title),
                                      subtitle: Text(
                                        '${session.courseName} · ${session.batchName}\n${MaterialLocalizations.of(context).formatMediumDate(session.date)} · ${MaterialLocalizations.of(context).formatTimeOfDay(session.startTime)} – ${MaterialLocalizations.of(context).formatTimeOfDay(session.endTime)}',
                                      ),
                                      isThreeLine: true,
                                    ),
                                    if (_isVerifiedJoinUrl(session.joinUrl))
                                      Align(
                                        alignment: Alignment.centerRight,
                                        child: TextButton.icon(
                                          key: ValueKey(
                                            'student-join-live-class-${session.title}',
                                          ),
                                          onPressed: () =>
                                              _joinClass(session.joinUrl),
                                          icon: const Icon(
                                            Icons.open_in_new,
                                            size: 17,
                                          ),
                                          label: const Text('Join class'),
                                        ),
                                      ),
                                    const Divider(height: 1),
                                  ],
                                ),
                              )
                              .toList(),
                        ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Student access is read-only · No classes or joining links are fabricated.',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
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
    final uri = Uri.parse(value.trim());
    final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Unable to open the class link.')),
      );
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

class _LiveClassNotice extends StatelessWidget {
  const _LiveClassNotice();

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      decoration: BoxDecoration(
        color: colors.primary.withValues(alpha: 0.08),
        border: Border.all(color: colors.primary.withValues(alpha: 0.18)),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Icon(Icons.info_outline, size: 18, color: colors.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Read-only class schedule · Student demo records only',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ],
      ),
    );
  }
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
        Text(title, style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 6),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: options.map((option) {
            return ChoiceChip(
              key: ValueKey(
                'student-live-class-${title.toLowerCase().replaceAll(' ', '-')}-${option.$1.isEmpty ? 'all' : option.$1}',
              ),
              label: Text(option.$2),
              selected: selected == option.$1,
              onSelected: (_) => onSelected(option.$1),
            );
          }).toList(),
        ),
      ],
    );
  }
}
