import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/skillora_brand.dart';

class TeacherStudentManagementScreen extends ConsumerStatefulWidget {
  const TeacherStudentManagementScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<TeacherStudentManagementScreen> createState() =>
      _TeacherStudentManagementScreenState();
}

class _TeacherStudentManagementScreenState
    extends ConsumerState<TeacherStudentManagementScreen> {
  final _searchController = TextEditingController();
  String _batchFilter = '';
  String _courseFilter = '';
  String _attendanceFilter = 'All';
  String _statusFilter = 'All';
  String _sort = 'Name (A-Z)';
  String? _selectedId;
  bool _filtersOpen = false;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  int _attendance(
    LocalTeacherRosterLearner learner,
    LocalTeacherOperationsData? operations,
  ) {
    if (operations == null) return 0;
    var present = 0;
    var total = 0;
    for (final marks in operations.attendance.values) {
      final status = marks[learner.displayName];
      if (status != null) {
        total++;
        if (status == 'present') present++;
      }
    }
    return total == 0 ? 0 : (present * 100 / total).round();
  }

  int _progress(
    LocalTeacherRosterLearner learner,
    LocalTeacherOperationsData? operations,
  ) => _attendance(learner, operations);

  @override
  Widget build(BuildContext context) {
    final asyncRoster = ref.watch(teacherStudentRosterProvider);
    final operations = ref.watch(teacherOperationsDataProvider).asData?.value;
    if (asyncRoster.isLoading) {
      return const Center(child: CircularProgressIndicator.adaptive());
    }
    if (asyncRoster.hasError) {
      return Center(
        child: Text('Unable to load assigned learners: ${asyncRoster.error}'),
      );
    }

    final learners = asyncRoster.value!;
    final query = _searchController.text.trim().toLowerCase();
    final filtered = learners.where((learner) {
      final matchesText =
          query.isEmpty ||
          '${learner.displayName} ${learner.courseName} ${learner.batchName}'
              .toLowerCase()
              .contains(query);
      final matchesBatch =
          _batchFilter.isEmpty || learner.batchName == _batchFilter;
      final matchesCourse =
          _courseFilter.isEmpty || learner.courseName == _courseFilter;
      final attendance = _attendance(learner, operations);
      final matchesAttendance = _attendanceFilter == 'All' ||
          (_attendanceFilter == '≥75%' && attendance >= 75) ||
          (_attendanceFilter == '<75%' && attendance < 75);
      final matchesStatus =
          _statusFilter == 'All' || _statusFilter == 'Active';
      return matchesText &&
          matchesBatch &&
          matchesCourse &&
          matchesAttendance &&
          matchesStatus;
    }).toList()
      ..sort((a, b) => _sort == 'Name (A-Z)'
          ? a.displayName.compareTo(b.displayName)
          : b.displayName.compareTo(a.displayName));

    final courses =
        learners.map((learner) => learner.courseName).toSet().toList()
          ..sort();
    final batches =
        learners.map((learner) => learner.batchName).toSet().toList()
          ..sort();
    final activeCount = learners.length;
    final selected = filtered
        .where((learner) => learner.id == _selectedId)
        .firstOrNull;

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(14, 6, 14, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'My Students',
                  key: ValueKey('teacher-my-students-title'),
                  style: TextStyle(
                    color: skilloraNavy,
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 3),
                const Text(
                  'View and manage students from your assigned batches',
                  style: TextStyle(color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: _StudentSummary(
                        icon: Icons.people_rounded,
                        value: '${learners.length}',
                        label: 'Total Students',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _StudentSummary(
                        icon: Icons.school_rounded,
                        value: '${operations?.batches.length ?? batches.length}',
                        label: 'Active Batches',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _SmallMetric(
                        icon: Icons.people_outline_rounded,
                        value: '${learners.length}',
                        label: 'Total',
                        color: const Color(0xFF2563EB),
                      ),
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: _SmallMetric(
                        icon: Icons.check_circle_outline_rounded,
                        value: '$activeCount',
                        label: 'Active',
                        color: const Color(0xFF16A34A),
                      ),
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: _SmallMetric(
                        icon: Icons.warning_amber_rounded,
                        value:
                            '${learners.where((l) => _attendance(l, operations) < 75).length}',
                        label: 'Attendance',
                        color: const Color(0xFFF59E0B),
                      ),
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: _SmallMetric(
                        icon: Icons.trending_down_rounded,
                        value:
                            '${learners.where((l) => _progress(l, operations) < 80).length}',
                        label: 'Need attention',
                        color: const Color(0xFFEF4444),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        key: const ValueKey('teacher-student-search'),
                        controller: _searchController,
                        onChanged: (_) => setState(() {}),
                        decoration: const InputDecoration(
                          prefixIcon: Icon(Icons.search_rounded),
                          hintText: 'Search student name or ID...',
                          filled: true,
                          fillColor: Colors.white,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filled(
                      key: const ValueKey('teacher-student-filter-toggle'),
                      onPressed: () =>
                          setState(() => _filtersOpen = !_filtersOpen),
                      icon: const Icon(Icons.tune_rounded),
                      style: IconButton.styleFrom(
                        backgroundColor: skilloraBlue,
                      ),
                    ),
                  ],
                ),
                if (_filtersOpen) ...[
                  const SizedBox(height: 8),
                  _FilterPanel(
                    batches: batches,
                    courses: courses,
                    batchFilter: _batchFilter,
                    courseFilter: _courseFilter,
                    attendanceFilter: _attendanceFilter,
                    statusFilter: _statusFilter,
                    sort: _sort,
                    onBatch: (value) => setState(() => _batchFilter = value),
                    onCourse: (value) => setState(() => _courseFilter = value),
                    onAttendance: (value) =>
                        setState(() => _attendanceFilter = value),
                    onStatus: (value) => setState(() => _statusFilter = value),
                    onSort: (value) => setState(() => _sort = value),
                    onReset: _clearFilters,
                  ),
                ],
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Students (${filtered.length})',
                        key: const ValueKey('teacher-student-result-count'),
                        style: const TextStyle(
                          color: skilloraNavy,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    PopupMenuButton<String>(
                      initialValue: _sort,
                      onSelected: (value) => setState(() => _sort = value),
                      itemBuilder: (_) => const [
                        PopupMenuItem(value: 'Name (A-Z)', child: Text('Name (A-Z)')),
                        PopupMenuItem(value: 'Name (Z-A)', child: Text('Name (Z-A)')),
                      ],
                      child: Text(
                        _sort,
                        style: const TextStyle(
                          color: skilloraNavy,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 7),
                if (filtered.isEmpty)
                  const _NoStudents()
                else
                  for (final learner in filtered)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: _LearnerRow(
                        learner: learner,
                        attendance: _attendance(learner, operations),
                        progress: _progress(learner, operations),
                        onTap: () => setState(() => _selectedId = learner.id),
                      ),
                    ),
                if (selected != null) ...[
                  const SizedBox(height: 8),
                  _StudentProfile(
                    learner: selected,
                    attendance: _attendance(selected, operations),
                    progress: _progress(selected, operations),
                    onClose: () => setState(() => _selectedId = null),
                    onAttendance: () => widget.onNavigate('attendance'),
                    onProgress: () => widget.onNavigate('my-courses'),
                    onAssignments: () => widget.onNavigate('assignments'),
                    onBatches: () => widget.onNavigate('my-batches'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _clearFilters() {
    _searchController.clear();
    setState(() {
      _batchFilter = '';
      _courseFilter = '';
      _attendanceFilter = 'All';
      _statusFilter = 'All';
      _sort = 'Name (A-Z)';
    });
  }
}

class _StudentSummary extends StatelessWidget {
  const _StudentSummary({
    required this.icon,
    required this.value,
    required this.label,
  });

  final IconData icon;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: skilloraBlue),
          const SizedBox(width: 5),
          Flexible(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  value,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFF64748B),
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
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

class _SmallMetric extends StatelessWidget {
  const _SmallMetric({
    required this.icon,
    required this.value,
    required this.label,
    required this.color,
  });

  final IconData icon;
  final String value;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      child: Column(
        children: [
          Icon(icon, color: color, size: 20),
          Text(
            value,
            style: TextStyle(
              color: color,
              fontWeight: FontWeight.w900,
            ),
          ),
          Text(
            label,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 8, color: Color(0xFF64748B)),
          ),
        ],
      ),
    );
  }
}

class _FilterPanel extends StatelessWidget {
  const _FilterPanel({
    required this.batches,
    required this.courses,
    required this.batchFilter,
    required this.courseFilter,
    required this.attendanceFilter,
    required this.statusFilter,
    required this.sort,
    required this.onBatch,
    required this.onCourse,
    required this.onAttendance,
    required this.onStatus,
    required this.onSort,
    required this.onReset,
  });

  final List<String> batches;
  final List<String> courses;
  final String batchFilter;
  final String courseFilter;
  final String attendanceFilter;
  final String statusFilter;
  final String sort;
  final ValueChanged<String> onBatch;
  final ValueChanged<String> onCourse;
  final ValueChanged<String> onAttendance;
  final ValueChanged<String> onStatus;
  final ValueChanged<String> onSort;
  final VoidCallback onReset;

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
        children: [
          DropdownButtonFormField<String>(
            initialValue: batchFilter.isEmpty ? null : batchFilter,
            decoration: const InputDecoration(labelText: 'Batch'),
            items: [
              const DropdownMenuItem(value: '', child: Text('All batches')),
              ...batches.map(
                (value) => DropdownMenuItem(value: value, child: Text(value)),
              ),
            ],
            onChanged: (value) => onBatch(value ?? ''),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            initialValue: courseFilter.isEmpty ? null : courseFilter,
            decoration: const InputDecoration(labelText: 'Course'),
            items: [
              const DropdownMenuItem(value: '', child: Text('All courses')),
              ...courses.map(
                (value) => DropdownMenuItem(value: value, child: Text(value)),
              ),
            ],
            onChanged: (value) => onCourse(value ?? ''),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            initialValue: attendanceFilter,
            decoration: const InputDecoration(labelText: 'Attendance'),
            items: const [
              DropdownMenuItem(value: 'All', child: Text('All')),
              DropdownMenuItem(value: '≥75%', child: Text('≥75%')),
              DropdownMenuItem(value: '<75%', child: Text('<75%')),
            ],
            onChanged: (value) => onAttendance(value ?? 'All'),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            initialValue: statusFilter,
            decoration: const InputDecoration(labelText: 'Student status'),
            items: const [
              DropdownMenuItem(value: 'All', child: Text('All')),
              DropdownMenuItem(value: 'Active', child: Text('Active')),
            ],
            onChanged: (value) => onStatus(value ?? 'All'),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            initialValue: sort,
            decoration: const InputDecoration(labelText: 'Sort by'),
            items: const [
              DropdownMenuItem(value: 'Name (A-Z)', child: Text('Name (A-Z)')),
              DropdownMenuItem(value: 'Name (Z-A)', child: Text('Name (Z-A)')),
            ],
            onChanged: (value) => onSort(value ?? 'Name (A-Z)'),
          ),
          const SizedBox(height: 10),
          OutlinedButton(onPressed: onReset, child: const Text('Reset filters')),
        ],
      ),
    );
  }
}

class _LearnerRow extends StatelessWidget {
  const _LearnerRow({
    required this.learner,
    required this.attendance,
    required this.progress,
    required this.onTap,
  });

  final LocalTeacherRosterLearner learner;
  final int attendance;
  final int progress;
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
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(13),
            border: Border.all(color: const Color(0xFFE1E7F0)),
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 22,
                backgroundColor: const Color(0xFFEAF1FF),
                foregroundColor: skilloraBlue,
                child: Text(
                  learner.displayName.isEmpty
                      ? '?'
                      : learner.displayName[0].toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      learner.displayName,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${learner.courseName} · ${learner.batchName}',
                      style: const TextStyle(
                        color: Color(0xFF64748B),
                        fontSize: 10,
                      ),
                    ),
                    Text(
                      '$attendance% attendance · $progress% progress',
                      style: const TextStyle(
                        color: Color(0xFF475569),
                        fontSize: 9,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right_rounded),
            ],
          ),
        ),
      ),
    );
  }
}

