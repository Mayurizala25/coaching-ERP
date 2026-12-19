import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/models/learning_models.dart';
import '../../shared/ui/page_layout.dart';
import '../../data/local/providers.dart';

class StudentAcademicScreen extends ConsumerStatefulWidget {
  const StudentAcademicScreen({
    super.key,
    required this.moduleId,
    required this.onNavigate,
  });

  final String moduleId;
  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<StudentAcademicScreen> createState() =>
      _StudentAcademicScreenState();
}

class _StudentAcademicScreenState extends ConsumerState<StudentAcademicScreen> {
  final _searchController = TextEditingController();
  String _courseFilter = '';
  String _selectedBatch = 'foundation';
  String _contentTab = 'modules';
  String _timetableView = 'week';
  String _selectedTimetableCourse = '';
  String _selectedTimetableBatch = '';
  DateTime _date = DateUtils.dateOnly(DateTime.now());

  bool get _isCourses => widget.moduleId == 'my-courses';
  bool get _isBatches => widget.moduleId == 'my-batches';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  void didUpdateWidget(covariant StudentAcademicScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.moduleId != widget.moduleId) {
      _searchController.clear();
      _courseFilter = '';
      _selectedBatch = '';
      _contentTab = 'modules';
    }
  }

  @override
  Widget build(BuildContext context) {
    final courses = ref.watch(studentCoursesProvider);
    final batches = ref.watch(studentBatchesProvider);
    final sessions = ref.watch(studentSessionsProvider);
    return courses.when(
      data: (courseRecords) => batches.when(
        data: (batchRecords) => sessions.when(
          data: (sessionRecords) => _buildScreen(
            context,
            courseRecords,
            batchRecords,
            sessionRecords,
          ),
          error: (error, _) => _loadError(error),
          loading: _loadState,
        ),
        error: (error, _) => _loadError(error),
        loading: _loadState,
      ),
      error: (error, _) => _loadError(error),
      loading: _loadState,
    );
  }

  Widget _loadState() =>
      const Center(child: CircularProgressIndicator.adaptive());

  Widget _loadError(Object error) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Text('Unable to load local Student records: $error'),
    ),
  );

  Widget _buildScreen(
    BuildContext context,
    List<LocalCourse> courses,
    List<LocalBatch> batches,
    List<LocalClassSession> sessions,
  ) {
    final title = _isCourses
        ? 'My Courses'
        : _isBatches
        ? 'My Batches'
        : 'My Timetable';
    final subtitle = _isCourses
        ? 'Your enrolled courses, batches, and available learning content.'
        : _isBatches
        ? 'Read-only details for batches linked to your Student account.'
        : 'Classes scheduled for your enrolled batches.';

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: responsivePagePadding(context),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1000),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                key: ValueKey('student-${widget.moduleId}-title'),
                style: Theme.of(
                  context,
                ).textTheme.titleLarge?.copyWith(fontSize: 22, height: 1.15),
              ),
              const SizedBox(height: 3),
              Text(subtitle, style: Theme.of(context).textTheme.bodyMedium),
              const SizedBox(height: 8),
              if (_isCourses)
                _buildCourses(context, courses, batches)
              else if (_isBatches)
                _buildBatches(context, courses, batches)
              else
                _buildTimetable(context, sessions),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCourses(
    BuildContext context,
    List<LocalCourse> courses,
    List<LocalBatch> batches,
  ) {
    final colors = Theme.of(context).colorScheme;
    final query = _searchController.text.trim().toLowerCase();
    final categories = courses.map((course) => course.category).toSet().toList()
      ..sort();
    final matchingCourses = courses.where((course) {
      final courseBatches = batches
          .where((batch) => batch.courseId == course.id)
          .toList();
      final matchesQuery =
          query.isEmpty ||
          [
            course.name,
            course.code,
            course.category,
            ...courseBatches.map((batch) => batch.name),
            ...courseBatches.map((batch) => batch.code),
          ].any((value) => value.toLowerCase().contains(query));
      return matchesQuery &&
          (_courseFilter.isEmpty || course.category == _courseFilter);
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _Panel(
          title: 'Enrollment summary',
          subtitle: 'Only your enrolled local records are included.',
          child: Row(
            children: [
              _SummaryValue(label: 'Courses', value: '${courses.length}'),
              _SummaryValue(label: 'Batches', value: '${batches.length}'),
              _SummaryValue(label: 'Progress', value: 'Not tracked'),
            ],
          ),
        ),
        const SizedBox(height: 10),
        _Panel(
          title: 'Search courses and batches',
          subtitle: 'Find an enrolled course by name, code, or batch.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('student-course-search'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                decoration:
                    const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Search course, code, or batch',
                    ).copyWith(
                      suffixIcon: _searchController.text.isEmpty
                          ? null
                          : IconButton(
                              key: const ValueKey(
                                'student-course-clear-search',
                              ),
                              tooltip: 'Clear search',
                              onPressed: () {
                                _searchController.clear();
                                setState(() {});
                              },
                              icon: const Icon(Icons.close_rounded),
                            ),
                    ),
                onChanged: (_) => setState(() {}),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Category',
                      style: Theme.of(context).textTheme.labelLarge,
                    ),
                  ),
                  if (_courseFilter.isNotEmpty ||
                      _searchController.text.isNotEmpty)
                    TextButton.icon(
                      key: const ValueKey('student-course-clear-filters'),
                      onPressed: _clearAcademicFilters,
                      icon: const Icon(Icons.restart_alt, size: 17),
                      label: const Text('Reset'),
                    ),
                ],
              ),
              const SizedBox(height: 4),
              _ChoiceChips(
                selected: _courseFilter,
                options: [
                  ('', 'All categories'),
                  ...categories.map((category) => (category, category)),
                ],
                onSelected: (value) => setState(() => _courseFilter = value),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        _SectionHeading(
          title: 'Enrolled courses',
          detail: '${matchingCourses.length} of ${courses.length} courses',
        ),
        const SizedBox(height: 8),
        if (matchingCourses.isEmpty)
          _EmptyState(
            icon: Icons.search_off_outlined,
            message:
                'No courses match these filters. Try another search or category.',
          )
        else
          ...matchingCourses.map((course) {
            final courseBatches = batches
                .where((batch) => batch.courseId == course.id)
                .toList();
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _Panel(
                title: course.name,
                subtitle: '${course.code} · ${course.category} · enrolled',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      children: [
                        const _Fact(label: 'Duration', value: 'Not provided'),
                        _Fact(
                          label: 'Batches',
                          value: '${courseBatches.length}',
                        ),
                        _Fact(label: 'Progress', value: 'Not tracked'),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Your batches',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Select an enrolled batch to view its content.',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 8),
                    _ChoiceChips(
                      selected:
                          courseBatches.any(
                            (batch) => batch.id == _selectedBatch,
                          )
                          ? _selectedBatch
                          : courseBatches.firstOrNull?.id ?? '',
                      options: courseBatches
                          .map((batch) => (batch.id, batch.name))
                          .toList(),
                      onSelected: (value) =>
                          setState(() => _selectedBatch = value),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Course content',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 8),
                    _ChoiceChips(
                      selected: _contentTab,
                      options: const [
                        ('modules', 'Modules & lessons'),
                        ('resources', 'Learning resources'),
                      ],
                      onSelected: (value) =>
                          setState(() => _contentTab = value),
                    ),
                    const SizedBox(height: 12),
                    _EmptyState(
                      icon: Icons.menu_book_outlined,
                      message: _contentTab == 'modules'
                          ? 'Course modules and lessons are not available in the Student learning records yet.'
                          : 'No Student-accessible learning resources are present for this course and batch in the local records.',
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Course progress is not shown because lesson completion data is not available.',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }),
      ],
    );
  }

  Widget _buildBatches(
    BuildContext context,
    List<LocalCourse> courses,
    List<LocalBatch> batches,
  ) {
    final query = _searchController.text.trim().toLowerCase();
    final matchingBatches = batches.where((batch) {
      final course = courses
          .where((item) => item.id == batch.courseId)
          .firstOrNull;
      final matchesQuery =
          query.isEmpty ||
          [
            batch.name,
            batch.code,
            course?.name ?? '',
            course?.code ?? '',
          ].any((value) => value.toLowerCase().contains(query));
      return matchesQuery &&
          (_courseFilter.isEmpty || course?.name == _courseFilter);
    }).toList();
    final selectedBatch =
        matchingBatches
            .where((batch) => batch.id == _selectedBatch)
            .firstOrNull ??
        matchingBatches.firstOrNull;
    final course = selectedBatch == null
        ? null
        : courses
              .where((item) => item.id == selectedBatch.courseId)
              .firstOrNull;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _Panel(
          title: 'Find a batch',
          subtitle:
              '${batches.length} enrolled · Search by course or batch name and code.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('student-batch-search'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                decoration:
                    const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Search course or batch',
                    ).copyWith(
                      suffixIcon: _searchController.text.isEmpty
                          ? null
                          : IconButton(
                              key: const ValueKey('student-batch-clear-search'),
                              tooltip: 'Clear search',
                              onPressed: () {
                                _searchController.clear();
                                setState(() {});
                              },
                              icon: const Icon(Icons.close_rounded),
                            ),
                    ),
                onChanged: (_) => setState(() {}),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Filter by course',
                      style: Theme.of(context).textTheme.labelLarge,
                    ),
                  ),
                  if (_courseFilter.isNotEmpty ||
                      _searchController.text.isNotEmpty)
                    TextButton.icon(
                      key: const ValueKey('student-batch-clear-filters'),
                      onPressed: _clearAcademicFilters,
                      icon: const Icon(Icons.restart_alt, size: 17),
                      label: const Text('Reset'),
                    ),
                ],
              ),
              const SizedBox(height: 4),
              _ChoiceChips(
                selected: _courseFilter,
                options: [
                  ('', 'All courses'),
                  ...courses.map((item) => (item.name, item.name)),
                ],
                onSelected: (value) => setState(() => _courseFilter = value),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        if (selectedBatch != null) ...[
          _Panel(
            title: 'Your batches (${matchingBatches.length})',
            subtitle: 'Select an enrollment to view its details.',
            child: Column(
              children: matchingBatches.map((batch) {
                final batchCourse = courses
                    .where((item) => item.id == batch.courseId)
                    .firstOrNull;
                return _SelectableRecord(
                  selected: batch.id == selectedBatch.id,
                  icon: Icons.groups_2_outlined,
                  title: batch.name,
                  detail: batchCourse?.name ?? 'Course unavailable',
                  meta: batch.code,
                  onTap: () => setState(() => _selectedBatch = batch.id),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 12),
          _Panel(
            title: 'Enrollment details',
            subtitle: selectedBatch.name,
            child: Column(
              children: [
                _DetailRow(
                  label: 'Course',
                  value: course?.name ?? 'Not provided',
                ),
                _DetailRow(
                  label: 'Course code',
                  value: course?.code ?? 'Not provided',
                ),
                _DetailRow(label: 'Batch code', value: selectedBatch.code),
                const _DetailRow(label: 'Start date', value: 'Not provided'),
                const _DetailRow(label: 'End date', value: 'Not provided'),
                SizedBox(height: 8),
                const _InfoNote(
                  text:
                      'No batch roster or other Students’ information is shown.',
                ),
              ],
            ),
          ),
        ] else
          _EmptyState(
            icon: Icons.search_off_outlined,
            message: 'No enrolled batches match your search or course filter.',
          ),
      ],
    );
  }

  void _clearAcademicFilters() {
    _searchController.clear();
    setState(() {
      _courseFilter = '';
      _selectedBatch = '';
    });
  }

  Widget _buildTimetable(
    BuildContext context,
    List<LocalClassSession> allSessions,
  ) {
    final dates = _visibleDates;
    final courses =
        allSessions.map((session) => session.courseName).toSet().toList()
          ..sort();
    final batches =
        allSessions.map((session) => session.batchName).toSet().toList()
          ..sort();
    final sessions = allSessions.where((session) {
      final sessionDate = DateUtils.dateOnly(session.startsAt);
      final inRange =
          !sessionDate.isBefore(dates.first) &&
          !sessionDate.isAfter(dates.last);
      final query = _searchController.text.trim().toLowerCase();
      final matchesSearch =
          query.isEmpty ||
          [
            session.subject,
            session.teacher,
            session.courseName,
            session.batchName,
          ].any((value) => value.toLowerCase().contains(query));
      final matchesCourse =
          _selectedTimetableCourse.isEmpty ||
          session.courseName == _selectedTimetableCourse;
      final matchesBatch =
          _selectedTimetableBatch.isEmpty ||
          session.batchName == _selectedTimetableBatch;
      return inRange && matchesSearch && matchesCourse && matchesBatch;
    }).toList();
    final visibleDates = _timetableView == 'week'
        ? dates
              .where(
                (day) => sessions.any(
                  (session) => DateUtils.isSameDay(session.startsAt, day),
                ),
              )
              .toList()
        : dates;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _Panel(
          title: 'Schedule',
          subtitle: 'Read-only sessions from your local schedule.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  IconButton(
                    key: const ValueKey('timetable-previous'),
                    tooltip: _timetableView == 'week'
                        ? 'Previous week'
                        : 'Previous day',
                    onPressed: () => _shiftDate(-1),
                    icon: const Icon(Icons.chevron_left),
                  ),
                  Expanded(
                    child: Column(
                      children: [
                        Text(
                          _dateLabel(context),
                          key: const ValueKey('timetable-date-label'),
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        Text(
                          _timetableView == 'week'
                              ? 'Weekly schedule'
                              : 'Daily schedule',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    key: const ValueKey('timetable-next'),
                    tooltip: _timetableView == 'week'
                        ? 'Next week'
                        : 'Next day',
                    onPressed: () => _shiftDate(1),
                    icon: const Icon(Icons.chevron_right),
                  ),
                  TextButton(
                    onPressed: () => setState(
                      () => _date = DateUtils.dateOnly(DateTime.now()),
                    ),
                    child: const Text('Today'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              _ChoiceChips(
                selected: _timetableView,
                options: const [('day', 'Day'), ('week', 'Week')],
                onSelected: (value) => setState(() => _timetableView = value),
              ),
              const SizedBox(height: 12),
              TextField(
                key: const ValueKey('student-timetable-search'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                decoration:
                    const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Search subject, batch, or teacher',
                    ).copyWith(
                      suffixIcon: _searchController.text.isEmpty
                          ? null
                          : IconButton(
                              tooltip: 'Clear search',
                              onPressed: () {
                                _searchController.clear();
                                setState(() {});
                              },
                              icon: const Icon(Icons.close_rounded),
                            ),
                    ),
                onChanged: (_) => setState(() {}),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Course',
                      style: Theme.of(context).textTheme.labelLarge,
                    ),
                  ),
                  if (_searchController.text.isNotEmpty ||
                      _selectedTimetableCourse.isNotEmpty ||
                      _selectedTimetableBatch.isNotEmpty)
                    TextButton.icon(
                      key: const ValueKey('student-timetable-clear-filters'),
                      onPressed: _clearTimetableFilters,
                      icon: const Icon(Icons.restart_alt, size: 17),
                      label: const Text('Reset'),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              _ChoiceChips(
                selected: _selectedTimetableCourse,
                options: [
                  ('', 'All courses'),
                  ...courses.map((course) => (course, course)),
                ],
                onSelected: (value) => setState(() {
                  _selectedTimetableCourse = value;
                  _selectedTimetableBatch = '';
                }),
              ),
              const SizedBox(height: 10),
              Text('Batch', style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 6),
              _ChoiceChips(
                selected: _selectedTimetableBatch,
                options: [
                  ('', 'All batches'),
                  ...batches.map((batch) => (batch, batch)),
                ],
                onSelected: (value) =>
                    setState(() => _selectedTimetableBatch = value),
              ),
              const SizedBox(height: 8),
              Text(
                'Showing ${sessions.length} scheduled ${sessions.length == 1 ? 'class' : 'classes'}',
                key: const ValueKey('timetable-result-count'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (sessions.isEmpty)
          _EmptyState(
            icon: Icons.event_busy_outlined,
            message: _searchController.text.trim().isNotEmpty
                ? 'No classes match your search in this date range.'
                : 'No local class records are available for this date range.',
          )
        else
          ...visibleDates.map((day) {
            final daySessions = sessions
                .where((session) => DateUtils.isSameDay(session.startsAt, day))
                .toList();
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _Panel(
                title: _formatDate(context, day, weekday: true),
                subtitle: DateUtils.isSameDay(day, DateTime.now())
                    ? 'Today'
                    : 'Schedule',
                child: daySessions.isEmpty
                    ? Text(
                        'No classes',
                        style: Theme.of(context).textTheme.bodySmall,
                      )
                    : Column(
                        children: daySessions
                            .map(
                              (session) => _SessionCard(
                                session: session,
                                onTap: () => showModalBottomSheet<void>(
                                  context: context,
                                  isScrollControlled: true,
                                  useSafeArea: true,
                                  builder: (context) =>
                                      _SessionDetails(session: session),
                                ),
                              ),
                            )
                            .toList(),
                      ),
              ),
            );
          }),
        const _InfoNote(
          text:
              'Read-only timetable from locally stored Student schedule records.',
        ),
      ],
    );
  }

  List<DateTime> get _visibleDates {
    if (_timetableView == 'day') return [_date];
    final monday = _date.subtract(Duration(days: _date.weekday - 1));
    return List.generate(7, (index) => monday.add(Duration(days: index)));
  }

  String _dateLabel(BuildContext context) {
    if (_timetableView == 'day') {
      return _formatDate(context, _date, weekday: true);
    }
    final dates = _visibleDates;
    return '${_formatDate(context, dates.first)} – ${_formatDate(context, dates.last)}';
  }

  void _shiftDate(int direction) {
    final days = _timetableView == 'week' ? 7 : 1;
    setState(() => _date = _date.add(Duration(days: direction * days)));
  }

  void _clearTimetableFilters() {
    _searchController.clear();
    setState(() {
      _selectedTimetableCourse = '';
      _selectedTimetableBatch = '';
    });
  }
}

class _Panel extends StatelessWidget {
  const _Panel({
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
        padding: const EdgeInsets.all(10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 2),
            Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 7),
            child,
          ],
        ),
      ),
    );
  }
}

class _SummaryValue extends StatelessWidget {
  const _SummaryValue({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(value, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 3),
          Text(label, style: Theme.of(context).textTheme.bodySmall),
        ],
      ),
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({required this.title, required this.detail});

  final String title;
  final String detail;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(title, style: Theme.of(context).textTheme.titleMedium),
        ),
        Text(detail, style: Theme.of(context).textTheme.bodySmall),
      ],
    );
  }
}

