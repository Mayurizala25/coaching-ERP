import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sqflite/sqflite.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';
import '../../shared/ui/skillora_brand.dart';
import '../auth/auth_session_provider.dart';
import '../auth/local_login_service.dart';
import 'package:url_launcher/url_launcher.dart';

import 'teacher_demo_store.dart';
import '../../shared/services/local_pdf_service.dart';

class TeacherAttendanceScreen extends ConsumerStatefulWidget {
  const TeacherAttendanceScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherAttendanceScreen> createState() =>
      _TeacherAttendanceScreenState();
}

class _TeacherAttendanceScreenState
    extends ConsumerState<TeacherAttendanceScreen> {
  final _searchController = TextEditingController();
  String _courseFilter = '';
  String _batchFilter = '';
  String _monthFilter = '';
  String _selectedSessionId = '';
  final Map<String, TeacherAttendanceStatus> _draft = {};
  String _error = '';
  String _notice = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(teacherOperationsDataProvider)
        .when(
          data: (data) => ref
              .watch(teacherSelfAttendanceProvider)
              .when(
                data: (selfAttendance) =>
                    _buildAttendance(context, data, selfAttendance),
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (error, _) => Center(
                  child: Text('Unable to load Teacher attendance: $error'),
                ),
              ),
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) => Center(
            child: Text('Unable to load assigned attendance data: $error'),
          ),
        );
  }

  Widget _buildAttendance(
    BuildContext context,
    LocalTeacherOperationsData data,
    List<LocalTeacherSelfAttendance> selfAttendance,
  ) {
    final marks = {
      for (final entry in data.attendance.entries)
        entry.key: {
          for (final mark in entry.value.entries)
            mark.key: TeacherAttendanceStatus.values.byName(mark.value),
        },
    };
    final sessions = _filteredSessions(data);
    final selectedSession =
        sessions
            .where((session) => session.id == _selectedSessionId)
            .firstOrNull ??
        (sessions.isEmpty ? null : sessions.first);
    final selectedLearners = selectedSession == null
        ? const <LocalTeacherLearner>[]
        : data.learners
              .where((learner) => learner.batchId == selectedSession.batchId)
              .toList();
    final allMarks = marks.values.expand((entry) => entry.values);
    final presentCount = allMarks
        .where((status) => status == TeacherAttendanceStatus.present)
        .length;
    final absentCount = allMarks
        .where((status) => status == TeacherAttendanceStatus.absent)
        .length;
    final today = DateUtils.dateOnly(DateTime.now());
    final todayKey =
        '${today.year}-${today.month.toString().padLeft(2, '0')}-${today.day.toString().padLeft(2, '0')}';
    final todayMark = selfAttendance
        .where((item) => item.date == todayKey)
        .firstOrNull;

    return _TeacherPage(
      breadcrumb: 'Teacher  /  Attendance',
      title: 'Attendance',
      titleKey: const ValueKey('teacher-attendance-title'),
      subtitle: 'Mark attendance for existing sessions in assigned batches.',
      activeModule: 'attendance',
      onNavigate: widget.onNavigate,
      notice:
          'Assigned-batch sessions only · Present/Absent marks · saved on this device',
      children: [
        _Panel(
          title: 'My attendance',
          subtitle: _formatDate(context, today),
          child: todayMark == null
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const _StatusBadge(
                          label: 'Not marked',
                          color: Color(0xFF8A5B10),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Record your attendance for today.',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: FilledButton.icon(
                            key: const ValueKey(
                              'teacher-self-attendance-present',
                            ),
                            onPressed: () =>
                                _saveSelfAttendance(todayKey, 'present'),
                            icon: const Icon(Icons.check_circle_outline),
                            label: const Text('Present'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: OutlinedButton.icon(
                            key: const ValueKey(
                              'teacher-self-attendance-absent',
                            ),
                            onPressed: () =>
                                _saveSelfAttendance(todayKey, 'absent'),
                            icon: const Icon(Icons.cancel_outlined),
                            label: const Text('Absent'),
                          ),
                        ),
                      ],
                    ),
                  ],
                )
              : Row(
                  children: [
                    _StatusBadge(
                      label: todayMark.status == 'present'
                          ? 'Present'
                          : 'Absent',
                      color: todayMark.status == 'present'
                          ? const Color(0xFF16845B)
                          : const Color(0xFFD64B55),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Recorded ${_formatMarkedAt(context, todayMark.markedAt)}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ),
                  ],
                ),
        ),
        const SizedBox(height: 12),
        _Panel(
          title: 'My attendance history',
          subtitle: '${selfAttendance.length} locally recorded days',
          child: selfAttendance.isEmpty
              ? const _EmptyState(
                  title: 'No attendance history',
                  message: 'Daily Teacher attendance marks will appear here.',
                  icon: Icons.history,
                )
              : ExpansionTile(
                  tilePadding: EdgeInsets.zero,
                  childrenPadding: EdgeInsets.zero,
                  title: const Text('View attendance history'),
                  subtitle: Text(
                    'Latest: ${_formatDate(context, DateTime.tryParse('${selfAttendance.first.date}T00:00:00') ?? today)}',
                  ),
                  children: [
                    for (
                      var index = 0;
                      index < selfAttendance.length;
                      index++
                    ) ...[
                      if (index > 0) const Divider(height: 1),
                      _SelfAttendanceHistoryRow(
                        status: selfAttendance[index].status,
                        date: _formatDate(
                          context,
                          DateTime.tryParse(
                                '${selfAttendance[index].date}T00:00:00',
                              ) ??
                              today,
                        ),
                        time: _formatMarkedAt(
                          context,
                          selfAttendance[index].markedAt,
                        ),
                      ),
                    ],
                  ],
                ),
        ),
        const SizedBox(height: 12),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 2),
          child: Text(
            'Learner attendance overview',
            style: Theme.of(context).textTheme.titleMedium,
          ),
        ),
        const SizedBox(height: 6),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            _SummaryCard(
              label: 'Present',
              value: '$presentCount',
              detail: 'Marked present',
              icon: Icons.check_circle_rounded,
              color: const Color(0xFF16845B),
            ),
            _SummaryCard(
              label: 'Absent',
              value: '$absentCount',
              detail: 'Marked absent',
              icon: Icons.cancel_rounded,
              color: const Color(0xFFD64B55),
            ),
            _SummaryCard(
              label: 'Total',
              value: '${presentCount + absentCount}',
              detail: 'Recorded marks',
              icon: Icons.fact_check_rounded,
              color: Theme.of(context).colorScheme.primary,
            ),
          ],
        ),
        const SizedBox(height: 8),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          decoration: BoxDecoration(
            color: Theme.of(
              context,
            ).colorScheme.surfaceContainerHighest.withValues(alpha: 0.55),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Row(
            children: [
              Icon(
                Icons.groups_2_outlined,
                size: 17,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '${data.sessions.length} assigned sessions · ${data.learners.length} assigned learners',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        _Panel(
          title: 'Attendance marking',
          subtitle: 'Present/Absent for existing assigned-batch sessions',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('teacher-attendance-search'),
                controller: _searchController,
                onChanged: (_) => setState(() {
                  _selectedSessionId = '';
                  _resetDraft();
                }),
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded),
                  hintText: 'Search topic, batch, course, or date',
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          tooltip: 'Clear search',
                          onPressed: () => setState(() {
                            _searchController.clear();
                            _selectedSessionId = '';
                            _resetDraft();
                          }),
                          icon: const Icon(Icons.close_rounded),
                        ),
                ),
              ),
              const SizedBox(height: 10),
              _FilterGroup(
                title: 'Filter by assigned course',
                selected: _courseFilter,
                options: [
                  ('', 'All assigned courses'),
                  ...{
                    for (final batch in data.batches)
                      batch.courseId: batch.courseName,
                  }.entries.map((entry) => (entry.key, entry.value)),
                ],
                onSelected: (value) => setState(() {
                  _courseFilter = value;
                  _batchFilter = '';
                  _resetDraft();
                }),
              ),
              const SizedBox(height: 6),
              _FilterGroup(
                title: 'Filter by assigned batch',
                selected: _batchFilter,
                options: [
                  ('', 'All assigned batches'),
                  ...data.batches
                      .where(
                        (batch) =>
                            _courseFilter.isEmpty ||
                            batch.courseId == _courseFilter,
                      )
                      .map((batch) => (batch.id, batch.name)),
                ],
                onSelected: (value) => setState(() {
                  _batchFilter = value;
                  _resetDraft();
                }),
              ),
              const SizedBox(height: 6),
              _FilterGroup(
                title: 'Filter by month',
                selected: _monthFilter,
                options: [
                  ('', 'All months'),
                  ..._availableMonths(
                    data.sessions,
                  ).map((month) => (month, _monthLabel(context, month))),
                ],
                onSelected: (value) => setState(() {
                  _monthFilter = value;
                  _selectedSessionId = '';
                  _resetDraft();
                }),
              ),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '${sessions.length} matching session${sessions.length == 1 ? '' : 's'}',
                      key: const ValueKey('teacher-attendance-result-count'),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  TextButton.icon(
                    key: const ValueKey('teacher-attendance-clear-filters'),
                    onPressed: _clearFilters,
                    icon: const Icon(Icons.filter_alt_off_outlined, size: 16),
                    label: const Text('Reset'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (sessions.isEmpty)
                _EmptyState(
                  title: data.sessions.isEmpty
                      ? 'No existing attendance sessions'
                      : 'No matching sessions',
                  message: data.sessions.isEmpty
                      ? 'Attendance can be marked only for a session already created for an assigned batch.'
                      : 'Change the filters to find an existing session in your assigned batches.',
                  icon: Icons.fact_check_outlined,
                )
              else ...[
                Text(
                  'Existing session',
                  style: Theme.of(context).textTheme.labelLarge,
                ),
                const SizedBox(height: 6),
                _SessionSelector(
                  sessions: sessions,
                  selectedId: selectedSession?.id,
                  onSelected: (session) => setState(() {
                    _selectedSessionId = session.id;
                    _resetDraft();
                  }),
                ),
                if (selectedSession != null) ...[
                  const SizedBox(height: 10),
                  _SessionDetails(session: selectedSession),
                  const SizedBox(height: 6),
                  _RosterProgress(
                    learnerCount: selectedLearners.length,
                    markedCount: marks[selectedSession.id]?.length ?? 0,
                  ),
                  const SizedBox(height: 8),
                  if (selectedLearners.isEmpty)
                    const _EmptyState(
                      title: 'No assigned learners',
                      message:
                          'Attendance cannot be marked until the session has an assigned roster.',
                      icon: Icons.people_outline,
                    )
                  else
                    ...selectedLearners.map(
                      (learner) => _AttendanceMarkRow(
                        learner: learner.displayName,
                        course: learner.courseName,
                        batch: learner.batchName,
                        saved: marks[selectedSession.id]?[learner.id],
                        selected:
                            _draft[learner.id] ??
                            marks[selectedSession.id]?[learner.id],
                        onSelected: (status) => setState(() {
                          _draft[learner.id] = status;
                          _error = '';
                          _notice = '';
                        }),
                      ),
                    ),
                  if (_error.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    _InlineMessage(_error, isError: true),
                  ],
                  if (_notice.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    _InlineMessage(_notice),
                  ],
                  const SizedBox(height: 8),
                  FilledButton.icon(
                    key: const ValueKey('teacher-attendance-save'),
                    onPressed: selectedLearners.isEmpty
                        ? null
                        : () => _saveAttendance(
                            selectedSession,
                            marks,
                            data.learners,
                          ),
                    icon: const Icon(Icons.save_outlined),
                    label: const Text('Save attendance / corrections'),
                  ),
                ],
              ],
            ],
          ),
        ),
        const SizedBox(height: 12),
        _Panel(
          title: 'Attendance history',
          subtitle: 'Recorded marks from matching assigned-batch sessions',
          child: sessions.isEmpty
              ? _EmptyState(
                  title: data.sessions.isEmpty
                      ? 'No attendance history'
                      : 'No matching history',
                  message:
                      'Assigned-batch sessions appear here when available.',
                  icon: Icons.history,
                )
              : Column(
                  children: sessions.map((session) {
                    final sessionMarks =
                        marks[session.id]?.values ??
                        const <TeacherAttendanceStatus>[];
                    final present = sessionMarks
                        .where(
                          (status) => status == TeacherAttendanceStatus.present,
                        )
                        .length;
                    final absent = sessionMarks
                        .where(
                          (status) => status == TeacherAttendanceStatus.absent,
                        )
                        .length;
                    return _HistoryCard(
                      title: session.topic,
                      detail: '${session.batchName} · ${session.courseName}',
                      meta:
                          '${_formatDate(context, session.date)} · ${sessionMarks.length} marked · $present P / $absent A',
                    );
                  }).toList(),
                ),
        ),
        const SizedBox(height: 10),
        Text(
          'No session creation or export. Attendance is stored locally on this device and is not sent to a server.',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    );
  }

  List<LocalTeacherSession> _filteredSessions(LocalTeacherOperationsData data) {
    final query = _searchController.text.trim().toLowerCase();
    return data.sessions.where((session) {
      final searchable =
          '${session.topic} ${session.batchName} ${session.courseName} ${_dateKey(session.date)}'
              .toLowerCase();
      return (_courseFilter.isEmpty || session.courseId == _courseFilter) &&
          (_batchFilter.isEmpty || session.batchId == _batchFilter) &&
          (_monthFilter.isEmpty ||
              _dateKey(session.date).startsWith(_monthFilter)) &&
          searchable.contains(query);
    }).toList();
  }

  List<String> _availableMonths(List<LocalTeacherSession> sessions) {
    final months =
        sessions
            .map((session) {
              final date = session.date;
              return '${date.year}-${date.month.toString().padLeft(2, '0')}';
            })
            .toSet()
            .toList()
          ..sort((left, right) => right.compareTo(left));
    return months;
  }

  Future<void> _saveAttendance(
    LocalTeacherSession session,
    Map<String, Map<String, TeacherAttendanceStatus>> savedMarks,
    List<LocalTeacherLearner> allLearners,
  ) {
    final current = savedMarks[session.id] ?? const {};
    final completeMarks = <String, TeacherAttendanceStatus>{};
    final learners = allLearners
        .where((learner) => learner.batchId == session.batchId)
        .toList();
    for (final learner in learners) {
      final status = _draft[learner.id] ?? current[learner.id];
      if (status == null) {
        setState(() {
          _error = 'Choose Present or Absent for every learner before saving.';
          _notice = '';
        });
        return Future.value();
      }
      completeMarks[learner.id] = status;
    }

    final activeSession = ref.read(authSessionProvider);
    if (activeSession?.role != LocalUserRole.teacher ||
        activeSession?.email != LocalLoginService.teacherEmail) {
      setState(() {
        _error = 'Only the signed-in assigned Teacher can save attendance.';
        _notice = '';
      });
      return Future.value();
    }

    return _persistAttendance(session, completeMarks);
  }

  Future<void> _persistAttendance(
    LocalTeacherSession session,
    Map<String, TeacherAttendanceStatus> marks,
  ) async {
    try {
      await ref
          .read(learningRepositoryProvider)
          .saveTeacherAttendance(
            teacherId: demoTeacherId,
            sessionId: session.id,
            marks: {
              for (final entry in marks.entries) entry.key: entry.value.name,
            },
          );
      if (!mounted) return;
      ref.invalidate(teacherOperationsDataProvider);
      ref.invalidate(teacherAttendanceDatabaseProvider);
      setState(() {
        _draft.clear();
        _error = '';
        _notice = 'Attendance saved on this device.';
      });
    } on ArgumentError catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.message.toString();
        _notice = '';
      });
    } on DatabaseException catch (error) {
      if (!mounted) return;
      setState(() {
        _error = 'Unable to save attendance: $error';
        _notice = '';
      });
    }
  }

  Future<void> _saveSelfAttendance(String date, String status) async {
    final activeSession = ref.read(authSessionProvider);
    if (activeSession?.role != LocalUserRole.teacher ||
        activeSession?.email != LocalLoginService.teacherEmail) {
      return;
    }
    try {
      await ref
          .read(learningRepositoryProvider)
          .saveTeacherSelfAttendance(
            teacherId: demoTeacherId,
            date: date,
            status: status,
          );
      if (!mounted) return;
      ref.invalidate(teacherSelfAttendanceProvider);
      setState(() {
        _error = '';
        _notice = 'Your attendance was saved on this device.';
      });
    } on DatabaseException catch (error) {
      if (!mounted) return;
      setState(() {
        _error = 'Unable to save your attendance: $error';
        _notice = '';
      });
    } on ArgumentError catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.message.toString();
        _notice = '';
      });
    }
  }

  void _clearFilters() {
    setState(() {
      _searchController.clear();
      _courseFilter = '';
      _batchFilter = '';
      _monthFilter = '';
      _selectedSessionId = '';
      _draft.clear();
      _error = '';
      _notice = '';
    });
  }

  void _resetDraft() {
    _draft.clear();
    _error = '';
    _notice = '';
  }
}