class _StudentProfile extends StatelessWidget {
  const _StudentProfile({
    required this.learner,
    required this.attendance,
    required this.progress,
    required this.onClose,
    required this.onAttendance,
    required this.onProgress,
    required this.onAssignments,
    required this.onBatches,
  });

  final LocalTeacherRosterLearner learner;
  final int attendance;
  final int progress;
  final VoidCallback onClose;
  final VoidCallback onAttendance;
  final VoidCallback onProgress;
  final VoidCallback onAssignments;
  final VoidCallback onBatches;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE1E7F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  learner.displayName,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              IconButton(
                tooltip: 'Close profile',
                onPressed: onClose,
                icon: const Icon(Icons.close_rounded),
              ),
            ],
          ),
          Text('${learner.courseName} · ${learner.batchName}',
              style: const TextStyle(color: Color(0xFF64748B))),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _ProfileMetric('$attendance%', 'Attendance'),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _ProfileMetric('$progress%', 'Progress'),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: onAttendance,
                child: const Text('View Attendance'),
              ),
              OutlinedButton(
                onPressed: onProgress,
                child: const Text('View Progress'),
              ),
              OutlinedButton(
                onPressed: onAssignments,
                child: const Text('Assignments'),
              ),
              FilledButton(
                onPressed: onBatches,
                child: const Text('View Batches'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ProfileMetric extends StatelessWidget {
  const _ProfileMetric(this.value, this.label);

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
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
            style: const TextStyle(fontSize: 9, color: Color(0xFF64748B)),
          ),
        ],
      ),
    );
  }
}

class _NoStudents extends StatelessWidget {
  const _NoStudents();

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
          Icon(Icons.search_off_rounded, color: skilloraBlue, size: 42),
          SizedBox(height: 8),
          Text(
            'No Students Found',
            style: TextStyle(
              color: skilloraNavy,
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(
            'Change filters or clear search.',
            style: TextStyle(color: Color(0xFF64748B), fontSize: 11),
          ),
        ],
      ),
    );
  }
}