class _SelectableRecord extends StatelessWidget {
  const _SelectableRecord({
    required this.selected,
    required this.icon,
    required this.title,
    required this.detail,
    required this.meta,
    required this.onTap,
  });

  final bool selected;
  final IconData icon;
  final String title;
  final String detail;
  final String meta;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      color: selected ? colors.primary.withValues(alpha: 0.07) : null,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              CircleAvatar(
                backgroundColor: colors.primary.withValues(alpha: 0.1),
                foregroundColor: colors.primary,
                child: Icon(icon),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: Theme.of(context).textTheme.labelLarge),
                    Text(detail, style: Theme.of(context).textTheme.bodySmall),
                    Text(
                      meta,
                      style: Theme.of(
                        context,
                      ).textTheme.bodySmall?.copyWith(color: colors.primary),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right, color: colors.onSurfaceVariant),
            ],
          ),
        ),
      ),
    );
  }
}

class _ChoiceChips extends StatelessWidget {
  const _ChoiceChips({
    required this.selected,
    required this.options,
    required this.onSelected,
  });

  final String selected;
  final List<(String, String)> options;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final (index, option) in options.indexed) ...[
            if (index > 0) const SizedBox(width: 8),
            Builder(
              builder: (context) {
                final isSelected = selected == option.$1;
                return ChoiceChip(
                  label: Text(option.$2),
                  selected: isSelected,
                  onSelected: (_) => onSelected(option.$1),
                  selectedColor: colors.primary.withValues(alpha: 0.15),
                  labelStyle: TextStyle(
                    color: isSelected
                        ? colors.primary
                        : colors.onSurfaceVariant,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                );
              },
            ),
          ],
        ],
      ),
    );
  }
}