class TeacherLiveClassesScreen extends ConsumerStatefulWidget {
  const TeacherLiveClassesScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherLiveClassesScreen> createState() =>
      _TeacherLiveClassesScreenState();
}

class _TeacherLiveClassesScreenState
    extends ConsumerState<TeacherLiveClassesScreen> {
  final _searchController = TextEditingController();
  String _courseFilter = '';
  String _batchFilter = '';
  String _monthFilter = '';
  String _selectedId = '';
  String _error = '';
  String _notice = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(teacherOperationsDataProvider)
        .when(
          data: (data) => _buildLiveClasses(context, data),
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) => Center(
            child: Text('Unable to load assigned Live Classes: $error'),
          ),
        );
  }

  Widget _buildLiveClasses(
    BuildContext context,
    LocalTeacherOperationsData data,
  ) {
    final classes = _filteredClasses(data.liveClasses);
    final allClasses = data.liveClasses;
    final selected =
        classes.where((item) => item.id == _selectedId).firstOrNull ??
        (classes.isEmpty ? null : classes.first);
    return _TeacherPage(
      breadcrumb: 'Teacher  /  Live Classes',
      title: 'Live Classes',
      titleKey: const ValueKey('teacher-live-classes-title'),
      subtitle:
          'Manage session details and external links for assigned batches.',
      activeModule: 'live-classes',
      onNavigate: widget.onNavigate,
      notice: 'Assigned-batch session details · saved locally on this device',
      children: [
        _Panel(
          title: 'Live Classes',
          subtitle:
              '${classes.length} of ${allClasses.length} assigned-batch sessions',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              FilledButton.icon(
                key: const ValueKey('teacher-live-class-create'),
                onPressed: data.batches.isEmpty
                    ? null
                    : () => _openCreateForm(data.batches),
                icon: const Icon(Icons.add),
                label: const Text('Schedule session'),
              ),
              const SizedBox(height: 12),
              TextField(
                key: const ValueKey('teacher-live-class-search'),
                controller: _searchController,
                onChanged: (_) => setState(() => _selectedId = ''),
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded),
                  hintText: 'Search title, course, batch, date, or link',
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          tooltip: 'Clear search',
                          onPressed: () => setState(() {
                            _searchController.clear();
                            _selectedId = '';
                          }),
                          icon: const Icon(Icons.close_rounded),
                        ),
                ),
              ),
              const SizedBox(height: 8),
              _FilterGroup(
                title: 'Filter by assigned course',
                selected: _courseFilter,
                options: [
                  ('', 'All assigned courses'),
                  ...{
                    for (final batch in data.batches)
                      batch.courseId: batch.courseName,
                  }.entries.map((entry) => (entry.key, entry.value)),
                ],
                onSelected: (value) => setState(() {
                  _courseFilter = value;
                  _batchFilter = '';
                }),
              ),
              const SizedBox(height: 6),
              _FilterGroup(
                title: 'Filter by assigned batch',
                selected: _batchFilter,
                options: [
                  ('', 'All assigned batches'),
                  ...data.batches
                      .where(
                        (batch) =>
                            _courseFilter.isEmpty ||
                            batch.courseId == _courseFilter,
                      )
                      .map((batch) => (batch.id, batch.name)),
                ],
                onSelected: (value) => setState(() => _batchFilter = value),
              ),
              const SizedBox(height: 6),
              _FilterGroup(
                title: 'Filter by month',
                selected: _monthFilter,
                options: [
                  ('', 'All months'),
                  ..._availableMonths(
                    allClasses,
                  ).map((month) => (month, _monthLabel(context, month))),
                ],
                onSelected: (value) => setState(() => _monthFilter = value),
              ),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '${classes.length} matching session${classes.length == 1 ? '' : 's'}',
                      key: const ValueKey('teacher-live-class-result-count'),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  TextButton.icon(
                    key: const ValueKey('teacher-live-class-clear-filters'),
                    onPressed: _clearFilters,
                    icon: const Icon(Icons.filter_alt_off_outlined, size: 16),
                    label: const Text('Reset'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (classes.isEmpty)
                _EmptyState(
                  title: allClasses.isEmpty
                      ? 'No Live Classes scheduled'
                      : 'No Live Classes match these filters',
                  message:
                      'Only sessions linked to your assigned batches appear here.',
                  icon: Icons.videocam_outlined,
                )
              else ...[
                ...classes.map(
                  (item) => _HistoryCard(
                    key: ValueKey('teacher-live-class-${item.id}'),
                    title: item.title,
                    detail: '${item.courseName} · ${item.batchName}',
                    meta:
                        '${_formatDate(context, item.date)} · ${_formatTime(context, _parseTime(item.startTime))} – ${_formatTime(context, _parseTime(item.endTime))}',
                    selected: selected?.id == item.id,
                    onTap: () => setState(() => _selectedId = item.id),
                  ),
                ),
                if (selected != null) ...[
                  const SizedBox(height: 8),
                  _Panel(
                    title: 'Selected session details',
                    subtitle: selected.title,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _DetailRow(label: 'Course', value: selected.courseName),
                        _DetailRow(
                          label: 'Assigned batch',
                          value: selected.batchName,
                        ),
                        _DetailRow(
                          label: 'Date',
                          value: _formatDate(context, selected.date),
                        ),
                        _DetailRow(
                          label: 'Time',
                          value:
                              '${_formatTime(context, _parseTime(selected.startTime))} – ${_formatTime(context, _parseTime(selected.endTime))}',
                        ),
                        _DetailRow(
                          label: 'External joining link',
                          value: selected.joinUrl.isEmpty
                              ? 'Not added'
                              : selected.joinUrl,
                        ),
                        if (_error.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          _InlineMessage(_error, isError: true),
                        ],
                        if (_notice.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          _InlineMessage(_notice),
                        ],
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            OutlinedButton.icon(
                              key: const ValueKey('teacher-live-class-edit'),
                              onPressed: () =>
                                  _openEditForm(selected, data.batches),
                              icon: const Icon(Icons.edit_outlined),
                              label: const Text('Edit details'),
                            ),
                            if (selected.joinUrl.isNotEmpty)
                              OutlinedButton.icon(
                                key: const ValueKey('teacher-live-class-open'),
                                onPressed: () => _openLink(selected.joinUrl),
                                icon: const Icon(Icons.open_in_new),
                                label: const Text('Open link'),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ],
          ),
        ),
        const SizedBox(height: 10),
        Text(
          'Schedule and edit sessions only for assigned batches. No delete, publish, notifications, or built-in video actions. Changes are stored locally on this device.',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    );
  }

  List<LocalTeacherLiveClass> _filteredClasses(
    List<LocalTeacherLiveClass> allClasses,
  ) {
    final query = _searchController.text.trim().toLowerCase();
    return allClasses.where((item) {
      final date = _dateKey(item.date);
      final searchable =
          '${item.title} $date ${item.joinUrl} ${item.batchName} ${item.courseName}'
              .toLowerCase();
      return (_courseFilter.isEmpty || item.courseId == _courseFilter) &&
          (_batchFilter.isEmpty || item.batchId == _batchFilter) &&
          (_monthFilter.isEmpty || date.startsWith(_monthFilter)) &&
          searchable.contains(query);
    }).toList()..sort((left, right) {
      final leftKey = '${_dateKey(left.date)} ${left.startTime}';
      final rightKey = '${_dateKey(right.date)} ${right.startTime}';
      return leftKey.compareTo(rightKey);
    });
  }

  List<String> _availableMonths(List<LocalTeacherLiveClass> classes) {
    final months =
        classes
            .map((item) {
              return '${item.date.year}-${item.date.month.toString().padLeft(2, '0')}';
            })
            .toSet()
            .toList()
          ..sort((left, right) => right.compareTo(left));
    return months;
  }

  Future<void> _openCreateForm(
    List<LocalTeacherAssignedBatch> assignedBatches,
  ) async {
    if (!_isSignedInTeacher()) {
      setState(() {
        _error = 'Only the signed-in Teacher can schedule a Live Class.';
        _notice = '';
      });
      return;
    }
    final draft = await showDialog<_LiveClassDraft>(
      context: context,
      builder: (context) =>
          _LiveClassFormDialog(assignedBatches: assignedBatches),
    );
    if (draft == null || !mounted) return;
    try {
      final saved = await ref
          .read(learningRepositoryProvider)
          .createTeacherLiveClass(
            teacherId: demoTeacherId,
            batchId: draft.batchId,
            title: draft.title,
            date: draft.date,
            startTime: _timeKey(draft.startTime),
            endTime: _timeKey(draft.endTime),
            joinUrl: draft.joinUrl,
          );
      if (!mounted) return;
      ref.invalidate(teacherOperationsDataProvider);
      ref.invalidate(studentLiveClassesProvider);
      _showSavedClass(saved, 'Session saved on this device.');
    } on ArgumentError catch (error) {
      if (mounted) {
        setState(() {
          _error = error.message.toString();
          _notice = '';
        });
      }
    } on DatabaseException catch (error) {
      if (mounted) {
        setState(() {
          _error = 'Unable to save Live Class: $error';
          _notice = '';
        });
      }
    }
  }

  Future<void> _openEditForm(
    LocalTeacherLiveClass item,
    List<LocalTeacherAssignedBatch> assignedBatches,
  ) async {
    if (!_isSignedInTeacher()) {
      setState(() {
        _error = 'Only the signed-in Teacher can edit a Live Class.';
        _notice = '';
      });
      return;
    }
    final draft = await showDialog<_LiveClassDraft>(
      context: context,
      builder: (context) => _LiveClassFormDialog(
        existing: item,
        assignedBatches: assignedBatches,
      ),
    );
    if (draft == null || !mounted) return;
    try {
      final saved = await ref
          .read(learningRepositoryProvider)
          .updateTeacherLiveClass(
            teacherId: demoTeacherId,
            id: item.id,
            title: draft.title,
            date: draft.date,
            startTime: _timeKey(draft.startTime),
            endTime: _timeKey(draft.endTime),
            joinUrl: draft.joinUrl,
          );
      if (!mounted) return;
      ref.invalidate(teacherOperationsDataProvider);
      ref.invalidate(studentLiveClassesProvider);
      _showSavedClass(saved, 'Session details saved on this device.');
    } on ArgumentError catch (error) {
      if (mounted) {
        setState(() {
          _error = error.message.toString();
          _notice = '';
        });
      }
    } on DatabaseException catch (error) {
      if (mounted) {
        setState(() {
          _error = 'Unable to update Live Class: $error';
          _notice = '';
        });
      }
    }
  }

  bool _isSignedInTeacher() {
    final session = ref.read(authSessionProvider);
    return session?.role == LocalUserRole.teacher &&
        session?.email == LocalLoginService.teacherEmail;
  }

  void _showSavedClass(LocalTeacherLiveClass saved, String notice) {
    _searchController.clear();
    setState(() {
      _courseFilter = saved.courseId;
      _batchFilter = saved.batchId;
      _monthFilter = '';
      _selectedId = saved.id;
      _error = '';
      _notice = notice;
    });
  }

  Future<void> _openLink(String value) async {
    final uri = Uri.tryParse(value);
    if (uri == null ||
        uri.scheme != 'https' ||
        !uri.hasAuthority ||
        uri.host.isEmpty ||
        uri.userInfo.isNotEmpty) {
      setState(() => _error = 'This joining link is not a valid HTTPS URL.');
      return;
    }
    try {
      final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!opened && mounted) {
        setState(() => _error = 'Unable to open the external joining link.');
      }
    } on PlatformException {
      if (mounted) {
        setState(() => _error = 'Unable to open the external joining link.');
      }
    }
  }

  void _clearFilters() {
    setState(() {
      _searchController.clear();
      _courseFilter = '';
      _batchFilter = '';
      _monthFilter = '';
      _selectedId = '';
      _error = '';
      _notice = '';
    });
  }
}

class TeacherAssignmentsScreen extends ConsumerStatefulWidget {
  const TeacherAssignmentsScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherAssignmentsScreen> createState() =>
      _TeacherAssignmentsScreenState();
}

class _TeacherAssignmentsScreenState
    extends ConsumerState<TeacherAssignmentsScreen> {
  final _searchController = TextEditingController();
  String _courseFilter = '';
  String _batchFilter = '';
  String _monthFilter = '';
  String _selectedAssignmentId = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final allAssignments =
        ref.watch(teacherAssignmentsProvider).asData?.value ??
        const <LocalTeacherAssignment>[];
    final batches =
        ref.watch(teacherOperationsDataProvider).asData?.value.batches ??
        const <LocalTeacherAssignedBatch>[];
    final assignedBatches = batches
        .where(
          (batch) => _courseFilter.isEmpty || batch.courseId == _courseFilter,
        )
        .toList();
    final months =
        allAssignments
            .map((assignment) => _monthKey(assignment.dueAt))
            .toSet()
            .toList()
          ..sort((left, right) => right.compareTo(left));
    final query = _searchController.text.trim().toLowerCase();
    final assignments = allAssignments.where((assignment) {
      final searchText =
          '${assignment.title} ${_dateKey(assignment.dueAt)} ${assignment.courseName} ${assignment.batchName}'
              .toLowerCase();
      return (_courseFilter.isEmpty || assignment.courseId == _courseFilter) &&
          (_batchFilter.isEmpty || assignment.batchId == _batchFilter) &&
          (_monthFilter.isEmpty ||
              _monthKey(assignment.dueAt) == _monthFilter) &&
          searchText.contains(query);
    }).toList()..sort((left, right) => left.dueAt.compareTo(right.dueAt));
    final selectedAssignment =
        assignments
            .where((item) => item.id == _selectedAssignmentId)
            .firstOrNull ??
        (assignments.isEmpty ? null : assignments.first);

    return _TeacherPage(
      breadcrumb: 'Teacher  /  Assignments',
      title: 'Assignments',
      titleKey: const ValueKey('teacher-assignments-title'),
      subtitle: 'Share assignments and review work from your assigned courses.',
      activeModule: 'assignments',
      onNavigate: widget.onNavigate,
      notice:
          'PDF assignments stay on this device · Students can submit one PDF per assignment',
      children: [
        _Panel(
          title: 'Assignments',
          subtitle:
              '${assignments.length} of ${allAssignments.length} assigned-batch assignments',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: FilledButton.icon(
                  key: const ValueKey('teacher-assignment-create'),
                  onPressed: batches.isEmpty
                      ? null
                      : () => _openAssignmentForm(batches),
                  icon: const Icon(Icons.upload_file_outlined),
                  label: const Text('Upload assignment PDF'),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('teacher-assignment-search'),
                controller: _searchController,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded),
                  hintText: 'Search title, course, batch, or due date',
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          tooltip: 'Clear search',
                          onPressed: () => setState(_searchController.clear),
                          icon: const Icon(Icons.close_rounded),
                        ),
                ),
              ),
              const SizedBox(height: 8),
              _FilterGroup(
                title: 'Filter by assigned course',
                selected: _courseFilter,
                options: [
                  ('', 'All assigned courses'),
                  ...{
                    for (final batch in batches)
                      batch.courseId: batch.courseName,
                  }.entries.map((entry) => (entry.key, entry.value)),
                ],
                onSelected: (value) => setState(() {
                  _courseFilter = value;
                  _batchFilter = '';
                }),
              ),
              const SizedBox(height: 6),
              _FilterGroup(
                title: 'Filter by assigned batch',
                selected: _batchFilter,
                options: [
                  ('', 'All assigned batches'),
                  ...assignedBatches.map((batch) => (batch.id, batch.name)),
                ],
                onSelected: (value) => setState(() => _batchFilter = value),
              ),
              const SizedBox(height: 10),
              _FilterGroup(
                title: 'Filter by due month',
                selected: _monthFilter,
                options: [
                  ('', 'All due months'),
                  ...months.map(
                    (month) => (month, _monthLabel(context, month)),
                  ),
                ],
                onSelected: (value) => setState(() => _monthFilter = value),
              ),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '${assignments.length} matching assignment${assignments.length == 1 ? '' : 's'}',
                      key: const ValueKey('teacher-assignment-result-count'),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  TextButton.icon(
                    key: const ValueKey('teacher-assignment-clear-filters'),
                    onPressed: _clearFilters,
                    icon: const Icon(Icons.filter_alt_off_outlined, size: 16),
                    label: const Text('Reset'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (assignments.isEmpty)
                _EmptyState(
                  icon: Icons.assignment_outlined,
                  title: allAssignments.isEmpty
                      ? 'No assignment metadata'
                      : 'No assignments match these filters',
                  message: allAssignments.isEmpty
                      ? 'Assignment metadata is available only for assigned batches.'
                      : 'Try another search or clear the filters.',
                )
              else
                ...assignments.map((assignment) {
                  final selected = selectedAssignment?.id == assignment.id;
                  return Card(
                    color: selected
                        ? Theme.of(context).colorScheme.primaryContainer
                        : null,
                    child: ListTile(
                      key: ValueKey('teacher-assignment-${assignment.id}'),
                      selected: selected,
                      leading: const CircleAvatar(
                        child: Icon(Icons.assignment_outlined),
                      ),
                      title: Text(assignment.title),
                      isThreeLine: true,
                      subtitle: Text(
                        '${assignment.courseName} · ${assignment.batchName}\nDue ${_formatDate(context, assignment.dueAt)}',
                      ),
                      onTap: () =>
                          setState(() => _selectedAssignmentId = assignment.id),
                    ),
                  );
                }),
              if (selectedAssignment != null) ...[
                const SizedBox(height: 12),
                _Panel(
                  title: 'Read-only details',
                  subtitle: selectedAssignment.title,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _MetadataDetail(
                        label: 'Course',
                        value: selectedAssignment.courseName,
                      ),
                      _MetadataDetail(
                        label: 'Assigned batch',
                        value: selectedAssignment.batchName,
                      ),
                      _MetadataDetail(
                        label: 'Due date',
                        value: _formatDate(context, selectedAssignment.dueAt),
                      ),
                      if (selectedAssignment.filePath?.isNotEmpty == true) ...[
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          children: [
                            OutlinedButton.icon(
                              onPressed: () => _runAssignmentPdfAction(
                                () => LocalPdfService.openLocalPdf(
                                  selectedAssignment.filePath!,
                                ),
                              ),
                              icon: const Icon(Icons.picture_as_pdf_outlined),
                              label: const Text('Open PDF'),
                            ),
                            OutlinedButton.icon(
                              onPressed: () => _runAssignmentPdfAction(
                                () => LocalPdfService.saveLocalPdf(
                                  selectedAssignment.filePath!,
                                  '${selectedAssignment.title}.pdf',
                                ),
                              ),
                              icon: const Icon(Icons.download_outlined),
                              label: const Text('Download'),
                            ),
                          ],
                        ),
                      ],
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        key: const ValueKey('teacher-assignment-review'),
                        onPressed: () => _showSubmissions(selectedAssignment),
                        icon: const Icon(Icons.inbox_outlined),
                        label: const Text('View submissions'),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 4),
              Text(
                'Submissions are linked to enrolled students and remain available on this device. Grading is not provided.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
      ],
    );
  }

  void _clearFilters() {
    setState(() {
      _searchController.clear();
      _courseFilter = '';
      _batchFilter = '';
      _monthFilter = '';
      _selectedAssignmentId = '';
    });
  }

  Future<void> _openAssignmentForm(
    List<LocalTeacherAssignedBatch> batches,
  ) async {
    final draft = await showDialog<_AssignmentDraft>(
      context: context,
      builder: (context) => _TeacherAssignmentFormDialog(batches: batches),
    );
    if (draft == null || !mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    try {
      await ref
          .read(learningRepositoryProvider)
          .createTeacherAssignment(
            teacherId: demoTeacherId,
            batchId: draft.batchId,
            title: draft.title,
            dueAt: draft.dueAt,
            filePath: draft.filePath,
          );
      ref.invalidate(teacherAssignmentsProvider);
      ref.invalidate(studentWorkProvider);
      messenger.showSnackBar(
        const SnackBar(
          content: Text('Assignment shared with its enrolled students.'),
        ),
      );
    } catch (error) {
      messenger.showSnackBar(
        SnackBar(content: Text('Unable to save the assignment: $error')),
      );
    }
  }

  Future<void> _showSubmissions(LocalTeacherAssignment assignment) async {
    final rows = await ref
        .read(learningRepositoryProvider)
        .getTeacherSubmissions(
          teacherId: demoTeacherId,
          assignmentId: assignment.id,
        );
    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
          children: [
            Text(
              'Submissions · ${assignment.title}',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            if (rows.isEmpty)
              const ListTile(title: Text('No submissions yet'))
            else
              for (final (index, row) in rows.indexed)
                ListTile(
                  leading: const Icon(Icons.picture_as_pdf_outlined),
                  title: Text('Submission ${rows.length - index}'),
                  subtitle: Text('Submitted ${row['submitted_at']}'),
                  trailing: IconButton(
                    tooltip: 'Open or download submission',
                    icon: const Icon(Icons.download_outlined),
                    onPressed: () => _runAssignmentPdfAction(
                      () => LocalPdfService.openLocalPdf(
                        row['file_path']! as String,
                      ),
                    ),
                  ),
                ),
          ],
        ),
      ),
    );
  }

  Future<void> _runAssignmentPdfAction(Future<void> Function() action) async {
    try {
      await action();
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Unable to open the PDF: $error')),
        );
      }
    }
  }
}

