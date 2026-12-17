import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sqflite/sqflite.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';
import '../auth/auth_session_provider.dart';
import '../auth/local_login_service.dart';
import 'package:url_launcher/url_launcher.dart';

import 'teacher_demo_store.dart';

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
          data: (data) => _buildAttendance(context, data),
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) => Center(
            child: Text('Unable to load assigned attendance data: $error'),
          ),
        );
  }

  Widget _buildAttendance(
    BuildContext context,
    LocalTeacherOperationsData data,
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
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            _SummaryCard(
              label: 'Assigned sessions',
              value: '${data.sessions.length}',
              detail: 'Existing sessions only',
            ),
            _SummaryCard(
              label: 'Attendance marks',
              value: '${presentCount + absentCount}',
              detail: '$presentCount present · $absentCount absent',
            ),
            _SummaryCard(
              label: 'Assigned learners',
              value: '${data.learners.length}',
              detail: 'Names withheld',
            ),
          ],
        ),
        const SizedBox(height: 12),
        _Panel(
          title: 'Attendance marking',
          subtitle: 'Present/Absent for existing assigned-batch sessions',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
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
              const SizedBox(height: 10),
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
              const SizedBox(height: 10),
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
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('teacher-attendance-search'),
                controller: _searchController,
                onChanged: (_) => setState(() {
                  _selectedSessionId = '';
                  _resetDraft();
                }),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search topic, batch, course, or date',
                ),
              ),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: TextButton(
                  key: const ValueKey('teacher-attendance-clear-filters'),
                  onPressed: _clearFilters,
                  child: const Text('Clear filters'),
                ),
              ),
              Text(
                '${sessions.length} matching assigned session${sessions.length == 1 ? '' : 's'}',
                key: const ValueKey('teacher-attendance-result-count'),
                style: Theme.of(context).textTheme.bodySmall,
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
              const SizedBox(height: 10),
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
              const SizedBox(height: 10),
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
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('teacher-live-class-search'),
                controller: _searchController,
                onChanged: (_) => setState(() => _selectedId = ''),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search title, course, batch, date, or link',
                ),
              ),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: TextButton(
                  key: const ValueKey('teacher-live-class-clear-filters'),
                  onPressed: _clearFilters,
                  child: const Text('Clear filters'),
                ),
              ),
              Text(
                '${classes.length} matching assigned session${classes.length == 1 ? '' : 's'}',
                key: const ValueKey('teacher-live-class-result-count'),
                style: Theme.of(context).textTheme.bodySmall,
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
      subtitle: 'Read-only assignment metadata for your assigned batches.',
      activeModule: 'assignments',
      onNavigate: widget.onNavigate,
      notice:
          'Assigned-batch metadata only · Student submissions and grading details are unavailable',
      children: [
        _Panel(
          title: 'Assignments',
          subtitle:
              '${assignments.length} of ${allAssignments.length} assigned-batch assignments',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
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
              const SizedBox(height: 10),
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
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('teacher-assignment-search'),
                controller: _searchController,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search title, course, batch, or due date',
                ),
              ),
              Wrap(
                spacing: 10,
                runSpacing: 4,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text(
                    '${assignments.length} matching assigned assignment${assignments.length == 1 ? '' : 's'}',
                    key: const ValueKey('teacher-assignment-result-count'),
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  TextButton(
                    key: const ValueKey('teacher-assignment-clear-filters'),
                    onPressed: _clearFilters,
                    child: const Text('Clear filters'),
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
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        key: const ValueKey('teacher-assignment-review'),
                        onPressed: null,
                        icon: const Icon(Icons.lock_outline),
                        label: const Text('Review submissions'),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 4),
              Text(
                'Submission content, grading, uploads, edits, and individual student details remain unavailable.',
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
                            decoration: const InputDecoration(
                              prefixIcon: Icon(Icons.search),
                              hintText: 'Search topics or modules',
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
                        : '${selectedBatch.name} · Published demo metadata only',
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
                            prefixIcon: const Icon(Icons.search),
                            hintText: 'Search $_activeTab metadata',
                          ),
                        ),
                        const SizedBox(height: 8),
                        if (selectedModule == null)
                          _EmptyState(
                            icon: Icons.menu_book_outlined,
                            title: 'No published content metadata',
                            message:
                                'No published demo metadata is available for this assigned batch.',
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
                          'Fictional local-demo metadata only. Unpublished content and lesson text are withheld; file access and authoring are disabled.',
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
    final data = ref.watch(teacherDemoStoreProvider);
    final query = _searchController.text.trim().toLowerCase();
    final batches = teacherDemoBatches.where((batch) {
      return (_courseFilter.isEmpty || batch.courseId == _courseFilter) &&
          '${batch.name} ${batch.courseName}'.toLowerCase().contains(query);
    }).toList();

    return _TeacherPage(
      breadcrumb: 'Teacher  /  My Batches',
      title: 'My Batches',
      titleKey: const ValueKey('teacher-my-batches-title'),
      subtitle: 'Read-only batch details linked to your assignments.',
      activeModule: 'my-batches',
      onNavigate: widget.onNavigate,
      notice:
          'Assigned batches only · Anonymized totals · No student identifiers or batch edits',
      children: [
        _Panel(
          title: 'Find assigned batches',
          subtitle: 'Search and filter batches linked to your Teacher account.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _FilterGroup(
                title: 'Filter by assigned course',
                selected: _courseFilter,
                options: [('', 'All assigned courses'), ...teacherDemoCourses],
                onSelected: (value) => setState(() => _courseFilter = value),
              ),
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('teacher-batch-search'),
                controller: _searchController,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search batch or course',
                ),
              ),
              const SizedBox(height: 8),
              Text(
                '${batches.length} of ${teacherDemoBatches.length} assigned batches',
                key: const ValueKey('teacher-batch-result-count'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (batches.isEmpty)
          const _EmptyState(
            icon: Icons.search_off_outlined,
            title: 'No assigned batches match',
            message: 'Try another search or course filter.',
          )
        else
          ...batches.map((batch) {
            final sessions = data.sessions
                .where((session) => session.batchId == batch.id)
                .length;
            return _Panel(
              title: batch.name,
              subtitle: batch.courseName,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _MetadataDetail(label: 'Course', value: batch.courseName),
                  _MetadataDetail(
                    label: 'Assigned learners',
                    value: '${data.learners.length}',
                  ),
                  _MetadataDetail(
                    label: 'Recorded sessions',
                    value: '$sessions',
                  ),
                  Text(
                    'Schedule presence is derived from existing session records; no recurrence or batch status is inferred.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            );
          }),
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
  final _searchController = TextEditingController();
  String _courseFilter = '';
  String _batchFilter = '';
  String _monthFilter = '';
  String _selectedSessionId = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final data = ref.watch(teacherOperationsDataProvider).asData?.value;
    final assignedBatches =
        data?.batches ?? const <LocalTeacherAssignedBatch>[];
    final assignedSessions = data?.sessions ?? const <LocalTeacherSession>[];
    final assignedBatchIds = assignedBatches.map((batch) => batch.id).toSet();
    final filteredBatches = assignedBatches
        .where(
          (batch) => _courseFilter.isEmpty || batch.courseId == _courseFilter,
        )
        .toList();
    final months =
        assignedSessions
            .where((session) => assignedBatchIds.contains(session.batchId))
            .map((session) => _monthKey(session.date))
            .toSet()
            .toList()
          ..sort((left, right) => right.compareTo(left));
    final query = _searchController.text.trim().toLowerCase();
    final sessions = assignedSessions.where((session) {
      if (!assignedBatchIds.contains(session.batchId)) return false;
      return (_courseFilter.isEmpty || session.courseId == _courseFilter) &&
          (_batchFilter.isEmpty || session.batchId == _batchFilter) &&
          (_monthFilter.isEmpty || _monthKey(session.date) == _monthFilter) &&
          '${session.topic} ${_dateKey(session.date)} ${session.courseName} ${session.batchName}'
              .toLowerCase()
              .contains(query);
    }).toList()..sort((left, right) => left.date.compareTo(right.date));
    final selectedSession =
        sessions
            .where((session) => session.id == _selectedSessionId)
            .firstOrNull ??
        (sessions.isEmpty ? null : sessions.first);

    return _TeacherPage(
      breadcrumb: 'Teacher  /  My Timetable',
      title: 'My Timetable',
      titleKey: const ValueKey('teacher-my-timetable-title'),
      subtitle: 'Read-only session schedule for assigned batches.',
      activeModule: 'my-timetable',
      onNavigate: widget.onNavigate,
      notice:
          'Assigned sessions only · Existing dates and times · No recurrence or timezone is inferred',
      children: [
        _Panel(
          title: 'Find scheduled sessions',
          subtitle: 'Search and filter existing assigned-batch sessions.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _FilterGroup(
                title: 'Filter by assigned course',
                selected: _courseFilter,
                options: [
                  ('', 'All assigned courses'),
                  ...{
                    for (final batch in assignedBatches)
                      batch.courseId: batch.courseName,
                  }.entries.map((entry) => (entry.key, entry.value)),
                ],
                onSelected: (value) => setState(() {
                  _courseFilter = value;
                  _batchFilter = '';
                  _selectedSessionId = '';
                }),
              ),
              const SizedBox(height: 10),
              _FilterGroup(
                title: 'Filter by assigned batch',
                selected: _batchFilter,
                options: [
                  ('', 'All assigned batches'),
                  ...filteredBatches.map((batch) => (batch.id, batch.name)),
                ],
                onSelected: (value) => setState(() {
                  _batchFilter = value;
                  _selectedSessionId = '';
                }),
              ),
              const SizedBox(height: 10),
              _FilterGroup(
                title: 'Filter by month',
                selected: _monthFilter,
                options: [
                  ('', 'All months'),
                  ...months.map(
                    (month) => (month, _monthLabel(context, month)),
                  ),
                ],
                onSelected: (value) => setState(() {
                  _monthFilter = value;
                  _selectedSessionId = '';
                }),
              ),
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('teacher-timetable-search'),
                controller: _searchController,
                onChanged: (_) => setState(() => _selectedSessionId = ''),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search topic, course, batch, or date',
                ),
              ),
              const SizedBox(height: 8),
              Text(
                '${sessions.length} matching assigned sessions',
                key: const ValueKey('teacher-timetable-result-count'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (sessions.isEmpty)
          const _EmptyState(
            icon: Icons.event_busy_outlined,
            title: 'No sessions match these filters',
            message: 'Try another search or clear the filters.',
          )
        else
          _Panel(
            title: 'Assigned sessions',
            subtitle: 'Recorded schedule details only.',
            child: Column(
              children: [
                for (final session in sessions)
                  Card(
                    color: session.id == selectedSession?.id
                        ? Theme.of(context).colorScheme.primaryContainer
                        : null,
                    child: ListTile(
                      key: ValueKey('teacher-timetable-${session.id}'),
                      selected: session.id == selectedSession?.id,
                      leading: const Icon(Icons.event_outlined),
                      title: Text(session.topic),
                      subtitle: Text(
                        '${session.courseName} · ${session.batchName}\n${_formatDate(context, session.date)} · ${_formatTime(context, _parseTime(session.startTime))} – ${_formatTime(context, _parseTime(session.endTime))}',
                      ),
                      isThreeLine: true,
                      onTap: () =>
                          setState(() => _selectedSessionId = session.id),
                    ),
                  ),
                if (selectedSession != null) ...[
                  const SizedBox(height: 8),
                  _Panel(
                    title: 'Session details',
                    subtitle: selectedSession.topic,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _MetadataDetail(
                          label: 'Assigned batch',
                          value: selectedSession.batchName,
                        ),
                        _MetadataDetail(
                          label: 'Date',
                          value: _formatDate(context, selectedSession.date),
                        ),
                        _MetadataDetail(
                          label: 'Time',
                          value:
                              '${_formatTime(context, _parseTime(selectedSession.startTime))} – ${_formatTime(context, _parseTime(selectedSession.endTime))}',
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
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search course or batch',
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
              const SizedBox(height: 10),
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
              const SizedBox(height: 10),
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
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('teacher-study-material-search'),
                controller: _searchController,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search name, type, course, or batch',
                ),
              ),
              const SizedBox(height: 8),
              Text(
                '${materials.length} of ${allResources.length} assigned resources',
                key: const ValueKey('teacher-study-material-count'),
                style: Theme.of(context).textTheme.bodySmall,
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
      padding: responsivePagePadding(context),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1050),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(breadcrumb, style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 10),
              Text(
                title,
                key: titleKey,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 4),
              Text(subtitle, style: Theme.of(context).textTheme.bodyMedium),
              const SizedBox(height: 10),
              _NoticeBanner(notice),
              const SizedBox(height: 10),
              ...children,
              const SizedBox(height: 10),
              Text(
                'Skillora Institute ERP · Local demo data only',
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
  });

  final String label;
  final String value;
  final String detail;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth < 520
            ? (constraints.maxWidth - 10) / 2
            : 190.0;
        return SizedBox(
          width: width,
          child: Card(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          label,
                          style: Theme.of(context).textTheme.labelLarge,
                        ),
                        const SizedBox(height: 2),
                        Text(
                          detail,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(value, style: Theme.of(context).textTheme.titleLarge),
                ],
              ),
            ),
          ),
        );
      },
    );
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
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 3),
            Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 10),
            child,
          ],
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
        Text(title, style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 6),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: options.map((option) {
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
                color: active ? colors.primary : colors.onSurfaceVariant,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            );
          }).toList(),
        ),
      ],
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
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: sessions.map((session) {
        final selected = session.id == selectedId;
        return ChoiceChip(
          key: ValueKey('attendance-session-${session.id}'),
          label: Text(
            '${_formatDate(context, session.date)} · ${session.batchName}',
          ),
          selected: selected,
          onSelected: (_) => onSelected(session),
        );
      }).toList(),
    );
  }
}

class _SessionDetails extends StatelessWidget {
  const _SessionDetails({required this.session});

  final LocalTeacherSession session;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Theme.of(
          context,
        ).colorScheme.surfaceContainerHighest.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(
        '${session.topic} · ${session.courseName} · ${session.batchName} · ${_formatDate(context, session.date)} · ${_formatTime(context, _parseTime(session.startTime))} – ${_formatTime(context, _parseTime(session.endTime))}',
        style: Theme.of(context).textTheme.bodyMedium,
      ),
    );
  }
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
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(learner, style: Theme.of(context).textTheme.labelLarge),
            const SizedBox(height: 3),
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
            const SizedBox(height: 8),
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
      padding: const EdgeInsets.all(18),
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

String _monthLabel(BuildContext context, String month) {
  final parts = month.split('-');
  return MaterialLocalizations.of(
    context,
  ).formatMonthYear(DateTime(int.parse(parts[0]), int.parse(parts[1])));
}