class _Fact extends StatelessWidget {
  const _Fact({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minWidth: 100),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Theme.of(
          context,
        ).colorScheme.surfaceContainerHighest.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 3),
          Text(value, style: Theme.of(context).textTheme.labelLarge),
        ],
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({required this.label, required this.value});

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

class _InfoNote extends StatelessWidget {
  const _InfoNote({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(text, style: Theme.of(context).textTheme.bodySmall);
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({required this.icon, required this.message});

  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Center(
          child: Column(
            children: [
              Icon(icon, size: 28, color: colors.primary),
              const SizedBox(height: 8),
              Text(
                message,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SessionCard extends StatelessWidget {
  const _SessionCard({required this.session, required this.onTap});

  final LocalClassSession session;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Semantics(
        button: true,
        label:
            '${session.subject}, ${TimeOfDay.fromDateTime(session.startsAt).format(context)} to ${TimeOfDay.fromDateTime(session.endsAt).format(context)}. View details',
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(8),
          child: Padding(
            padding: const EdgeInsets.all(4),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 76,
                  child: Text(
                    '${TimeOfDay.fromDateTime(session.startsAt).format(context)} – ${TimeOfDay.fromDateTime(session.endsAt).format(context)}',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ),
                const SizedBox(width: 10),
                Icon(
                  Icons.circle,
                  size: 9,
                  color: Theme.of(context).colorScheme.primary,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        session.subject,
                        style: Theme.of(context).textTheme.labelLarge,
                      ),
                      Text(
                        '${session.courseName} · ${session.batchName}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      Text(
                        'Teacher: ${session.teacher} · Scheduled (sample)',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
                Icon(
                  Icons.chevron_right,
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SessionDetails extends StatelessWidget {
  const _SessionDetails({required this.session});

  final LocalClassSession session;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'CLASS DETAILS',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    Text(
                      session.subject,
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ],
                ),
              ),
              IconButton(
                key: const ValueKey('timetable-details-close'),
                tooltip: 'Close class details',
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(Icons.close),
              ),
            ],
          ),
          const SizedBox(height: 12),
          _DetailRow(
            label: 'Date',
            value: MaterialLocalizations.of(
              context,
            ).formatFullDate(session.startsAt),
          ),
          _DetailRow(
            label: 'Time',
            value:
                '${TimeOfDay.fromDateTime(session.startsAt).format(context)} – ${TimeOfDay.fromDateTime(session.endsAt).format(context)}',
          ),
          _DetailRow(label: 'Course', value: session.courseName),
          _DetailRow(label: 'Batch', value: session.batchName),
          _DetailRow(label: 'Teacher', value: session.teacher),
          const _DetailRow(label: 'Status', value: 'Scheduled (sample)'),
          const _DetailRow(label: 'Classroom', value: 'Not provided'),
        ],
      ),
    );
  }
}

String _formatDate(
  BuildContext context,
  DateTime date, {
  bool weekday = false,
}) {
  final localizations = MaterialLocalizations.of(context);
  return weekday
      ? localizations.formatFullDate(date)
      : localizations.formatShortDate(date);
}