class _AssignmentDraft {
  const _AssignmentDraft(this.title, this.batchId, this.dueAt, this.filePath);
  final String title;
  final String batchId;
  final DateTime dueAt;
  final String filePath;
}

class _TeacherAssignmentFormDialog extends StatefulWidget {
  const _TeacherAssignmentFormDialog({required this.batches});
  final List<LocalTeacherAssignedBatch> batches;

  @override
  State<_TeacherAssignmentFormDialog> createState() =>
      _TeacherAssignmentFormDialogState();
}

class _TeacherAssignmentFormDialogState
    extends State<_TeacherAssignmentFormDialog> {
  final _title = TextEditingController();
  String? _batchId;
  DateTime _dueAt = DateUtils.dateOnly(
    DateTime.now().add(const Duration(days: 7)),
  );
  String? _pdfPath;
  String? _pdfName;
  bool _picking = false;

  @override
  void dispose() {
    _title.dispose();
    super.dispose();
  }

  Future<void> _pickPdf() async {
    setState(() => _picking = true);
    try {
      final file = await LocalPdfService.pickPdf();
      if (!mounted) return;
      setState(() {
        _pdfPath = file?['path'] as String?;
        _pdfName = file?['name'] as String?;
        _picking = false;
      });
    } on PlatformException catch (error) {
      if (!mounted) return;
      setState(() => _picking = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.message ?? 'Unable to choose a PDF.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Upload assignment'),
    content: SingleChildScrollView(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: _title,
            autofocus: true,
            onChanged: (_) => setState(() {}),
            decoration: const InputDecoration(labelText: 'Assignment title'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: _batchId,
            decoration: const InputDecoration(labelText: 'Assigned batch'),
            items: widget.batches
                .map(
                  (batch) => DropdownMenuItem(
                    value: batch.id,
                    child: Text(
                      '${batch.courseName} · ${batch.name}',
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                )
                .toList(),
            onChanged: (value) => setState(() => _batchId = value),
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: _picking ? null : _pickPdf,
            icon: const Icon(Icons.picture_as_pdf_outlined),
            label: Text(
              _pdfName ??
                  (_picking ? 'Choosing PDF…' : 'Choose assignment PDF'),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'Due ${MaterialLocalizations.of(context).formatMediumDate(_dueAt)}',
          ),
          TextButton.icon(
            onPressed: () async {
              final date = await showDatePicker(
                context: context,
                initialDate: _dueAt,
                firstDate: DateUtils.dateOnly(DateTime.now()),
                lastDate: DateTime(2100),
              );
              if (date != null && mounted) setState(() => _dueAt = date);
            },
            icon: const Icon(Icons.calendar_month_outlined),
            label: const Text('Change due date'),
          ),
        ],
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(
        onPressed:
            _title.text.trim().isEmpty || _batchId == null || _pdfPath == null
            ? null
            : () => Navigator.pop(
                context,
                _AssignmentDraft(
                  _title.text.trim(),
                  _batchId!,
                  _dueAt,
                  _pdfPath!,
                ),
              ),
        child: const Text('Share with students'),
      ),
    ],
  );
}

class TeacherCourseContentScreen extends ConsumerStatefulWidget {
  const TeacherCourseContentScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherCourseContentScreen> createState() =>
      _TeacherCourseContentScreenState();
}

class _TeacherCourseContentScreenState
    extends ConsumerState<TeacherCourseContentScreen> {
  final _moduleSearchController = TextEditingController();
  final _metadataSearchController = TextEditingController();
  String _courseFilter = 'mathematics';
  String _batchFilter = '';
  String _selectedModuleId = '';
  String _selectedLessonId = '';
  String _activeTab = 'lessons';

  @override
  void dispose() {
    _moduleSearchController.dispose();
    _metadataSearchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final data = ref.watch(teacherDemoStoreProvider);
    final assignedCourses = teacherDemoCourses;
    final assignedBatches = teacherDemoBatches
        .where((batch) => batch.courseId == _courseFilter)
        .toList();
    final selectedBatch =
        assignedBatches
            .where((batch) => batch.id == _batchFilter)
            .firstOrNull ??
        (assignedBatches.isEmpty ? null : assignedBatches.first);
    final assignedModules = data.contentModules.where((module) {
      final batch = teacherDemoBatches
          .where((item) => item.id == module.batchId)
          .firstOrNull;
      return batch != null &&
          batch.courseId == _courseFilter &&
          (_batchFilter.isEmpty || module.batchId == _batchFilter);
    }).toList();
    final topicQuery = _moduleSearchController.text.trim().toLowerCase();
    final modules = assignedModules.where((module) {
      final batch = teacherDemoBatches.firstWhere(
        (item) => item.id == module.batchId,
      );
      return '${module.title} ${batch.courseName} ${batch.name}'
          .toLowerCase()
          .contains(topicQuery);
    }).toList();
    final selectedModule =
        modules.where((module) => module.id == _selectedModuleId).firstOrNull ??
        (modules.isEmpty ? null : modules.first);
    final metadataQuery = _metadataSearchController.text.trim().toLowerCase();
    final lessons =
        selectedModule?.lessons
            .where(
              (lesson) =>
                  lesson.publicationState == 'Published' &&
                  '${lesson.title} ${lesson.publicationState}'
                      .toLowerCase()
                      .contains(metadataQuery),
            )
            .toList() ??
        <TeacherDemoContentLesson>[];
    final selectedLesson =
        lessons.where((lesson) => lesson.id == _selectedLessonId).firstOrNull ??
        (lessons.isEmpty ? null : lessons.first);
    final resources = data.contentResources.where((resource) {
      return selectedModule != null &&
          resource.moduleId == selectedModule.id &&
          resource.batchId == selectedModule.batchId &&
          '${resource.name} ${resource.type} ${selectedBatch?.courseName} ${selectedBatch?.name}'
              .toLowerCase()
              .contains(metadataQuery);
    }).toList();

    return _TeacherPage(
      breadcrumb: 'Teacher  /  Course Content',
      title: 'Course Content',
      titleKey: const ValueKey('teacher-course-content-title'),
      subtitle: 'Published course metadata for your assigned batches.',
      activeModule: 'course-content',
      onNavigate: widget.onNavigate,
      notice:
          'Assigned batches only · Published titles and counts · No lesson text, file access, or authoring',
      children: [
        LayoutBuilder(
          builder: (context, constraints) {
            const spacing = 12.0;
            final columns = constraints.maxWidth >= 760 ? 2 : 1;
            final width =
                (constraints.maxWidth - spacing * (columns - 1)) / columns;
            return Wrap(
              spacing: spacing,
              runSpacing: spacing,
              children: [
                SizedBox(
                  width: width,
                  child: _Panel(
                    title: 'Assigned courses',
                    subtitle: 'Published metadata for assigned batches',
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _FilterGroup(
                          title: 'Assigned course',
                          selected: _courseFilter,
                          options: assignedCourses,
                          onSelected: (value) => setState(() {
                            _courseFilter = value;
                            _batchFilter = '';
                            _resetContentSelection();
                          }),
                        ),
                        if (assignedBatches.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          _FilterGroup(
                            title: 'Assigned batch',
                            selected: selectedBatch?.id ?? '',
                            options: assignedBatches
                                .map((batch) => (batch.id, batch.name))
                                .toList(),
                            onSelected: (value) => setState(() {
                              _batchFilter = value;
                              _resetContentSelection();
                            }),
                          ),
                        ],
                        if (assignedModules.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          TextField(
                            key: const ValueKey(
                              'teacher-course-content-module-search',
                            ),
                            controller: _moduleSearchController,
                            onChanged: (_) => setState(() {
                              _selectedModuleId = '';
                              _selectedLessonId = '';
                            }),
                            decoration: InputDecoration(
                              prefixIcon: const Icon(Icons.search_rounded),
                              hintText: 'Search topics or modules',
                              suffixIcon: _moduleSearchController.text.isEmpty
                                  ? null
                                  : IconButton(
                                      tooltip: 'Clear search',
                                      onPressed: () => setState(() {
                                        _moduleSearchController.clear();
                                        _selectedLessonId = '';
                                      }),
                                      icon: const Icon(Icons.close_rounded),
                                    ),
                            ),
                          ),
                        ],
                        const SizedBox(height: 8),
                        if (modules.isEmpty)
                          _EmptyState(
                            icon: Icons.menu_book_outlined,
                            title: assignedModules.isEmpty
                                ? 'No published modules'
                                : 'No matching modules',
                            message: assignedModules.isEmpty
                                ? 'Published content metadata is limited to assigned batches.'
                                : 'Try another module search.',
                          )
                        else
                          ...modules.map((module) {
                            final selected = module.id == selectedModule?.id;
                            return Card(
                              color: selected
                                  ? Theme.of(
                                      context,
                                    ).colorScheme.primaryContainer
                                  : null,
                              child: ListTile(
                                key: ValueKey(
                                  'teacher-content-module-${module.id}',
                                ),
                                selected: selected,
                                leading: const Icon(Icons.menu_book_outlined),
                                title: Text(module.title),
                                subtitle: Text(
                                  '${module.lessons.length} lessons · ${module.resourceCount} resources',
                                ),
                                onTap: () => setState(() {
                                  _selectedModuleId = module.id;
                                  _selectedLessonId =
                                      module.lessons.firstOrNull?.id ?? '';
                                }),
                              ),
                            );
                          }),
                      ],
                    ),
                  ),
                ),
                SizedBox(
                  width: width,
                  child: _Panel(
                    title: selectedBatch?.courseName ?? 'Course outline',
                    subtitle: selectedBatch == null
                        ? 'Assigned-batch content'
                        : '${selectedBatch.name} · Published records only',
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (selectedModule != null) ...[
                          _MetadataDetail(
                            label: 'Module',
                            value: selectedModule.title,
                          ),
                          _MetadataDetail(
                            label: 'Lessons',
                            value: '${selectedModule.lessons.length}',
                          ),
                          _MetadataDetail(
                            label: 'Resources',
                            value: '${selectedModule.resourceCount}',
                          ),
                          const _MetadataDetail(
                            label: 'Status',
                            value: 'Published',
                          ),
                        ],
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 4,
                          children: [
                            for (final tab in const ['lessons', 'resources'])
                              ChoiceChip(
                                key: ValueKey('teacher-content-tab-$tab'),
                                label: Text(
                                  '${tab[0].toUpperCase()}${tab.substring(1)}',
                                ),
                                selected: _activeTab == tab,
                                onSelected: (_) => setState(() {
                                  _activeTab = tab;
                                  _metadataSearchController.clear();
                                  _selectedLessonId = '';
                                }),
                              ),
                            const ChoiceChip(
                              label: Text('Assignments'),
                              selected: false,
                              onSelected: null,
                            ),
                            const ChoiceChip(
                              label: Text('Activity'),
                              selected: false,
                              onSelected: null,
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        TextField(
                          key: const ValueKey(
                            'teacher-course-content-metadata-search',
                          ),
                          controller: _metadataSearchController,
                          onChanged: (_) =>
                              setState(() => _selectedLessonId = ''),
                          decoration: InputDecoration(
                            prefixIcon: const Icon(Icons.search_rounded),
                            hintText: 'Search $_activeTab metadata',
                            suffixIcon: _metadataSearchController.text.isEmpty
                                ? null
                                : IconButton(
                                    tooltip: 'Clear search',
                                    onPressed: () => setState(() {
                                      _metadataSearchController.clear();
                                      _selectedLessonId = '';
                                    }),
                                    icon: const Icon(Icons.close_rounded),
                                  ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        if (selectedModule == null)
                          _EmptyState(
                            icon: Icons.menu_book_outlined,
                            title: 'No published content metadata',
                            message:
                                'No published records are available for this assigned batch.',
                          )
                        else if (_activeTab == 'lessons')
                          lessons.isEmpty
                              ? const _EmptyState(
                                  icon: Icons.play_lesson_outlined,
                                  title: 'No matching lessons',
                                  message:
                                      'Published lesson metadata will appear here.',
                                )
                              : Column(
                                  children: [
                                    ...lessons.map(
                                      (lesson) => Card(
                                        child: ListTile(
                                          key: ValueKey(
                                            'teacher-content-lesson-${lesson.id}',
                                          ),
                                          selected:
                                              lesson.id == selectedLesson?.id,
                                          leading: const Icon(
                                            Icons.play_lesson_outlined,
                                          ),
                                          title: Text(lesson.title),
                                          subtitle: Text(
                                            '${lesson.durationMinutes} min · ${lesson.resourceCount} ${lesson.resourceCount == 1 ? 'resource' : 'resources'}',
                                          ),
                                          trailing: Text(
                                            lesson.publicationState,
                                          ),
                                          onTap: () => setState(
                                            () => _selectedLessonId = lesson.id,
                                          ),
                                        ),
                                      ),
                                    ),
                                    if (selectedLesson != null)
                                      _Panel(
                                        title: 'Selected lesson',
                                        subtitle: selectedLesson.title,
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            _MetadataDetail(
                                              label: 'Title',
                                              value: selectedLesson.title,
                                            ),
                                            _MetadataDetail(
                                              label: 'Duration',
                                              value:
                                                  '${selectedLesson.durationMinutes} min',
                                            ),
                                            _MetadataDetail(
                                              label: 'Resources',
                                              value:
                                                  '${selectedLesson.resourceCount}',
                                            ),
                                            _MetadataDetail(
                                              label: 'Status',
                                              value: selectedLesson
                                                  .publicationState,
                                            ),
                                          ],
                                        ),
                                      ),
                                  ],
                                )
                        else if (resources.isEmpty)
                          const _EmptyState(
                            icon: Icons.description_outlined,
                            title: 'No matching resources',
                            message:
                                'Resource metadata for this published module will appear here.',
                          )
                        else
                          ...resources.map(
                            (resource) => Card(
                              child: ListTile(
                                leading: const Icon(Icons.description_outlined),
                                title: Text(resource.name),
                                isThreeLine: true,
                                subtitle: Text(
                                  '${resource.type} · ${selectedBatch?.courseName ?? ''} · ${selectedBatch?.name ?? ''}\nFile access unavailable',
                                ),
                              ),
                            ),
                          ),
                        const SizedBox(height: 8),
                        Text(
                          'Local records have not been institution-verified. No files are attached to these entries.',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ],
    );
  }

  void _resetContentSelection() {
    _moduleSearchController.clear();
    _metadataSearchController.clear();
    _selectedModuleId = '';
    _selectedLessonId = '';
  }
}

class TeacherBatchesScreen extends ConsumerStatefulWidget {
  const TeacherBatchesScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherBatchesScreen> createState() =>
      _TeacherBatchesScreenState();
}

class _TeacherBatchesScreenState extends ConsumerState<TeacherBatchesScreen> {
  final _searchController = TextEditingController();
  String _courseFilter = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(teacherOperationsDataProvider)
        .when(
          data: (data) {
            final query = _searchController.text.trim().toLowerCase();
            final batches = data.batches.where((batch) {
              return (_courseFilter.isEmpty ||
                      batch.courseId == _courseFilter) &&
                  '${batch.name} ${batch.courseName} ${batch.code}'
                      .toLowerCase()
                      .contains(query);
            }).toList();
            final courseNames = {
              for (final batch in data.batches) batch.courseId: batch.courseName,
            };

            return SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 760),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'My Batches',
                          key: ValueKey('teacher-my-batches-title'),
                          style: TextStyle(
                            color: skilloraNavy,
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          'Manage and review your assigned academic batches',
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          key: const ValueKey('teacher-batch-search'),
                          controller: _searchController,
                          onChanged: (_) => setState(() {}),
                          decoration: const InputDecoration(
                            prefixIcon: Icon(Icons.search_rounded),
                            hintText: 'Search by batch, course or code',
                            filled: true,
                            fillColor: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 10),
                        SizedBox(
                          height: 38,
                          child: ListView(
                            scrollDirection: Axis.horizontal,
                            children: [
                              _BatchFilterChip(
                                label: 'All',
                                selected: _courseFilter.isEmpty,
                                onTap: () =>
                                    setState(() => _courseFilter = ''),
                              ),
                              ...courseNames.entries.map(
                                (entry) => _BatchFilterChip(
                                  label: entry.value,
                                  selected: _courseFilter == entry.key,
                                  onTap: () => setState(
                                    () => _courseFilter = entry.key,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          '${batches.length} of ${data.batches.length} assigned batches',
                          key: const ValueKey('teacher-batch-result-count'),
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                        const SizedBox(height: 8),
                        if (batches.isEmpty)
                          const _EmptyState(
                            icon: Icons.search_off_outlined,
                            title: 'No assigned batches match',
                            message: 'Try another search or course filter.',
                          )
                        else
                          ...batches.map((batch) {
                            final learners = data.learners
                                .where((learner) =>
                                    learner.batchId == batch.id)
                                .length;
                            final sessions = data.sessions
                                .where((session) =>
                                    session.batchId == batch.id)
                                .length;
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: _BatchCard(
                                batch: batch,
                                learners: learners,
                                sessions: sessions,
                                onStudents: () =>
                                    widget.onNavigate('my-students'),
                                onTimetable: () =>
                                    widget.onNavigate('my-timetable'),
                                onAttendance: () =>
                                    widget.onNavigate('attendance'),
                              ),
                            );
                          }),
                      ],
                    ),
                  ),
                ),
              ),
            );
          },
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load assigned batches: $error'),
            ),
          ),
        );
  }
}

class _BatchFilterChip extends StatelessWidget {
  const _BatchFilterChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 7),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        selectedColor: skilloraNavy,
        labelStyle: TextStyle(
          color: selected ? Colors.white : skilloraNavy,
          fontWeight: FontWeight.w700,
          fontSize: 11,
        ),
        onSelected: (_) => onTap(),
      ),
    );
  }
}

class _BatchCard extends StatelessWidget {
  const _BatchCard({
    required this.batch,
    required this.learners,
    required this.sessions,
    required this.onStudents,
    required this.onTimetable,
    required this.onAttendance,
  });

  final LocalTeacherAssignedBatch batch;
  final int learners;
  final int sessions;
  final VoidCallback onStudents;
  final VoidCallback onTimetable;
  final VoidCallback onAttendance;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE1E7F0)),
        boxShadow: const [
          BoxShadow(
            color: Color(0x10061B4A),
            blurRadius: 8,
            offset: Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: const BoxDecoration(
              color: skilloraNavy,
              borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  batch.name,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                Text(
                  '${batch.courseName} · ${batch.code}',
                  style: const TextStyle(
                    color: Color(0xFFCBD5E1),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: _BatchMetric(
                        icon: Icons.people_rounded,
                        value: '$learners',
                        label: 'Students',
                      ),
                    ),
                    Expanded(
                      child: _BatchMetric(
                        icon: Icons.calendar_month_rounded,
                        value: '$sessions',
                        label: 'Sessions',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    OutlinedButton.icon(
                      onPressed: onStudents,
                      icon: const Icon(Icons.people_outline),
                      label: const Text('Students'),
                    ),
                    OutlinedButton.icon(
                      onPressed: onTimetable,
                      icon: const Icon(Icons.calendar_month_outlined),
                      label: const Text('Timetable'),
                    ),
                    FilledButton.icon(
                      onPressed: onAttendance,
                      icon: const Icon(Icons.fact_check_outlined),
                      label: const Text('Attendance'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _BatchMetric extends StatelessWidget {
  const _BatchMetric({
    required this.icon,
    required this.value,
    required this.label,
  });

  final IconData icon;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(icon, color: skilloraBlue, size: 20),
        const SizedBox(width: 6),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              value,
              style: const TextStyle(
                color: skilloraNavy,
                fontWeight: FontWeight.w900,
              ),
            ),
            Text(
              label,
              style: const TextStyle(
                color: Color(0xFF64748B),
                fontSize: 10,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class TeacherTimetableScreen extends ConsumerStatefulWidget {
  const TeacherTimetableScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherTimetableScreen> createState() =>
      _TeacherTimetableScreenState();
}

class _TeacherTimetableScreenState
    extends ConsumerState<TeacherTimetableScreen> {
  DateTime? _selectedDate;

  @override
  Widget build(BuildContext context) {
    final asyncData = ref.watch(teacherOperationsDataProvider);
    if (asyncData.isLoading) {
      return const Center(child: CircularProgressIndicator.adaptive());
    }
    if (asyncData.hasError) {
      return Center(
        child: Text('Unable to load timetable: ${asyncData.error}'),
      );
    }
    final data = asyncData.value!;
    final now = DateTime.now();
    final selected = _selectedDate == null
        ? DateUtils.dateOnly(now)
        : DateUtils.dateOnly(_selectedDate!);
    final weekStart = selected.subtract(Duration(days: selected.weekday - 1));
    final weekDates = List.generate(7, (i) => weekStart.add(Duration(days: i)));
    final sessions = data.sessions
        .where((session) => DateUtils.isSameDay(session.date, selected))
        .toList()
      ..sort((a, b) => a.startTime.compareTo(b.startTime));

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                margin: const EdgeInsets.fromLTRB(14, 10, 14, 8),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFFE1E7F0)),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.calendar_month_rounded,
                      color: skilloraBlue,
                      size: 34,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'My Timetable',
                            key: ValueKey('teacher-my-timetable-title'),
                            style: TextStyle(
                              color: skilloraNavy,
                              fontSize: 20,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            'Your classes schedule for this week',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEAF1FF),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        'Week ${_weekNumber(selected)}',
                        style: const TextStyle(
                          color: skilloraNavy,
                          fontWeight: FontWeight.w800,
                          fontSize: 11,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(
                height: 66,
                child: ListView.separated(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  scrollDirection: Axis.horizontal,
                  itemCount: weekDates.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 7),
                  itemBuilder: (context, index) {
                    final date = weekDates[index];
                    final selectedDay = DateUtils.isSameDay(date, selected);
                    return InkWell(
                      onTap: () =>
                          setState(() => _selectedDate = date),
                      borderRadius: BorderRadius.circular(13),
                      child: Container(
                        width: 72,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: selectedDay
                              ? skilloraNavy
                              : const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(13),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              _weekday(date.weekday),
                              style: TextStyle(
                                color: selectedDay
                                    ? Colors.white
                                    : skilloraNavy,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              '${date.day} ${_month(date.month)}',
                              style: TextStyle(
                                color: selectedDay
                                    ? Colors.white70
                                    : const Color(0xFF475569),
                                fontSize: 10,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 14),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        _formatSelectedDate(selected),
                        style: const TextStyle(
                          color: skilloraNavy,
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEAF1FF),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        '${sessions.length} Classes',
                        style: const TextStyle(
                          color: skilloraNavy,
                          fontWeight: FontWeight.w800,
                          fontSize: 11,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: sessions.isEmpty
                    ? const _TimetableEmpty()
                    : Column(
                        children: [
                          for (final session in sessions)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: _TimetableClassCard(
                                session: session,
                                onJoin: () =>
                                    widget.onNavigate('live-classes'),
                                onDetails: () =>
                                    widget.onNavigate('attendance'),
                              ),
                            ),
                        ],
                      ),
              ),
              const SizedBox(height: 10),
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 0, 14, 16),
                child: _TimetableSummary(
                  sessions: sessions,
                  onFullTimetable: () => setState(() => _selectedDate = null),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _weekday(int weekday) =>
      const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday - 1];

  String _month(int month) =>
      const [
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
      ][month - 1];

  String _formatSelectedDate(DateTime date) =>
      '${_weekday(date.weekday)}, ${date.day} ${_month(date.month)} ${date.year}';

  int _weekNumber(DateTime date) {
    final first = DateTime(date.year, 1, 1);
    final days = date.difference(first).inDays;
    return ((days + first.weekday + 6) / 7).floor();
  }
}

class _TimetableClassCard extends StatelessWidget {
  const _TimetableClassCard({
    required this.session,
    required this.onJoin,
    required this.onDetails,
  });

  final LocalTeacherSession session;
  final VoidCallback onJoin;
  final VoidCallback onDetails;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final parts = session.startTime.split(':');
    final start = DateTime(
      session.date.year,
      session.date.month,
      session.date.day,
      int.parse(parts[0]),
      int.parse(parts[1]),
    );
    final status = now.isAfter(start.add(const Duration(hours: 1)))
        ? 'Completed'
        : now.isAfter(start)
        ? 'Ongoing'
        : 'Upcoming';

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      clipBehavior: Clip.antiAlias,
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              width: 5,
              color: status == 'Ongoing'
                  ? const Color(0xFF22C55E)
                  : status == 'Completed'
                  ? const Color(0xFF94A3B8)
                  : const Color(0xFFF59E0B),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(11),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${session.startTime} - ${session.endTime}',
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      session.topic,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${session.courseName} · ${session.batchName}',
                      style: const TextStyle(
                        color: skilloraBlue,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      status,
                      style: TextStyle(
                        color: status == 'Ongoing'
                            ? const Color(0xFF16A34A)
                            : status == 'Completed'
                            ? const Color(0xFF64748B)
                            : const Color(0xFFD97706),
                        fontWeight: FontWeight.w800,
                        fontSize: 11,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Align(
                      alignment: Alignment.centerRight,
                      child: OutlinedButton(
                        onPressed:
                            status == 'Ongoing' ? onJoin : onDetails,
                        child: Text(
                          status == 'Ongoing'
                              ? 'Join Class'
                              : status == 'Completed'
                              ? 'View Details'
                              : 'Set Reminder',
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TimetableEmpty extends StatelessWidget {
  const _TimetableEmpty();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 34),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      child: const Column(
        children: [
          Icon(
            Icons.calendar_month_rounded,
            color: skilloraBlue,
            size: 48,
          ),
          SizedBox(height: 8),
          Text(
            'No Classes Scheduled',
            style: TextStyle(
              color: skilloraNavy,
              fontWeight: FontWeight.w800,
              fontSize: 16,
            ),
          ),
          Text(
            'Enjoy your free time!',
            style: TextStyle(color: Color(0xFF64748B)),
          ),
        ],
      ),
    );
  }
}

class _TimetableSummary extends StatelessWidget {
  const _TimetableSummary({
    required this.sessions,
    required this.onFullTimetable,
  });

  final List<LocalTeacherSession> sessions;
  final VoidCallback onFullTimetable;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${sessions.length} Classes Today',
            style: const TextStyle(
              color: skilloraNavy,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          FilledButton.icon(
            onPressed: onFullTimetable,
            icon: const Icon(Icons.calendar_month_rounded),
            label: const Text('View Full Timetable'),
          ),
        ],
      ),
    );
  }
}

class TeacherCoursesScreen extends StatefulWidget {
  const TeacherCoursesScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  State<TeacherCoursesScreen> createState() => _TeacherCoursesScreenState();
}

class _TeacherCoursesScreenState extends State<TeacherCoursesScreen> {
  final _searchController = TextEditingController();
  String _selectedCourseId = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = _searchController.text.trim().toLowerCase();
    final assignedCourseIds = teacherDemoBatches
        .map((batch) => batch.courseId)
        .toSet();
    final courses = teacherDemoCourses.where((course) {
      if (!assignedCourseIds.contains(course.$1)) return false;
      final batches = teacherDemoBatches
          .where((batch) => batch.courseId == course.$1)
          .map((batch) => batch.name)
          .join(' ');
      return '$batches ${course.$2}'.toLowerCase().contains(query);
    }).toList();
    final selectedCourse =
        courses.where((course) => course.$1 == _selectedCourseId).firstOrNull ??
        (courses.isEmpty ? null : courses.first);
    final assignedBatches = teacherDemoBatches
        .where((batch) => batch.courseId == selectedCourse?.$1)
        .toList();

    return _TeacherPage(
      breadcrumb: 'Teacher  /  My Courses',
      title: 'My Courses',
      titleKey: const ValueKey('teacher-my-courses-title'),
      subtitle: 'Course metadata linked to your assigned batches.',
      activeModule: 'my-courses',
      onNavigate: widget.onNavigate,
      notice:
          'Assigned-course metadata only · Course and batch records are read-only',
      children: [
        _Panel(
          title: 'Assigned courses',
          subtitle: 'Only courses linked to your assigned batches are shown.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('teacher-course-search'),
                controller: _searchController,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded),
                  hintText: 'Search course or batch',
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          tooltip: 'Clear search',
                          onPressed: () => setState(_searchController.clear),
                          icon: const Icon(Icons.close_rounded),
                        ),
                ),
              ),
              const SizedBox(height: 12),
              if (courses.isEmpty)
                const _EmptyState(
                  icon: Icons.search_off_outlined,
                  title: 'No assigned courses match',
                  message: 'Try another course or batch search.',
                )
              else
                ...courses.map((course) {
                  final selected = course.$1 == selectedCourse?.$1;
                  final batchNames = teacherDemoBatches
                      .where((batch) => batch.courseId == course.$1)
                      .map((batch) => batch.name)
                      .join(', ');
                  return Card(
                    color: selected
                        ? Theme.of(context).colorScheme.primaryContainer
                        : null,
                    child: ListTile(
                      key: ValueKey('teacher-course-${course.$1}'),
                      selected: selected,
                      leading: const Icon(Icons.menu_book_outlined),
                      title: Text(course.$2),
                      subtitle: Text('Assigned batch: $batchNames'),
                      onTap: () =>
                          setState(() => _selectedCourseId = course.$1),
                    ),
                  );
                }),
              if (selectedCourse != null) ...[
                const SizedBox(height: 12),
                _Panel(
                  title: selectedCourse.$2,
                  subtitle: 'Read-only assigned course details',
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _MetadataDetail(
                        label: 'Course',
                        value: selectedCourse.$2,
                      ),
                      _MetadataDetail(
                        label: 'Assigned batches',
                        value: '${assignedBatches.length}',
                      ),
                      for (final batch in assignedBatches)
                        _MetadataDetail(label: 'Batch', value: batch.name),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class TeacherStudyMaterialsScreen extends ConsumerStatefulWidget {
  const TeacherStudyMaterialsScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherStudyMaterialsScreen> createState() =>
      _TeacherStudyMaterialsScreenState();
}

class _TeacherStudyMaterialsScreenState
    extends ConsumerState<TeacherStudyMaterialsScreen> {
  final _searchController = TextEditingController();
  String _courseFilter = '';
  String _batchFilter = '';
  String _typeFilter = '';
  String _selectedResourceId = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final data = ref.watch(teacherDemoStoreProvider);
    final batchById = {for (final batch in teacherDemoBatches) batch.id: batch};
    final allResources = data.contentResources
        .where((resource) => batchById.containsKey(resource.batchId))
        .toList();
    final query = _searchController.text.trim().toLowerCase();
    final materials = allResources.where((resource) {
      final batch = batchById[resource.batchId]!;
      return (_courseFilter.isEmpty || batch.courseId == _courseFilter) &&
          (_batchFilter.isEmpty || batch.id == _batchFilter) &&
          (_typeFilter.isEmpty || resource.type == _typeFilter) &&
          '${resource.name} ${resource.type} ${batch.courseName} ${batch.name}'
              .toLowerCase()
              .contains(query);
    }).toList();
    final selectedResource =
        materials
            .where((resource) => resource.id == _selectedResourceId)
            .firstOrNull ??
        (materials.isEmpty ? null : materials.first);

    return _TeacherPage(
      breadcrumb: 'Teacher  /  Study Materials',
      title: 'Study Materials',
      titleKey: const ValueKey('teacher-study-materials-title'),
      subtitle: 'Read-only resource metadata for assigned batches.',
      activeModule: 'study-materials',
      onNavigate: widget.onNavigate,
      notice:
          'Fictional assigned-batch metadata only · File access, downloads, uploads, and edits are unavailable',
      children: [
        _Panel(
          title: 'Find study materials',
          subtitle: 'Search and filter published resource metadata.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('teacher-study-material-search'),
                controller: _searchController,
                onChanged: (_) => setState(() => _selectedResourceId = ''),
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded),
                  hintText: 'Search name, type, course, or batch',
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          tooltip: 'Clear search',
                          onPressed: () => setState(() {
                            _searchController.clear();
                            _selectedResourceId = '';
                          }),
                          icon: const Icon(Icons.close_rounded),
                        ),
                ),
              ),
              const SizedBox(height: 8),
              _FilterGroup(
                title: 'Filter by assigned course',
                selected: _courseFilter,
                options: [('', 'All assigned courses'), ...teacherDemoCourses],
                onSelected: (value) => setState(() {
                  _courseFilter = value;
                  _batchFilter = '';
                  _selectedResourceId = '';
                }),
              ),
              const SizedBox(height: 6),
              _FilterGroup(
                title: 'Filter by assigned batch',
                selected: _batchFilter,
                options: [
                  ('', 'All assigned batches'),
                  ...teacherDemoBatches.map((batch) => (batch.id, batch.name)),
                ],
                onSelected: (value) => setState(() {
                  _batchFilter = value;
                  _selectedResourceId = '';
                }),
              ),
              const SizedBox(height: 6),
              _FilterGroup(
                title: 'Filter by resource type',
                selected: _typeFilter,
                options: const [
                  ('', 'All types'),
                  ('PDF', 'PDF'),
                  ('Worksheet', 'Worksheet'),
                ],
                onSelected: (value) => setState(() {
                  _typeFilter = value;
                  _selectedResourceId = '';
                }),
              ),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '${materials.length} of ${allResources.length} assigned resources',
                      key: const ValueKey('teacher-study-material-count'),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  TextButton.icon(
                    onPressed: () => setState(() {
                      _searchController.clear();
                      _courseFilter = '';
                      _batchFilter = '';
                      _typeFilter = '';
                      _selectedResourceId = '';
                    }),
                    icon: const Icon(Icons.filter_alt_off_outlined, size: 16),
                    label: const Text('Reset'),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (materials.isEmpty)
          const _EmptyState(
            icon: Icons.folder_open_outlined,
            title: 'No resource metadata matches',
            message: 'Try another search or filter.',
          )
        else
          _Panel(
            title: 'Assigned resource metadata',
            subtitle: 'Resource names and types only; no file is available.',
            child: Column(
              children: [
                for (final resource in materials)
                  Card(
                    color: resource.id == selectedResource?.id
                        ? Theme.of(context).colorScheme.primaryContainer
                        : null,
                    child: ListTile(
                      key: ValueKey('teacher-material-${resource.id}'),
                      selected: resource.id == selectedResource?.id,
                      leading: const Icon(Icons.description_outlined),
                      title: Text(resource.name),
                      subtitle: Text(
                        '${resource.type} · ${_batchFor(resource.batchId).courseName} · ${_batchFor(resource.batchId).name}\nFile access unavailable',
                      ),
                      isThreeLine: true,
                      onTap: () =>
                          setState(() => _selectedResourceId = resource.id),
                    ),
                  ),
                if (selectedResource != null) ...[
                  const SizedBox(height: 8),
                  _Panel(
                    title: 'Read-only details',
                    subtitle: selectedResource.name,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _MetadataDetail(
                          label: 'Type',
                          value: selectedResource.type,
                        ),
                        _MetadataDetail(
                          label: 'Course',
                          value: _batchFor(selectedResource.batchId).courseName,
                        ),
                        _MetadataDetail(
                          label: 'Assigned batch',
                          value: _batchFor(selectedResource.batchId).name,
                        ),
                        const _MetadataDetail(
                          label: 'File access',
                          value: 'Unavailable',
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
      ],
    );
  }
}

class _MetadataDetail extends StatelessWidget {
  const _MetadataDetail({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 110,
            child: Text(label, style: Theme.of(context).textTheme.bodySmall),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }
}

String _monthKey(DateTime date) =>
    '${date.year}-${date.month.toString().padLeft(2, '0')}';

class _TeacherPage extends StatelessWidget {
  const _TeacherPage({
    required this.breadcrumb,
    required this.title,
    required this.titleKey,
    required this.subtitle,
    required this.activeModule,
    required this.onNavigate,
    required this.notice,
    required this.children,
  });

  final String breadcrumb;
  final String title;
  final Key titleKey;
  final String subtitle;
  final String activeModule;
  final ValueChanged<String> onNavigate;
  final String notice;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: responsivePagePadding(context),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1050),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                breadcrumb.toUpperCase(),
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  letterSpacing: .8,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                title,
                key: titleKey,
                style: Theme.of(
                  context,
                ).textTheme.titleLarge?.copyWith(fontSize: 22, height: 1.15),
              ),
              const SizedBox(height: 4),
              Text(subtitle, style: Theme.of(context).textTheme.bodyMedium),
              const SizedBox(height: 6),
              _NoticeBanner(notice),
              const SizedBox(height: 7),
              ...children,
              const SizedBox(height: 8),
              Text(
                'Local records · not institution-verified',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NoticeBanner extends StatelessWidget {
  const _NoticeBanner(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    final color = Theme.of(context).colorScheme.primary;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        border: Border.all(color: color.withValues(alpha: 0.2)),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          Icon(Icons.info_outline, size: 18, color: color),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text, style: Theme.of(context).textTheme.bodySmall),
          ),
        ],
      ),
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({
    required this.label,
    required this.value,
    required this.detail,
    required this.icon,
    required this.color,
  });

  final String label;
  final String value;
  final String detail;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = constraints.maxWidth < 360 ? 2 : 3;
        final width = ((constraints.maxWidth - 10 * (columns - 1)) / columns)
            .clamp(0.0, 240.0)
            .toDouble();
        return SizedBox(
          width: width,
          child: Card(
            color: color.withValues(alpha: 0.08),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: BorderSide(color: color.withValues(alpha: 0.24)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(9),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(icon, color: color, size: 20),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(
                          label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.labelLarge
                              ?.copyWith(
                                color: color,
                                fontWeight: FontWeight.w700,
                              ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 5),
                  Text(
                    value,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      color: color,
                      fontWeight: FontWeight.w700,
                      fontSize: 22,
                      height: 1,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    detail,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      color: color.withValues(alpha: .1),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Text(
      label,
      style: Theme.of(context).textTheme.labelSmall?.copyWith(
        color: color,
        fontWeight: FontWeight.w700,
      ),
    ),
  );
}

class _SelfAttendanceHistoryRow extends StatelessWidget {
  const _SelfAttendanceHistoryRow({
    required this.status,
    required this.date,
    required this.time,
  });

  final String status;
  final String date;
  final String time;

  @override
  Widget build(BuildContext context) {
    final present = status == 'present';
    final color = present ? const Color(0xFF16845B) : const Color(0xFFD64B55);
    return ListTile(
      dense: true,
      contentPadding: EdgeInsets.zero,
      leading: Icon(
        present ? Icons.check_circle_rounded : Icons.cancel_rounded,
        color: color,
        size: 20,
      ),
      title: Text(date, style: Theme.of(context).textTheme.labelLarge),
      subtitle: Text(time, style: Theme.of(context).textTheme.bodySmall),
      trailing: _StatusBadge(
        label: present ? 'Present' : 'Absent',
        color: color,
      ),
    );
  }
}

class _RosterProgress extends StatelessWidget {
  const _RosterProgress({
    required this.learnerCount,
    required this.markedCount,
  });

  final int learnerCount;
  final int markedCount;

  @override
  Widget build(BuildContext context) {
    final remaining = (learnerCount - markedCount).clamp(0, learnerCount);
    return Wrap(
      spacing: 12,
      runSpacing: 4,
      children: [
        _RosterStat(
          icon: Icons.groups_2_outlined,
          value: '$learnerCount learners',
        ),
        _RosterStat(
          icon: Icons.check_circle_outline,
          value: '$markedCount marked',
        ),
        if (remaining > 0)
          _RosterStat(
            icon: Icons.pending_outlined,
            value: '$remaining remaining',
          ),
      ],
    );
  }
}

class _RosterStat extends StatelessWidget {
  const _RosterStat({required this.icon, required this.value});

  final IconData icon;
  final String value;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Icon(icon, size: 15, color: Theme.of(context).colorScheme.primary),
      const SizedBox(width: 5),
      Text(value, style: Theme.of(context).textTheme.bodySmall),
    ],
  );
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
    return SizedBox(
      width: double.infinity,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 3),
              Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 7),
              child,
            ],
          ),
        ),
      ),
    );
  }
}

class _FilterGroup extends StatelessWidget {
  const _FilterGroup({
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
    final colors = Theme.of(context).colorScheme;
    final groupKey = title.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '-');
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: Theme.of(
            context,
          ).textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 4),
        SizedBox(
          height: 38,
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (var index = 0; index < options.length; index++) ...[
                  if (index > 0) const SizedBox(width: 7),
                  _buildOption(context, colors, groupKey, options[index]),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildOption(
    BuildContext context,
    ColorScheme colors,
    String groupKey,
    (String, String) option,
  ) {
    final active = selected == option.$1;
    return ChoiceChip(
      key: ValueKey(
        'teacher-choice-$groupKey-${option.$1.isEmpty ? 'all' : option.$1}',
      ),
      label: Text(option.$2),
      selected: active,
      onSelected: (_) => onSelected(option.$1),
      selectedColor: colors.primary.withValues(alpha: 0.15),
      labelStyle: TextStyle(
        color: active ? colors.onPrimaryContainer : colors.onSurfaceVariant,
        fontSize: 11,
        fontWeight: FontWeight.w600,
      ),
      visualDensity: VisualDensity.compact,
    );
  }
}

class _SessionSelector extends StatelessWidget {
  const _SessionSelector({
    required this.sessions,
    required this.selectedId,
    required this.onSelected,
  });

  final List<LocalTeacherSession> sessions;
  final String? selectedId;
  final ValueChanged<LocalTeacherSession> onSelected;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 38,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            for (var index = 0; index < sessions.length; index++) ...[
              if (index > 0) const SizedBox(width: 7),
              _sessionChip(context, sessions[index]),
            ],
          ],
        ),
      ),
    );
  }

  Widget _sessionChip(BuildContext context, LocalTeacherSession session) {
    final selected = session.id == selectedId;
    return ChoiceChip(
      key: ValueKey('attendance-session-${session.id}'),
      label: Text(
        '${_formatDate(context, session.date)} · ${session.batchName}',
      ),
      selected: selected,
      onSelected: (_) => onSelected(session),
      visualDensity: VisualDensity.compact,
    );
  }
}

class _SessionDetails extends StatelessWidget {
  const _SessionDetails({required this.session});

  final LocalTeacherSession session;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: colors.primaryContainer.withValues(alpha: .45),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(session.topic, style: Theme.of(context).textTheme.labelLarge),
          const SizedBox(height: 2),
          Text(
            '${session.courseName} · ${session.batchName}',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: 7),
          Wrap(
            spacing: 14,
            runSpacing: 4,
            children: [
              _SessionMeta(
                icon: Icons.calendar_today_outlined,
                label: _formatDate(context, session.date),
              ),
              _SessionMeta(
                icon: Icons.schedule_rounded,
                label:
                    '${_formatTime(context, _parseTime(session.startTime))} – ${_formatTime(context, _parseTime(session.endTime))}',
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SessionMeta extends StatelessWidget {
  const _SessionMeta({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Icon(icon, size: 14, color: Theme.of(context).colorScheme.primary),
      const SizedBox(width: 5),
      Text(label, style: Theme.of(context).textTheme.labelSmall),
    ],
  );
}

class _AttendanceMarkRow extends StatelessWidget {
  const _AttendanceMarkRow({
    required this.learner,
    required this.course,
    required this.batch,
    required this.saved,
    required this.selected,
    required this.onSelected,
  });

  final String learner;
  final String course;
  final String batch;
  final TeacherAttendanceStatus? saved;
  final TeacherAttendanceStatus? selected;
  final ValueChanged<TeacherAttendanceStatus> onSelected;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(learner, style: Theme.of(context).textTheme.labelLarge),
              const SizedBox(height: 2),
              Text(
                '$course · $batch',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              Text(
                saved == null
                    ? 'Not marked yet'
                    : 'Saved mark: ${_statusLabel(saved!)}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 5),
              Wrap(
                spacing: 8,
                children: TeacherAttendanceStatus.values.map((status) {
                  final label = _statusLabel(status);
                  return ChoiceChip(
                    key: ValueKey(
                      'attendance-mark-${learner.replaceAll(' ', '-')}-${status.name}',
                    ),
                    label: Text(label),
                    selected: selected == status,
                    onSelected: (_) => onSelected(status),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HistoryCard extends StatelessWidget {
  const _HistoryCard({
    super.key,
    required this.title,
    required this.detail,
    required this.meta,
    this.selected = false,
    this.onTap,
  });

  final String title;
  final String detail;
  final String meta;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            border: Border.all(
              color: selected ? colors.primary : Colors.transparent,
              width: selected ? 2 : 0,
            ),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: Theme.of(context).textTheme.labelLarge),
              const SizedBox(height: 3),
              Text(detail, style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 2),
              Text(meta, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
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
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 130,
            child: Text(label, style: Theme.of(context).textTheme.bodySmall),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: SelectableText(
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
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: colors.surfaceContainerHighest.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        children: [
          Icon(icon, size: 26, color: colors.primary),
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

class _InlineMessage extends StatelessWidget {
  const _InlineMessage(this.text, {this.isError = false});

  final String text;
  final bool isError;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Text(
      text,
      key: ValueKey(
        isError ? 'teacher-workflow-error' : 'teacher-workflow-notice',
      ),
      style: Theme.of(context).textTheme.bodySmall?.copyWith(
        color: isError ? colors.error : colors.primary,
      ),
    );
  }
}

class _LiveClassDraft {
  const _LiveClassDraft({
    required this.batchId,
    required this.title,
    required this.date,
    required this.startTime,
    required this.endTime,
    required this.joinUrl,
  });

  final String batchId;
  final String title;
  final DateTime date;
  final TimeOfDay startTime;
  final TimeOfDay endTime;
  final String joinUrl;
}

class _LiveClassFormDialog extends StatefulWidget {
  const _LiveClassFormDialog({required this.assignedBatches, this.existing});

  final List<LocalTeacherAssignedBatch> assignedBatches;
  final LocalTeacherLiveClass? existing;

  @override
  State<_LiveClassFormDialog> createState() => _LiveClassFormDialogState();
}

class _LiveClassFormDialogState extends State<_LiveClassFormDialog> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _titleController;
  late final TextEditingController _linkController;
  late String _batchId;
  late DateTime _date;
  late TimeOfDay _startTime;
  late TimeOfDay _endTime;
  String _validationError = '';

  @override
  void initState() {
    super.initState();
    final existing = widget.existing;
    _titleController = TextEditingController(text: existing?.title ?? '');
    _linkController = TextEditingController(text: existing?.joinUrl ?? '');
    _batchId = existing?.batchId ?? widget.assignedBatches.first.id;
    _date = existing?.date ?? DateUtils.dateOnly(DateTime.now());
    _startTime = existing == null
        ? const TimeOfDay(hour: 17, minute: 0)
        : _parseTime(existing.startTime);
    _endTime = existing == null
        ? const TimeOfDay(hour: 18, minute: 0)
        : _parseTime(existing.endTime);
  }

  @override
  void dispose() {
    _titleController.dispose();
    _linkController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final existing = widget.existing;
    final batch = widget.assignedBatches.firstWhere(
      (item) => item.id == _batchId,
    );
    final width = MediaQuery.sizeOf(context).width - 72;
    return AlertDialog(
      title: Text(
        existing == null ? 'Schedule a Live Class' : 'Edit session details',
      ),
      content: SizedBox(
        width: width.clamp(280, 540),
        child: SingleChildScrollView(
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Assigned batch',
                  style: Theme.of(context).textTheme.labelLarge,
                ),
                const SizedBox(height: 6),
                if (existing != null)
                  InputDecorator(
                    decoration: const InputDecoration(
                      border: OutlineInputBorder(),
                    ),
                    child: Text('${batch.name} · ${batch.courseName}'),
                  )
                else
                  Wrap(
                    spacing: 8,
                    children: widget.assignedBatches
                        .map(
                          (option) => ChoiceChip(
                            key: ValueKey('live-class-batch-${option.id}'),
                            label: Text(
                              '${option.name} · ${option.courseName}',
                            ),
                            selected: _batchId == option.id,
                            onSelected: (_) =>
                                setState(() => _batchId = option.id),
                          ),
                        )
                        .toList(),
                  ),
                const SizedBox(height: 12),
                TextFormField(
                  key: const ValueKey('live-class-title-field'),
                  controller: _titleController,
                  maxLength: 100,
                  onChanged: (_) {
                    if (_validationError.isNotEmpty) {
                      setState(() => _validationError = '');
                    }
                  },
                  decoration: const InputDecoration(
                    labelText: 'Session title',
                    hintText: 'Session title',
                  ),
                  validator: (value) {
                    final title = value?.trim() ?? '';
                    if (title.isEmpty) return 'Enter a session title.';
                    if (title.length > 100) {
                      return 'Use 100 characters or fewer.';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 8),
                Text('Date', style: Theme.of(context).textTheme.labelLarge),
                const SizedBox(height: 6),
                OutlinedButton.icon(
                  key: const ValueKey('live-class-date-picker'),
                  onPressed: _pickDate,
                  icon: const Icon(Icons.calendar_today_outlined),
                  label: Text(
                    MaterialLocalizations.of(context).formatMediumDate(_date),
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    OutlinedButton(
                      key: const ValueKey('live-class-start-time-picker'),
                      onPressed: () => _pickTime(isStart: true),
                      child: Text(
                        'Start ${MaterialLocalizations.of(context).formatTimeOfDay(_startTime)}',
                      ),
                    ),
                    OutlinedButton(
                      key: const ValueKey('live-class-end-time-picker'),
                      onPressed: () => _pickTime(isStart: false),
                      child: Text(
                        'End ${MaterialLocalizations.of(context).formatTimeOfDay(_endTime)}',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                TextFormField(
                  key: const ValueKey('live-class-link-field'),
                  controller: _linkController,
                  keyboardType: TextInputType.url,
                  onChanged: (_) {
                    if (_validationError.isNotEmpty) {
                      setState(() => _validationError = '');
                    }
                  },
                  decoration: const InputDecoration(
                    labelText: 'External joining link (optional)',
                    hintText: 'https://…',
                  ),
                  validator: (value) => _isSafeHttpsUrl(value?.trim() ?? '')
                      ? null
                      : 'Joining links must use HTTPS and cannot include embedded credentials.',
                ),
                const SizedBox(height: 4),
                Text(
                  'Use an HTTPS link without embedded credentials. No provider or built-in video is configured.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                if (_validationError.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  _InlineMessage(_validationError, isError: true),
                ],
              ],
            ),
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancel'),
        ),
        FilledButton(
          key: const ValueKey('live-class-save'),
          onPressed: _save,
          child: const Text('Save session details'),
        ),
      ],
    );
  }

  Future<void> _pickDate() async {
    final value = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
    );
    if (value != null && mounted) {
      setState(() => _date = DateUtils.dateOnly(value));
    }
  }

  Future<void> _pickTime({required bool isStart}) async {
    final value = await showTimePicker(
      context: context,
      initialTime: isStart ? _startTime : _endTime,
    );
    if (value != null && mounted) {
      setState(() {
        if (isStart) {
          _startTime = value;
        } else {
          _endTime = value;
        }
      });
    }
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;
    final joinUrl = _linkController.text.trim();
    if (!_isSafeHttpsUrl(joinUrl)) {
      setState(
        () => _validationError =
            'Joining links must use HTTPS and cannot include embedded credentials.',
      );
      return;
    }
    if (_toMinutes(_endTime) <= _toMinutes(_startTime)) {
      setState(
        () => _validationError = 'The end time must be after the start time.',
      );
      return;
    }
    Navigator.of(context).pop(
      _LiveClassDraft(
        batchId: _batchId,
        title: _titleController.text.trim(),
        date: _date,
        startTime: _startTime,
        endTime: _endTime,
        joinUrl: joinUrl,
      ),
    );
  }
}

bool _isSafeHttpsUrl(String value) {
  if (value.isEmpty) return true;
  final uri = Uri.tryParse(value);
  return uri != null &&
      uri.scheme == 'https' &&
      uri.hasAuthority &&
      uri.host.isNotEmpty &&
      uri.userInfo.isEmpty;
}

int _toMinutes(TimeOfDay value) => value.hour * 60 + value.minute;

TeacherDemoBatch _batchFor(String batchId) {
  return teacherDemoBatches.firstWhere(
    (batch) => batch.id == batchId,
    orElse: () => teacherDemoBatches.first,
  );
}

TimeOfDay _parseTime(String value) {
  final parts = value.split(':');
  return TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
}

String _timeKey(TimeOfDay value) =>
    '${value.hour.toString().padLeft(2, '0')}:${value.minute.toString().padLeft(2, '0')}';

String _statusLabel(TeacherAttendanceStatus? status) {
  return switch (status) {
    TeacherAttendanceStatus.present => 'Present',
    TeacherAttendanceStatus.absent => 'Absent',
    null => 'Not marked yet',
  };
}

String _dateKey(DateTime date) =>
    '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';

String _formatDate(BuildContext context, DateTime date) =>
    MaterialLocalizations.of(context).formatMediumDate(date);

String _formatTime(BuildContext context, TimeOfDay time) =>
    MaterialLocalizations.of(context).formatTimeOfDay(time);

String _formatMarkedAt(BuildContext context, String value) {
  final date = DateTime.tryParse(value)?.toLocal();
  if (date == null) return value;
  final localizations = MaterialLocalizations.of(context);
  return '${localizations.formatMediumDate(date)} · ${localizations.formatTimeOfDay(TimeOfDay.fromDateTime(date))}';
}

String _monthLabel(BuildContext context, String month) {
  final parts = month.split('-');
  return MaterialLocalizations.of(
    context,
  ).formatMonthYear(DateTime(int.parse(parts[0]), int.parse(parts[1])));
}
