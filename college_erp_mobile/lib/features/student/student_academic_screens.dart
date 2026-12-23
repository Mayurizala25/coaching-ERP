import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';
import '../../shared/ui/skillora_brand.dart';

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
  String _batchTab = 'active';
  bool _viewingBatchDetails = false;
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
      _batchTab = 'active';
      _viewingBatchDetails = false;
      _contentTab = 'modules';
    }
  }

  @override
  Widget build(BuildContext context) {
    final courses = ref.watch(studentCoursesProvider);
    final batches = ref.watch(studentBatchesProvider);
    final sessions = ref.watch(studentSessionsProvider);
    final attendance =
        ref.watch(studentAttendanceProvider).asData?.value ??
        const <LocalAttendanceRecord>[];
    return courses.when(
      data: (courseRecords) => batches.when(
        data: (batchRecords) => sessions.when(
          data: (sessionRecords) => _buildScreen(
            context,
            courseRecords,
            batchRecords,
            sessionRecords,
            attendance,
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
    List<LocalAttendanceRecord> attendance,
  ) {
    final title = _isCourses
        ? 'My Courses'
        : _isBatches
        ? 'My Batches'
        : 'My Timetable';
    final subtitle = _isCourses
        ? 'Your enrolled courses, batches and learning content.'
        : _isBatches
        ? 'Your enrolled batches, schedules, and attendance.'
        : 'Classes scheduled for your enrolled batches.';

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Column(
        children: [
          const _TopWaveStrip(),
          Padding(
            padding: responsivePagePadding(context).copyWith(top: 4),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 780),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (_isCourses) ...[
                      _AccentTitle(
                        title: title,
                        titleKey: ValueKey('student-${widget.moduleId}-title'),
                        subtitle: subtitle,
                      ),
                      const SizedBox(height: 12),
                    ] else if (_isBatches && !_viewingBatchDetails) ...[
                      _AccentTitle(
                        title: title,
                        titleKey: ValueKey('student-${widget.moduleId}-title'),
                        subtitle: subtitle,
                      ),
                      const SizedBox(height: 10),
                    ],
                    if (_isCourses)
                      _buildCourses(context, courses, batches)
                    else if (_isBatches)
                      _buildBatches(
                        context,
                        courses,
                        batches,
                        sessions,
                        attendance,
                      )
                    else
                      _buildTimetable(context, sessions),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCourses(
    BuildContext context,
    List<LocalCourse> courses,
    List<LocalBatch> batches,
  ) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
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
        _SkilloraCard(
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: skilloraNavy,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.bar_chart_rounded,
                  color: Colors.white,
                  size: 24,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Enrollment Summary',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: isDark ? Colors.white : skilloraNavy,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        _SummaryMetric(
                          value: '${courses.length}',
                          label: 'Courses',
                        ),
                        _SummaryDivider(isDark: isDark),
                        _SummaryMetric(
                          value: '${batches.length}',
                          label: 'Batches',
                        ),
                        _SummaryDivider(isDark: isDark),
                        const _SummaryMetric(
                          value: 'Not tracked',
                          label: 'Progress',
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: TextField(
                key: const ValueKey('student-course-search'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded),
                  hintText: 'Search course, code, or batch',
                  filled: true,
                  fillColor: isDark ? const Color(0xFF141E2E) : Colors.white,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 11,
                  ),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(
                      color: isDark
                          ? const Color(0xFF283548)
                          : const Color(0xFFDCE6F7),
                    ),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(
                      color: isDark
                          ? const Color(0xFF283548)
                          : const Color(0xFFDCE6F7),
                    ),
                  ),
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          key: const ValueKey('student-course-clear-search'),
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
            ),
            const SizedBox(width: 8),
            Material(
              color: isDark ? const Color(0xFF1E2D45) : const Color(0xFFEAF1FF),
              borderRadius: BorderRadius.circular(12),
              child: InkWell(
                key: const ValueKey('student-course-clear-filters'),
                borderRadius: BorderRadius.circular(12),
                onTap: _clearAcademicFilters,
                child: SizedBox(
                  width: 44,
                  height: 44,
                  child: Icon(
                    _courseFilter.isNotEmpty ||
                            _searchController.text.isNotEmpty
                        ? Icons.filter_alt_off_rounded
                        : Icons.filter_alt_rounded,
                    color: isDark ? skilloraGold : skilloraBlue,
                    size: 21,
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Text(
          'Category',
          style: Theme.of(context).textTheme.labelLarge?.copyWith(
            color: isDark ? Colors.white : skilloraNavy,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 6),
        _ChoiceChips(
          selected: _courseFilter,
          options: [
            ('', 'All Categories'),
            ...categories.map((category) => (category, category)),
          ],
          onSelected: (value) => setState(() => _courseFilter = value),
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(child: _AccentTitle(title: 'Enrolled Courses')),
            TextButton.icon(
              onPressed: _clearAcademicFilters,
              iconAlignment: IconAlignment.end,
              icon: const Icon(Icons.arrow_forward_rounded, size: 16),
              label: Text(
                'See All (${matchingCourses.length})',
                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
              ),
            ),
          ],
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
            final activeBatchId =
                courseBatches.any((batch) => batch.id == _selectedBatch)
                ? _selectedBatch
                : courseBatches.firstOrNull?.id ?? '';
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _SkilloraCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              width: 44,
                              height: 44,
                              decoration: BoxDecoration(
                                color: skilloraBlue,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Icon(
                                Icons.menu_book_rounded,
                                color: Colors.white,
                                size: 22,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    course.name,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleMedium
                                        ?.copyWith(
                                          fontWeight: FontWeight.w800,
                                          color: isDark
                                              ? Colors.white
                                              : skilloraNavy,
                                        ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${course.code} · ${course.category} · Enrolled',
                                    style: Theme.of(context).textTheme.bodySmall,
                                  ),
                                ],
                              ),
                            ),
                            Icon(
                              Icons.chevron_right_rounded,
                              color: isDark
                                  ? Colors.white70
                                  : const Color(0xFF64728C),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            const Expanded(
                              child: _Fact(
                                label: 'Duration',
                                value: 'Not provided',
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _Fact(
                                label: 'Batches',
                                value: '${courseBatches.length}',
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Expanded(
                              child: _Fact(
                                label: 'Progress',
                                value: 'Not tracked',
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  const _AccentTitle(
                    title: 'Your Batches',
                    subtitle: 'Select an enrolled batch to view its content.',
                  ),
                  const SizedBox(height: 8),
                  _ChoiceChips(
                    selected: activeBatchId,
                    options: courseBatches
                        .map((batch) => (batch.id, batch.name))
                        .toList(),
                    onSelected: (value) =>
                        setState(() => _selectedBatch = value),
                  ),
                  const SizedBox(height: 12),
                  const _AccentTitle(title: 'Course Content'),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: _ContentTabButton(
                          label: 'Modules & Lessons',
                          icon: Icons.play_arrow_rounded,
                          selected: _contentTab == 'modules',
                          onTap: () => setState(() => _contentTab = 'modules'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _ContentTabButton(
                          label: 'Learning Resources',
                          icon: Icons.menu_book_outlined,
                          selected: _contentTab == 'resources',
                          onTap: () =>
                              setState(() => _contentTab = 'resources'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  _EmptyState(
                    icon: Icons.menu_book_outlined,
                    message: _contentTab == 'modules'
                        ? 'Course modules and lessons are not available in the Student learning records yet.'
                        : 'No Student-accessible learning resources are present for this course and batch in the local records.',
                  ),
                ],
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
    List<LocalClassSession> sessions,
    List<LocalAttendanceRecord> attendance,
  ) {
    final now = DateTime.now();
    final query = _searchController.text.trim().toLowerCase();

    String batchStatus(LocalBatch batch) {
      final bSessions = sessions.where((s) => s.batchId == batch.id).toList();
      if (bSessions.isEmpty) return 'active';
      final hasUpcoming = bSessions.any((s) => s.endsAt.isAfter(now));
      final hasPast = bSessions.any((s) => !s.endsAt.isAfter(now));
      if (!hasUpcoming && hasPast) return 'completed';
      final startsFarInFuture = bSessions.every(
        (s) => s.startsAt.isAfter(now.add(const Duration(days: 7))),
      );
      if (startsFarInFuture) return 'upcoming';
      return 'active';
    }

    final searchedBatches = batches.where((batch) {
      final course =
          courses.where((item) => item.id == batch.courseId).firstOrNull;
      final bSessions = sessions.where((s) => s.batchId == batch.id);
      final matchesQuery =
          query.isEmpty ||
          [
            batch.name,
            batch.code,
            course?.name ?? '',
            course?.code ?? '',
            ...bSessions.map((s) => s.teacher),
            ...bSessions.map((s) => s.subject),
          ].any((value) => value.toLowerCase().contains(query));
      return matchesQuery &&
          (_courseFilter.isEmpty || course?.name == _courseFilter);
    }).toList();

    final activeBatches =
        searchedBatches.where((b) => batchStatus(b) == 'active').toList();
    final upcomingBatches =
        searchedBatches.where((b) => batchStatus(b) == 'upcoming').toList();
    final completedBatches =
        searchedBatches.where((b) => batchStatus(b) == 'completed').toList();

    final detailBatch =
        batches.where((b) => b.id == _selectedBatch).firstOrNull ??
        searchedBatches.firstOrNull ??
        batches.firstOrNull;
    if (_viewingBatchDetails && detailBatch != null) {
      final detailCourse =
          courses.where((c) => c.id == detailBatch.courseId).firstOrNull;
      return _BatchDetailsView(
        batch: detailBatch,
        course: detailCourse,
        status: batchStatus(detailBatch),
        sessions: sessions.where((s) => s.batchId == detailBatch.id).toList()
          ..sort((a, b) => a.startsAt.compareTo(b.startsAt)),
        attendance:
            attendance.where((a) => a.batchName == detailBatch.name).toList(),
        onBack: () => setState(() => _viewingBatchDetails = false),
        onNavigate: widget.onNavigate,
      );
    }

    final visibleBatches = switch (_batchTab) {
      'upcoming' => upcomingBatches,
      'completed' => completedBatches,
      _ => activeBatches,
    };

    final upcomingSessions =
        sessions.where((s) => s.endsAt.isAfter(now)).toList()
          ..sort((a, b) => a.startsAt.compareTo(b.startsAt));
    final nextSession = upcomingSessions.firstOrNull;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: TextField(
                key: const ValueKey('student-batch-search'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded, size: 20),
                  hintText: 'Search course, batch or code...',
                  filled: true,
                  fillColor: Colors.white,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 10,
                  ),
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          key: const ValueKey('student-batch-clear-search'),
                          tooltip: 'Clear search',
                          onPressed: () {
                            _searchController.clear();
                            setState(() {});
                          },
                          icon: const Icon(Icons.close_rounded, size: 18),
                        ),
                ),
                onChanged: (_) => setState(() {}),
              ),
            ),
            const SizedBox(width: 8),
            Material(
              color: skilloraNavy,
              borderRadius: BorderRadius.circular(12),
              child: InkWell(
                key: const ValueKey('student-batch-clear-filters'),
                borderRadius: BorderRadius.circular(12),
                onTap: () => _showBatchCourseFilterSheet(context, courses),
                child: SizedBox(
                  width: 44,
                  height: 44,
                  child: Icon(
                    _courseFilter.isNotEmpty
                        ? Icons.filter_alt_rounded
                        : Icons.tune_rounded,
                    color: _courseFilter.isNotEmpty
                        ? skilloraGold
                        : Colors.white,
                    size: 20,
                  ),
                ),
              ),
            ),
          ],
        ),
        if (_courseFilter.isNotEmpty) ...[
          const SizedBox(height: 8),
          Row(
            children: [
              Chip(
                label: Text(_courseFilter),
                deleteIcon: const Icon(Icons.close_rounded, size: 16),
                onDeleted: () => setState(() => _courseFilter = ''),
              ),
            ],
          ),
        ],
        const SizedBox(height: 10),
        Row(
          children: [
            _BatchTabButton(
              label: 'Active',
              count: activeBatches.length,
              selected: _batchTab == 'active',
              onTap: () => setState(() => _batchTab = 'active'),
            ),
            const SizedBox(width: 8),
            _BatchTabButton(
              label: 'Upcoming',
              count: upcomingBatches.length,
              selected: _batchTab == 'upcoming',
              onTap: () => setState(() => _batchTab = 'upcoming'),
            ),
            const SizedBox(width: 8),
            _BatchTabButton(
              label: 'Completed',
              count: completedBatches.length,
              selected: _batchTab == 'completed',
              onTap: () => setState(() => _batchTab = 'completed'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (nextSession != null && _batchTab != 'completed') ...[
          _NextUpcomingClassHighlight(
            session: nextSession,
            batchCode: batches
                .where((b) => b.id == nextSession.batchId)
                .firstOrNull
                ?.code,
            onViewDetails: () {
              setState(() {
                _selectedBatch = nextSession.batchId;
                _viewingBatchDetails = true;
              });
            },
          ),
          const SizedBox(height: 12),
        ],
        if (visibleBatches.isEmpty)
          _EmptyState(
            icon: Icons.groups_2_outlined,
            message: batches.isEmpty
                ? 'No enrolled batches are linked to your Student account yet.'
                : 'No $_batchTab batches match your current search or filter.',
          )
        else
          for (final batch in visibleBatches) ...[
            _BatchCard(
              batch: batch,
              course:
                  courses.where((c) => c.id == batch.courseId).firstOrNull,
              status: batchStatus(batch),
              sessions: sessions.where((s) => s.batchId == batch.id).toList()
                ..sort((a, b) => a.startsAt.compareTo(b.startsAt)),
              attendance:
                  attendance.where((a) => a.batchName == batch.name).toList(),
              onViewDetails: () => setState(() {
                _selectedBatch = batch.id;
                _viewingBatchDetails = true;
              }),
              onOpenSchedule: () => widget.onNavigate('my-timetable'),
            ),
            const SizedBox(height: 10),
          ],
        const SizedBox(height: 4),
        const _InfoNote(
          text: 'No batch roster or other Students’ information is shown.',
        ),
      ],
    );
  }

  Future<void> _showBatchCourseFilterSheet(
    BuildContext context,
    List<LocalCourse> courses,
  ) async {
    await showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      builder: (sheetContext) => Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Filter by Course',
              style: Theme.of(sheetContext).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w800,
                color: skilloraNavy,
              ),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                ChoiceChip(
                  label: const Text('All Courses'),
                  selected: _courseFilter.isEmpty,
                  onSelected: (_) {
                    setState(() => _courseFilter = '');
                    Navigator.pop(sheetContext);
                  },
                ),
                for (final course in courses)
                  ChoiceChip(
                    label: Text(course.name),
                    selected: _courseFilter == course.name,
                    onSelected: (_) {
                      setState(() => _courseFilter = course.name);
                      Navigator.pop(sheetContext);
                    },
                  ),
              ],
            ),
          ],
        ),
      ),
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
    final isDark = Theme.of(context).brightness == Brightness.dark;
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

    const royalBlue = Color(0xFF0A4DA6);
    final hasActiveFilters =
        _searchController.text.isNotEmpty ||
        _selectedTimetableCourse.isNotEmpty ||
        _selectedTimetableBatch.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SkilloraCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _AccentTitle(
                title: 'My Timetable',
                titleKey: ValueKey('student-${widget.moduleId}-title'),
                subtitle: 'Classes scheduled for your enrolled batches.',
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF1A2538)
                      : const Color(0xFFF7FAFF),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF283548)
                        : const Color(0xFFDCE6F7),
                  ),
                ),
                child: Row(
                  children: [
                    _TimetableCircleNavButton(
                      key: const ValueKey('timetable-previous'),
                      tooltip: _timetableView == 'week'
                          ? 'Previous week'
                          : 'Previous day',
                      icon: Icons.chevron_left_rounded,
                      onPressed: () => _shiftDate(-1),
                    ),
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        child: Column(
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  Icons.calendar_today_rounded,
                                  size: 13,
                                  color: isDark ? Colors.white : skilloraNavy,
                                ),
                                const SizedBox(width: 5),
                                Flexible(
                                  child: Text(
                                    _dateLabel(context),
                                    key: const ValueKey('timetable-date-label'),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    textAlign: TextAlign.center,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleSmall
                                        ?.copyWith(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w800,
                                          color: isDark
                                              ? Colors.white
                                              : skilloraNavy,
                                        ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              _timetableView == 'week'
                                  ? 'Weekly Schedule'
                                  : 'Daily Schedule',
                              style: Theme.of(context).textTheme.bodySmall
                                  ?.copyWith(fontSize: 11),
                            ),
                          ],
                        ),
                      ),
                    ),
                    _TimetableCircleNavButton(
                      key: const ValueKey('timetable-next'),
                      tooltip: _timetableView == 'week'
                          ? 'Next week'
                          : 'Next day',
                      icon: Icons.chevron_right_rounded,
                      onPressed: () => _shiftDate(1),
                    ),
                    Container(
                      width: 1,
                      height: 26,
                      margin: const EdgeInsets.symmetric(horizontal: 7),
                      color: isDark
                          ? const Color(0xFF2E3C54)
                          : const Color(0xFFDCE6F7),
                    ),
                    FilledButton.icon(
                      onPressed: () => setState(
                        () => _date = DateUtils.dateOnly(DateTime.now()),
                      ),
                      style: FilledButton.styleFrom(
                        backgroundColor: royalBlue,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 11,
                          vertical: 7,
                        ),
                        minimumSize: const Size(0, 34),
                        shape: const StadiumBorder(),
                      ),
                      icon: const Icon(Icons.calendar_today_rounded, size: 13),
                      label: const Text(
                        'Today',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _DayWeekSegmentedToggle(
                selected: _timetableView,
                onSelected: (value) => setState(() => _timetableView = value),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      key: const ValueKey('student-timetable-search'),
                      controller: _searchController,
                      textInputAction: TextInputAction.search,
                      decoration: InputDecoration(
                        prefixIcon: const Icon(Icons.search_rounded, size: 20),
                        hintText: 'Search subject, batch, or teacher',
                        filled: true,
                        fillColor: isDark
                            ? const Color(0xFF1A2538)
                            : Colors.white,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 10,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24),
                          borderSide: BorderSide(
                            color: isDark
                                ? const Color(0xFF283548)
                                : const Color(0xFFD6E2F5),
                          ),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24),
                          borderSide: BorderSide(
                            color: isDark
                                ? const Color(0xFF283548)
                                : const Color(0xFFD6E2F5),
                          ),
                        ),
                        suffixIcon: _searchController.text.isEmpty
                            ? null
                            : IconButton(
                                tooltip: 'Clear search',
                                onPressed: () {
                                  _searchController.clear();
                                  setState(() {});
                                },
                                icon: const Icon(Icons.close_rounded, size: 18),
                              ),
                      ),
                      onChanged: (_) => setState(() {}),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Material(
                    color: hasActiveFilters
                        ? royalBlue
                        : isDark
                        ? const Color(0xFF1E2D45)
                        : const Color(0xFFEAF1FF),
                    shape: const CircleBorder(),
                    child: InkWell(
                      key: const ValueKey('student-timetable-clear-filters'),
                      customBorder: const CircleBorder(),
                      onTap: _clearTimetableFilters,
                      child: SizedBox(
                        width: 42,
                        height: 42,
                        child: Icon(
                          Icons.tune_rounded,
                          size: 20,
                          color: hasActiveFilters
                              ? Colors.white
                              : isDark
                              ? skilloraGold
                              : royalBlue,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              _SmallBarLabel(label: 'Course', isDark: isDark),
              const SizedBox(height: 7),
              _TimetableIconChips(
                selected: _selectedTimetableCourse,
                options: [
                  ('', 'All Courses', Icons.menu_book_rounded),
                  ...courses.map(
                    (course) => (
                      course,
                      course,
                      Icons.calculate_outlined,
                    ),
                  ),
                ],
                onSelected: (value) => setState(() {
                  _selectedTimetableCourse = value;
                  _selectedTimetableBatch = '';
                }),
              ),
              const SizedBox(height: 12),
              _SmallBarLabel(label: 'Batch', isDark: isDark),
              const SizedBox(height: 7),
              _TimetableIconChips(
                selected: _selectedTimetableBatch,
                options: [
                  ('', 'All Batches', Icons.groups_rounded),
                  ...batches.map(
                    (batch) => (batch, batch, Icons.school_rounded),
                  ),
                ],
                onSelected: (value) =>
                    setState(() => _selectedTimetableBatch = value),
              ),
              const SizedBox(height: 12),
              Divider(
                height: 1,
                color: isDark
                    ? const Color(0xFF283548)
                    : const Color(0xFFE6ECF7),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Icon(
                    Icons.visibility_outlined,
                    size: 16,
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(
                      'Showing ${sessions.length} scheduled ${sessions.length == 1 ? 'class' : 'classes'}',
                      key: const ValueKey('timetable-result-count'),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                ],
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
          ...sessions.map(
            (session) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _SessionCard(
                session: session,
                onTap: () => showModalBottomSheet<void>(
                  context: context,
                  isScrollControlled: true,
                  useSafeArea: true,
                  builder: (context) => _SessionDetails(session: session),
                ),
              ),
            ),
          ),
        const SizedBox(height: 4),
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

class _TopWaveStrip extends StatelessWidget {
  const _TopWaveStrip();

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 18,
    width: double.infinity,
    child: CustomPaint(painter: _TopWavePainter()),
  );
}

class _TopWavePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final navy = Path()
      ..lineTo(size.width, 0)
      ..lineTo(size.width, 6)
      ..quadraticBezierTo(size.width * .68, 16, size.width * .32, 6)
      ..quadraticBezierTo(size.width * .12, 1, 0, 10)
      ..close();
    canvas.drawPath(navy, Paint()..color = skilloraNavy);

    final gold = Path()
      ..moveTo(0, 10)
      ..quadraticBezierTo(size.width * .12, 1, size.width * .32, 6)
      ..quadraticBezierTo(size.width * .68, 16, size.width, 6);
    canvas.drawPath(
      gold,
      Paint()
        ..color = skilloraGold
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.6,
    );
  }

  @override
  bool shouldRepaint(covariant _TopWavePainter oldDelegate) => false;
}

class _TimetableCircleNavButton extends StatelessWidget {
  const _TimetableCircleNavButton({
    super.key,
    required this.tooltip,
    required this.icon,
    required this.onPressed,
  });

  final String tooltip;
  final IconData icon;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Tooltip(
      message: tooltip,
      child: Material(
        color: isDark ? const Color(0xFF1E2D45) : const Color(0xFFEAF1FF),
        shape: const CircleBorder(),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onPressed,
          child: SizedBox(
            width: 32,
            height: 32,
            child: Icon(
              icon,
              size: 19,
              color: isDark ? Colors.white : skilloraNavy,
            ),
          ),
        ),
      ),
    );
  }
}

class _DayWeekSegmentedToggle extends StatelessWidget {
  const _DayWeekSegmentedToggle({
    required this.selected,
    required this.onSelected,
  });

  final String selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    const royalBlue = Color(0xFF0A4DA6);
    Widget segment(String value, String label, IconData icon) {
      final isSelected = selected == value;
      return Material(
        color: isSelected ? royalBlue : Colors.transparent,
        borderRadius: BorderRadius.circular(24),
        child: InkWell(
          borderRadius: BorderRadius.circular(24),
          onTap: () => onSelected(value),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  icon,
                  size: 15,
                  color: isSelected
                      ? Colors.white
                      : isDark
                      ? Colors.white70
                      : skilloraNavy,
                ),
                const SizedBox(width: 7),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: isSelected
                        ? Colors.white
                        : isDark
                        ? Colors.white70
                        : skilloraNavy,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1A2538) : const Color(0xFFF5F8FE),
        borderRadius: BorderRadius.circular(26),
        border: Border.all(
          color: isDark ? const Color(0xFF283548) : const Color(0xFFD6E2F5),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          segment('day', 'Day', Icons.calendar_today_rounded),
          segment('week', 'Week', Icons.calendar_month_rounded),
        ],
      ),
    );
  }
}

class _SmallBarLabel extends StatelessWidget {
  const _SmallBarLabel({required this.label, required this.isDark});

  final String label;
  final bool isDark;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Container(
        width: 3,
        height: 14,
        decoration: BoxDecoration(
          color: isDark ? skilloraGold : const Color(0xFF0A4DA6),
          borderRadius: BorderRadius.circular(2),
        ),
      ),
      const SizedBox(width: 7),
      Text(
        label,
        style: Theme.of(context).textTheme.labelLarge?.copyWith(
          fontSize: 13,
          fontWeight: FontWeight.w800,
          color: isDark ? Colors.white : skilloraNavy,
        ),
      ),
    ],
  );
}

class _TimetableIconChips extends StatelessWidget {
  const _TimetableIconChips({
    required this.selected,
    required this.options,
    required this.onSelected,
  });

  final String selected;
  final List<(String, String, IconData)> options;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    const royalBlue = Color(0xFF0A4DA6);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final (index, option) in options.indexed) ...[
            if (index > 0) const SizedBox(width: 8),
            Builder(
              builder: (context) {
                final isSelected = selected == option.$1;
                return Material(
                  color: isSelected
                      ? royalBlue
                      : isDark
                      ? const Color(0xFF1A2538)
                      : Colors.white,
                  borderRadius: BorderRadius.circular(24),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(24),
                    onTap: () => onSelected(option.$1),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(
                          color: isSelected
                              ? royalBlue
                              : isDark
                              ? const Color(0xFF283548)
                              : const Color(0xFFD6E2F5),
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            option.$3,
                            size: 16,
                            color: isSelected
                                ? Colors.white
                                : isDark
                                ? Colors.white70
                                : skilloraNavy,
                          ),
                          const SizedBox(width: 7),
                          Text(
                            option.$2,
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: isSelected
                                  ? Colors.white
                                  : isDark
                                  ? Colors.white70
                                  : skilloraNavy,
                            ),
                          ),
                        ],
                      ),
                    ),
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

class _AccentTitle extends StatelessWidget {
  const _AccentTitle({
    required this.title,
    this.subtitle,
    this.titleKey,
  });

  final String title;
  final String? subtitle;
  final Key? titleKey;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              width: 3.5,
              height: 19,
              decoration: BoxDecoration(
                color: isDark ? skilloraGold : skilloraNavy,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                title,
                key: titleKey,
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontSize: 19,
                  fontWeight: FontWeight.w800,
                  color: isDark ? Colors.white : skilloraNavy,
                ),
              ),
            ),
          ],
        ),
        if (subtitle != null) ...[
          const SizedBox(height: 3),
          Text(
            subtitle!,
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ],
    );
  }
}

class _SkilloraCard extends StatelessWidget {
  const _SkilloraCard({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF141E2E) : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isDark ? const Color(0xFF283548) : const Color(0xFFE1E9F7),
        ),
        boxShadow: isDark
            ? null
            : const [
                BoxShadow(
                  color: Color(0x0D061B4A),
                  blurRadius: 12,
                  offset: Offset(0, 4),
                ),
              ],
      ),
      child: child,
    );
  }
}

class _SummaryMetric extends StatelessWidget {
  const _SummaryMetric({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w800,
              color: isDark ? Colors.white : skilloraNavy,
            ),
          ),
          const SizedBox(height: 2),
          Text(label, style: Theme.of(context).textTheme.bodySmall),
        ],
      ),
    );
  }
}

class _SummaryDivider extends StatelessWidget {
  const _SummaryDivider({required this.isDark});

  final bool isDark;

  @override
  Widget build(BuildContext context) => Container(
    width: 1,
    height: 28,
    margin: const EdgeInsets.symmetric(horizontal: 8),
    color: isDark ? const Color(0xFF283548) : const Color(0xFFE2E8F0),
  );
}

class _ContentTabButton extends StatelessWidget {
  const _ContentTabButton({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Material(
      color: selected
          ? skilloraNavy
          : isDark
          ? const Color(0xFF141E2E)
          : Colors.white,
      borderRadius: BorderRadius.circular(24),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            border: Border.all(
              color: selected
                  ? skilloraNavy
                  : isDark
                  ? const Color(0xFF283548)
                  : const Color(0xFFD6E2F5),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: selected
                    ? Colors.white
                    : isDark
                    ? Colors.white70
                    : skilloraNavy,
              ),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: selected
                        ? Colors.white
                        : isDark
                        ? Colors.white70
                        : skilloraNavy,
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
    final isDark = Theme.of(context).brightness == Brightness.dark;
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
                  showCheckmark: false,
                  onSelected: (_) => onSelected(option.$1),
                  selectedColor: skilloraNavy,
                  backgroundColor: isDark
                      ? const Color(0xFF141E2E)
                      : Colors.white,
                  shape: StadiumBorder(
                    side: BorderSide(
                      color: isSelected
                          ? skilloraNavy
                          : isDark
                          ? const Color(0xFF283548)
                          : const Color(0xFFD6E2F5),
                    ),
                  ),
                  labelStyle: TextStyle(
                    color: isSelected
                        ? Colors.white
                        : isDark
                        ? Colors.white70
                        : skilloraNavy,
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
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1A2538) : const Color(0xFFF3F6FC),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 2),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
              fontWeight: FontWeight.w700,
              color: isDark ? Colors.white : skilloraNavy,
            ),
          ),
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
    final isDark = Theme.of(context).brightness == Brightness.dark;
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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
    final dt = session.startsAt;
    final dayName = weekdays[dt.weekday - 1];
    final monthDay = '${months[dt.month - 1]} ${dt.day}';
    final timeRange =
        '${TimeOfDay.fromDateTime(session.startsAt).format(context)} – ${TimeOfDay.fromDateTime(session.endsAt).format(context)}';

    return _SkilloraCard(
      child: Semantics(
        button: true,
        label: '${session.subject}, $timeRange. View details',
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12),
          child: Row(
            children: [
              Container(
                width: 60,
                padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF1E2D45)
                      : const Color(0xFFEAF1FF),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  children: [
                    Text(
                      dayName,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: isDark ? Colors.white : skilloraNavy,
                      ),
                    ),
                    Text(
                      monthDay,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: isDark ? skilloraGold : skilloraBlue,
                      ),
                    ),
                    Text(
                      '${dt.year}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        fontSize: 10,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 7,
                          height: 7,
                          decoration: const BoxDecoration(
                            color: skilloraBlue,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            session.subject,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(
                                  fontWeight: FontWeight.w800,
                                  color: isDark ? Colors.white : skilloraNavy,
                                ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFDCFCE7),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: const Text(
                            'Scheduled',
                            style: TextStyle(
                              color: Color(0xFF166534),
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${session.courseName} · ${session.batchName}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Teacher: ${session.teacher}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ),
                        Flexible(
                          child: Text(
                            timeRange,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodySmall
                                ?.copyWith(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                ),
                          ),
                        ),
                        const SizedBox(width: 2),
                        Icon(
                          Icons.chevron_right_rounded,
                          size: 16,
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                      ],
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

class _BatchTabButton extends StatelessWidget {
  const _BatchTabButton({
    required this.label,
    required this.count,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    const royalBlue = Color(0xFF0A4DA6);
    return Expanded(
      child: InkWell(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(
                color: selected ? royalBlue : const Color(0xFFE2E8F0),
                width: selected ? 2.5 : 1,
              ),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                    color: selected ? skilloraNavy : const Color(0xFF64748B),
                  ),
                ),
              ),
              const SizedBox(width: 4),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: selected ? royalBlue : const Color(0xFFE2E8F0),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '$count',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: selected ? Colors.white : const Color(0xFF475569),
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

class _NextUpcomingClassHighlight extends StatelessWidget {
  const _NextUpcomingClassHighlight({
    required this.session,
    required this.batchCode,
    required this.onViewDetails,
  });

  final LocalClassSession session;
  final String? batchCode;
  final VoidCallback onViewDetails;

  @override
  Widget build(BuildContext context) {
    final loc = MaterialLocalizations.of(context);
    final timeStr =
        '${TimeOfDay.fromDateTime(session.startsAt).format(context)} – ${TimeOfDay.fromDateTime(session.endsAt).format(context)}';
    final dateStr = loc.formatMediumDate(session.startsAt);
    return Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF8E8),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFF3D58D), width: 1.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  'Next Upcoming Class',
                  style: TextStyle(
                    color: skilloraNavy,
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: skilloraNavy,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  'UPCOMING · $dateStr',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 5),
          Text(
            '${session.subject} (${batchCode ?? session.batchName})',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              color: skilloraNavy,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            '$timeStr · ${session.courseName}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Color(0xFF475569), fontSize: 11.5),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              const Icon(
                Icons.person_outline_rounded,
                size: 15,
                color: Color(0xFF475569),
              ),
              const SizedBox(width: 5),
              Expanded(
                child: Text(
                  session.teacher,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              InkWell(
                onTap: onViewDetails,
                child: const Text(
                  'View Details',
                  style: TextStyle(
                    color: Color(0xFF0A4DA6),
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _BatchCard extends StatelessWidget {
  const _BatchCard({
    required this.batch,
    required this.course,
    required this.status,
    required this.sessions,
    required this.attendance,
    required this.onViewDetails,
    required this.onOpenSchedule,
  });

  final LocalBatch batch;
  final LocalCourse? course;
  final String status;
  final List<LocalClassSession> sessions;
  final List<LocalAttendanceRecord> attendance;
  final VoidCallback onViewDetails;
  final VoidCallback onOpenSchedule;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final completedSessions =
        sessions.where((s) => !s.endsAt.isAfter(now)).length;
    final presentCount = attendance.where((a) => a.status == 'present').length;
    final pct = attendance.isEmpty
        ? null
        : (presentCount * 100 / attendance.length).round();
    final teachers = sessions
        .map((s) => s.teacher.trim())
        .where((t) => t.isNotEmpty)
        .toSet()
        .toList();
    final teacherName =
        teachers.isEmpty ? 'Assigned Faculty' : teachers.first;
    final scheduleSummary = _buildScheduleSummary(context, sessions);

    final (badgeLabel, badgeBg, badgeFg) = switch (status) {
      'upcoming' => (
        'UPCOMING',
        const Color(0xFFFEF3C7),
        const Color(0xFF92400E),
      ),
      'completed' => (
        'COMPLETED',
        const Color(0xFFE2E8F0),
        const Color(0xFF334155),
      ),
      _ => ('ACTIVE', const Color(0xFF16A34A), Colors.white),
    };

    return _SkilloraCard(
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
                      batch.name,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 1),
                    Text(
                      'Batch ${batch.code}',
                      style: const TextStyle(
                        color: Color(0xFF64748B),
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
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
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Text(
                  course?.name ?? 'Enrolled Course',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFF334155),
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const Icon(
                Icons.person_rounded,
                size: 14,
                color: Color(0xFF0A4DA6),
              ),
              const SizedBox(width: 4),
              Flexible(
                child: Text(
                  teacherName,
                  maxLines: 1,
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
          const SizedBox(height: 6),
          Row(
            children: [
              const Icon(
                Icons.calendar_today_rounded,
                size: 13,
                color: Color(0xFF64748B),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  scheduleSummary,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFF475569),
                    fontSize: 11.5,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              const Icon(
                Icons.menu_book_rounded,
                size: 13,
                color: Color(0xFF64748B),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  '${sessions.length} ${sessions.length == 1 ? 'Session' : 'Sessions'} · $completedSessions/${sessions.length} Completed · ${pct == null ? '—' : '$pct%'} Attendance',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFF475569),
                    fontSize: 11.5,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          const Divider(height: 1, color: Color(0xFFEEF2FA)),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Flexible(
                child: InkWell(
                  onTap: onViewDetails,
                  child: const Text(
                    'View Details',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: Color(0xFF0A4DA6),
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: InkWell(
                  onTap: onOpenSchedule,
                  child: const Text(
                    'Attendance & Schedule',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: Color(0xFF0A4DA6),
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _buildScheduleSummary(
    BuildContext context,
    List<LocalClassSession> sessions,
  ) {
    if (sessions.isEmpty) return 'Schedule not assigned yet';
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    final uniqueDays =
        sessions.map((s) => days[s.startsAt.weekday - 1]).toSet().join(', ');
    final first = sessions.first;
    final time =
        '${TimeOfDay.fromDateTime(first.startsAt).format(context)} – ${TimeOfDay.fromDateTime(first.endsAt).format(context)}';
    return '$uniqueDays · $time';
  }
}

class _BatchDetailsView extends StatelessWidget {
  const _BatchDetailsView({
    required this.batch,
    required this.course,
    required this.status,
    required this.sessions,
    required this.attendance,
    required this.onBack,
    required this.onNavigate,
  });

  final LocalBatch batch;
  final LocalCourse? course;
  final String status;
  final List<LocalClassSession> sessions;
  final List<LocalAttendanceRecord> attendance;
  final VoidCallback onBack;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final completed = sessions.where((s) => !s.endsAt.isAfter(now)).length;
    final nextSession =
        sessions.where((s) => s.endsAt.isAfter(now)).firstOrNull;
    final todaySession = sessions
        .where((s) => DateUtils.isSameDay(s.startsAt, now))
        .firstOrNull;
    final present = attendance.where((a) => a.status == 'present').length;
    final pct = attendance.isEmpty
        ? null
        : (present * 100 / attendance.length).round();
    final teacherName = sessions
            .map((s) => s.teacher.trim())
            .where((t) => t.isNotEmpty)
            .firstOrNull ??
        'Assigned Faculty';
    final initials = teacherName
        .split(RegExp(r'\s+'))
        .take(2)
        .map((p) => p.isEmpty ? '' : p[0].toUpperCase())
        .join();
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    final scheduleDays = sessions.isEmpty
        ? 'No Sessions'
        : sessions.map((s) => weekdays[s.startsAt.weekday - 1]).toSet().join(', ');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            IconButton(
              onPressed: onBack,
              icon: const Icon(Icons.arrow_back_rounded, color: skilloraNavy),
              tooltip: 'Back to My Batches',
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Batch Details',
                    style: TextStyle(
                      color: skilloraNavy,
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    batch.code,
                    style: const TextStyle(
                      color: Color(0xFF64748B),
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFF0A2E72), skilloraNavy],
            ),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: skilloraGold.withValues(alpha: 0.6),
              width: 1.3,
            ),
          ),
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
                          batch.name,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          course?.name ?? 'Enrolled Course',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 9,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFF16A34A),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      status.toUpperCase(),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  CircleAvatar(
                    radius: 19,
                    backgroundColor: Colors.white,
                    foregroundColor: skilloraNavy,
                    child: Text(
                      initials,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          teacherName,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          'Faculty · ${course?.code ?? batch.code}',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.8),
                            fontSize: 11.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: _BatchStatBox(
                label: 'Attendance',
                value: pct == null ? '—' : '$pct%',
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _BatchStatBox(
                label: 'Classes',
                value: '$completed / ${sessions.length} Done',
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _BatchStatBox(
                label: 'Next Class',
                value: nextSession == null
                    ? 'None'
                    : TimeOfDay.fromDateTime(
                        nextSession.startsAt,
                      ).format(context),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFFFFF8E8),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFF3D58D)),
          ),
          child: Row(
            children: [
              const Icon(
                Icons.calendar_today_rounded,
                size: 18,
                color: Color(0xFFB45309),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      todaySession != null
                          ? "Today's Session"
                          : 'Next Scheduled Session',
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      (todaySession ?? nextSession) == null
                          ? 'No upcoming sessions scheduled for this batch.'
                          : '${(todaySession ?? nextSession)!.subject} (${TimeOfDay.fromDateTime((todaySession ?? nextSession)!.startsAt).format(context)} – ${TimeOfDay.fromDateTime((todaySession ?? nextSession)!.endsAt).format(context)}) · ${(todaySession ?? nextSession)!.teacher}',
                      style: const TextStyle(
                        color: Color(0xFF475569),
                        fontSize: 11.5,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        _SkilloraCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Weekly Schedule ($scheduleDays)',
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 10),
              if (sessions.isEmpty)
                const Text(
                  'No sessions scheduled for this batch yet.',
                  style: TextStyle(color: Color(0xFF64748B), fontSize: 12),
                )
              else
                for (final s in sessions.take(5))
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(
                          width: 34,
                          child: Text(
                            weekdays[s.startsAt.weekday - 1],
                            style: const TextStyle(
                              color: skilloraNavy,
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        Container(
                          width: 8,
                          height: 8,
                          margin: const EdgeInsets.only(top: 4, right: 8),
                          decoration: const BoxDecoration(
                            color: Color(0xFF0A4DA6),
                            shape: BoxShape.circle,
                          ),
                        ),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${TimeOfDay.fromDateTime(s.startsAt).format(context)} – ${TimeOfDay.fromDateTime(s.endsAt).format(context)} · ${s.teacher}',
                                style: const TextStyle(
                                  color: skilloraNavy,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                s.subject,
                                style: const TextStyle(
                                  color: Color(0xFF64748B),
                                  fontSize: 11.5,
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
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () => onNavigate('my-attendance'),
                child: _SkilloraCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(
                            Icons.calendar_month_rounded,
                            size: 18,
                            color: Color(0xFF0A4DA6),
                          ),
                          const SizedBox(width: 6),
                          const Expanded(
                            child: Text(
                              'Attendance History',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: skilloraNavy,
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      LinearProgressIndicator(
                        value: (pct ?? 0) / 100.0,
                        minHeight: 6,
                        borderRadius: BorderRadius.circular(4),
                        backgroundColor: const Color(0xFFE2E8F0),
                        color: const Color(0xFF0A4DA6),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        pct == null ? 'No marks yet' : '$pct% recorded',
                        style: const TextStyle(
                          color: Color(0xFF475569),
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () => onNavigate('study-materials'),
                child: const _SkilloraCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            Icons.description_outlined,
                            size: 18,
                            color: Color(0xFF0A4DA6),
                          ),
                          SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              'Syllabus & Material',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: skilloraNavy,
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                      SizedBox(height: 10),
                      Text(
                        'View notes & files →',
                        style: TextStyle(
                          color: Color(0xFF0A4DA6),
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          height: 46,
          child: FilledButton(
            onPressed: () => onNavigate('my-timetable'),
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFF0A4DA6),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: const Text(
              'View Full Timetable',
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    );
  }
}

class _BatchStatBox extends StatelessWidget {
  const _BatchStatBox({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: const Color(0xFFE1E9F7)),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(color: Color(0xFF64748B), fontSize: 11),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            color: skilloraNavy,
            fontSize: 13.5,
            fontWeight: FontWeight.w800,
          ),
        ),
      ],
    ),
  );
}
