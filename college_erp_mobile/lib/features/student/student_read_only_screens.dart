import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';

import '../../data/local/models/learning_models.dart';
import '../../shared/ui/page_layout.dart';
import '../../data/local/providers.dart';
import '../../shared/services/local_pdf_service.dart';

class StudentReadOnlyScreen extends ConsumerStatefulWidget {
  const StudentReadOnlyScreen({
    super.key,
    required this.moduleId,
    required this.onNavigate,
  });

  final String moduleId;
  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<StudentReadOnlyScreen> createState() =>
      _StudentReadOnlyScreenState();
}

class _StudentReadOnlyScreenState extends ConsumerState<StudentReadOnlyScreen> {
  final _searchController = TextEditingController();
  String _course = '';
  String _batch = '';
  String _resourceType = '';
  DateTime? _dueDate;
  String _selectedAssignmentId = '';
  String _selectedMaterialId = '';

  bool get _isAssignments => widget.moduleId == 'assignments';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(studentWorkProvider)
        .when(
          data: (data) => _buildScreen(context, data),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load local Student work: $error'),
            ),
          ),
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
        );
  }

  Widget _buildScreen(BuildContext context, StudentWorkData data) {
    final title = _isAssignments ? 'Assignments' : 'Notes & Downloads';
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
              Text(
                _isAssignments
                    ? 'Open assignment PDFs and submit completed work for your enrolled courses.'
                    : 'Find published resources for your enrolled courses and batches.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 8),
              if (_isAssignments)
                _buildAssignments(context, data)
              else
                _buildMaterials(context, data),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAssignments(BuildContext context, StudentWorkData data) {
    final query = _searchController.text.trim().toLowerCase();
    final matchingAssignments = data.assignments.where((assignment) {
      final matchesText =
          query.isEmpty ||
          [
            assignment.title,
            assignment.courseName,
            assignment.batchName,
          ].any((value) => value.toLowerCase().contains(query));
      final matchesDate =
          _dueDate == null ||
          (assignment.dueAt != null &&
              DateUtils.isSameDay(assignment.dueAt, _dueDate));
      return matchesText &&
          matchesDate &&
          (_course.isEmpty || assignment.courseName == _course) &&
          (_batch.isEmpty || assignment.batchName == _batch);
    }).toList();
    final selectedAssignment = matchingAssignments
        .where((assignment) => assignment.id == _selectedAssignmentId)
        .firstOrNull;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SummaryPanel(
          eyebrow: 'ASSIGNMENT RECORDS',
          title: 'Coursework',
          detail: 'Assignments linked to your account are listed here.',
          stats: [
            ('${matchingAssignments.length}', 'Matching assignments'),
            ('${data.assignments.length}', 'Recorded assignments'),
            ('Account scope', 'Your enrollments'),
          ],
        ),
        const SizedBox(height: 12),
        _Panel(
          title: 'Find assignments',
          subtitle: 'Search and filter work linked to your enrollments.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('student-assignment-search'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                decoration:
                    const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Search title, course, or batch',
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
              Text('Course', style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 6),
              _ChoiceChips(
                selected: _course,
                options: [
                  ('', 'All courses'),
                  ...data.courses.map((course) => (course.name, course.name)),
                ],
                onSelected: (value) => setState(() {
                  _course = value;
                  _batch = '';
                }),
              ),
              const SizedBox(height: 10),
              Text('Batch', style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 6),
              _ChoiceChips(
                selected: _batch,
                options: [
                  ('', 'All batches'),
                  ...data.batches.map((batch) => (batch.name, batch.name)),
                ],
                onSelected: (value) => setState(() => _batch = value),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  OutlinedButton.icon(
                    key: const ValueKey('assignment-due-date-filter'),
                    onPressed: _pickDueDate,
                    icon: const Icon(Icons.calendar_today_outlined, size: 17),
                    label: Text(
                      _dueDate == null
                          ? 'Any due date'
                          : MaterialLocalizations.of(
                              context,
                            ).formatShortDate(_dueDate!),
                    ),
                  ),
                  TextButton(
                    key: const ValueKey('assignment-clear-filters'),
                    onPressed: _clearFilters,
                    child: const Text('Clear filters'),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                '${matchingAssignments.length} of ${data.assignments.length} assignments',
                key: const ValueKey('assignment-result-count'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (matchingAssignments.isEmpty)
          _EmptyPanel(
            icon: Icons.assignment_outlined,
            title: data.assignments.isEmpty
                ? 'No assignment records'
                : 'No matching assignments',
            message:
                'No assignment records are available for your enrolled courses.',
          )
        else
          _Panel(
            title: 'Recorded assignments',
            subtitle: 'Assignment details stored on this device.',
            child: Column(
              children: matchingAssignments.map((assignment) {
                final dueDate = assignment.dueAt == null
                    ? 'Due date not provided'
                    : 'Due ${MaterialLocalizations.of(context).formatMediumDate(assignment.dueAt!)}';
                return ListTile(
                  key: ValueKey('student-assignment-${assignment.id}'),
                  selected: assignment.id == _selectedAssignmentId,
                  leading: const Icon(Icons.assignment_outlined),
                  title: Text(assignment.title),
                  subtitle: Text(
                    '${assignment.courseName} · ${assignment.batchName} · $dueDate',
                  ),
                  onTap: () =>
                      setState(() => _selectedAssignmentId = assignment.id),
                );
              }).toList(),
            ),
          ),
        if (selectedAssignment != null) ...[
          const SizedBox(height: 12),
          _Panel(
            title: 'Assignment details',
            subtitle: 'Details stored on this device.',
            child: Column(
              children: [
                _InfoText(selectedAssignment.title),
                _InfoText(
                  '${selectedAssignment.courseName} · ${selectedAssignment.batchName}',
                ),
                if (selectedAssignment.dueAt != null)
                  _InfoText(
                    'Due ${MaterialLocalizations.of(context).formatMediumDate(selectedAssignment.dueAt!)}',
                  ),
                if (_hasLocalPdf(selectedAssignment.filePath)) ...[
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      OutlinedButton.icon(
                        onPressed: () =>
                            _openMaterial(selectedAssignment.filePath!),
                        icon: const Icon(Icons.open_in_new),
                        label: const Text('Open assignment PDF'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => _downloadMaterial(
                          selectedAssignment.filePath!,
                          '${selectedAssignment.title}.pdf',
                        ),
                        icon: const Icon(Icons.download_outlined),
                        label: const Text('Download'),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  key: ValueKey(
                    'student-submit-assignment-${selectedAssignment.id}',
                  ),
                  onPressed: selectedAssignment.teacherAssignmentId == null
                      ? null
                      : () => _submitAssignment(selectedAssignment),
                  icon: const Icon(Icons.upload_file_outlined),
                  label: Text(
                    selectedAssignment.submissionPath == null
                        ? 'Submit completed assignment'
                        : 'Replace submission',
                  ),
                ),
                if (selectedAssignment.submittedAt != null)
                  _InfoText(
                    'Submitted ${MaterialLocalizations.of(context).formatMediumDate(selectedAssignment.submittedAt!)}',
                  ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildMaterials(BuildContext context, StudentWorkData data) {
    final query = _searchController.text.trim().toLowerCase();
    final matchingMaterials = data.materials.where((material) {
      final matchesText =
          query.isEmpty ||
          [
            material.name,
            material.courseName,
            material.batchName,
            material.subject ?? '',
            material.chapter ?? '',
            material.topic ?? '',
          ].any((value) => value.toLowerCase().contains(query));
      return matchesText &&
          (_resourceType.isEmpty || material.format == _resourceType) &&
          (_course.isEmpty || material.courseName == _course) &&
          (_batch.isEmpty || material.batchName == _batch);
    }).toList();
    final selectedMaterial = matchingMaterials
        .where((material) => material.id == _selectedMaterialId)
        .firstOrNull;
    final resourceTypes =
        data.materials
            .map((material) => material.format)
            .whereType<String>()
            .where((format) => format.trim().isNotEmpty)
            .toSet()
            .toList()
          ..sort();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SummaryPanel(
          eyebrow: 'LEARNING RESOURCES',
          title: 'Your course materials',
          detail:
              'Only records linked to your Student enrollments are included.',
          stats: [
            ('${data.courses.length}', 'Courses'),
            ('${data.batches.length}', 'Batches'),
            (
              '${matchingMaterials.where((item) => _hasLocalPdf(item.filePath)).length}',
              'Available files',
            ),
          ],
        ),
        const SizedBox(height: 12),
        _Panel(
          title: 'Find learning resources',
          subtitle: 'Search and filter files published for your courses.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('student-material-search'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                decoration:
                    const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Search notes, subject, chapter, or topic',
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
              const SizedBox(height: 10),
              Text(
                'Resource type',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 6),
              _ChoiceChips(
                selected: _resourceType,
                options: [
                  ('', 'All resource types'),
                  ...resourceTypes.map((type) => (type, type)),
                ],
                onSelected: (value) => setState(() => _resourceType = value),
              ),
              const SizedBox(height: 12),
              Text('Course', style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 6),
              _ChoiceChips(
                selected: _course,
                options: [
                  ('', 'All courses'),
                  ...data.courses.map((course) => (course.name, course.name)),
                ],
                onSelected: (value) => setState(() {
                  _course = value;
                  _batch = '';
                }),
              ),
              const SizedBox(height: 10),
              Text('Batch', style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 6),
              _ChoiceChips(
                selected: _batch,
                options: [
                  ('', 'All batches'),
                  ...data.batches.map((batch) => (batch.name, batch.name)),
                ],
                onSelected: (value) => setState(() => _batch = value),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 10,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text(
                    '${matchingMaterials.length} files',
                    key: const ValueKey('material-result-count'),
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  TextButton(
                    key: const ValueKey('material-clear-filters'),
                    onPressed: _clearFilters,
                    child: const Text('Clear filters'),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        _Panel(
          title: 'Your enrolled courses',
          subtitle: 'Select a course and batch to view resource availability.',
          child: data.courses.isEmpty
              ? const _InfoText('No verified course enrollments are available.')
              : Column(
                  children: data.courses.map((course) {
                    final batches = data.batches
                        .where((batch) => batch.courseId == course.id)
                        .map((batch) => batch.name)
                        .join(', ');
                    return _EnrollmentCard(
                      courseName: course.name,
                      courseCode: course.code,
                      batchNames: batches,
                    );
                  }).toList(),
                ),
        ),
        const SizedBox(height: 12),
        if (matchingMaterials.isEmpty)
          _EmptyPanel(
            icon: Icons.folder_open_outlined,
            title: 'No published resources',
            message: _hasResourceFilters
                ? 'No published Student resources are available to match these filters.'
                : 'No Student-published notes or downloads are available for this course and batch.',
          )
        else
          _Panel(
            title: 'Published resources',
            subtitle: 'Published resource records linked to your account.',
            child: Column(
              children: matchingMaterials.map((material) {
                final metadata = [
                  material.courseName,
                  material.batchName,
                  if (material.subject != null) material.subject!,
                  if (material.chapter != null) material.chapter!,
                  if (material.topic != null) material.topic!,
                ].join(' · ');
                return ListTile(
                  key: ValueKey('student-material-${material.id}'),
                  selected: material.id == _selectedMaterialId,
                  leading: const Icon(Icons.insert_drive_file_outlined),
                  title: Text(material.name),
                  subtitle: Text(
                    '${material.format ?? 'Format not provided'} · $metadata',
                  ),
                  onTap: () =>
                      setState(() => _selectedMaterialId = material.id),
                );
              }).toList(),
            ),
          ),
        const SizedBox(height: 12),
        _Panel(
          title: 'Resource details',
          subtitle:
              'Resources are organized by Course, Subject, Chapter, and Topic.',
          child: selectedMaterial == null
              ? const _InfoText(
                  'No Student-accessible file details are available. Preview and download are disabled until verified files exist.',
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _InfoText(selectedMaterial.name),
                    if (selectedMaterial.sizeBytes != null)
                      _InfoText('${selectedMaterial.sizeBytes} bytes'),
                    if (selectedMaterial.uploadedAt != null)
                      _InfoText(
                        'Uploaded ${MaterialLocalizations.of(context).formatMediumDate(selectedMaterial.uploadedAt!)}',
                      ),
                    if (_hasLocalPdf(selectedMaterial.filePath))
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          OutlinedButton.icon(
                            onPressed: () =>
                                _openMaterial(selectedMaterial.filePath!),
                            icon: const Icon(Icons.picture_as_pdf_outlined),
                            label: const Text('Preview PDF'),
                          ),
                          FilledButton.icon(
                            onPressed: () => _downloadMaterial(
                              selectedMaterial.filePath!,
                              selectedMaterial.name,
                            ),
                            icon: const Icon(Icons.download_outlined),
                            label: const Text('Download'),
                          ),
                        ],
                      )
                    else
                      const _InfoText(
                        'No PDF file is attached to this local record.',
                      ),
                  ],
                ),
        ),
      ],
    );
  }

  bool _hasLocalPdf(String? path) =>
      path != null &&
      path.trim().isNotEmpty &&
      path.toLowerCase().endsWith('.pdf') &&
      File(path).existsSync();

  Future<void> _openMaterial(String path) async {
    await _runPdfAction(
      () => LocalPdfService.openLocalPdf(path),
      'PDF preview opened.',
    );
  }

  Future<void> _submitAssignment(LocalStudentAssignment assignment) async {
    try {
      final file = await LocalPdfService.pickPdf();
      if (file == null || !mounted) return;
      final path = file['path'] as String?;
      if (path == null || path.isEmpty) return;
      await ref
          .read(learningRepositoryProvider)
          .submitStudentAssignment(
            studentId: demoStudentId,
            assignmentId: assignment.id,
            filePath: path,
          );
      if (!mounted) return;
      ref.invalidate(studentWorkProvider);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Assignment submitted on this device.')),
      );
    } on PlatformException catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(error.message ?? 'Unable to submit PDF.')),
        );
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Unable to save submission: $error')),
        );
      }
    }
  }

  Future<void> _downloadMaterial(String path, String name) async {
    await _runPdfAction(
      () => LocalPdfService.saveLocalPdf(path, name),
      'PDF saved to Downloads/Skillora.',
    );
  }

  Future<void> _runPdfAction(
    Future<void> Function() action,
    String success,
  ) async {
    try {
      await action();
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(success)));
      }
    } on PlatformException catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(error.message ?? 'PDF action failed.')),
        );
      }
    } on MissingPluginException {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('PDF actions are available on Android.'),
          ),
        );
      }
    }
  }

  bool get _hasResourceFilters =>
      _searchController.text.trim().isNotEmpty ||
      _resourceType.isNotEmpty ||
      _course.isNotEmpty ||
      _batch.isNotEmpty;

  Future<void> _pickDueDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _dueDate ?? DateTime.now(),
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
    );
    if (date != null && mounted) setState(() => _dueDate = date);
  }

  void _clearFilters() {
    setState(() {
      _searchController.clear();
      _course = '';
      _batch = '';
      _resourceType = '';
      _dueDate = null;
      _selectedAssignmentId = '';
      _selectedMaterialId = '';
    });
  }
}

class _SummaryPanel extends StatelessWidget {
  const _SummaryPanel({
    required this.eyebrow,
    required this.title,
    required this.detail,
    required this.stats,
  });

  final String eyebrow;
  final String title;
  final String detail;
  final List<(String, String)> stats;

  @override
  Widget build(BuildContext context) {
    return _Panel(
      title: title,
      subtitle: '$eyebrow · $detail',
      child: Wrap(
        spacing: 12,
        runSpacing: 8,
        children: stats
            .map(
              (stat) => SizedBox(
                width: 126,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      stat.$1,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    Text(stat.$2, style: Theme.of(context).textTheme.bodySmall),
                  ],
                ),
              ),
            )
            .toList(),
      ),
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
          for (var index = 0; index < options.length; index++) ...[
            if (index > 0) const SizedBox(width: 7),
            _buildChip(context, colors, options[index]),
          ],
        ],
      ),
    );
  }

  Widget _buildChip(
    BuildContext context,
    ColorScheme colors,
    (String, String) option,
  ) {
    final active = option.$1 == selected;
    return ChoiceChip(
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

class _EnrollmentCard extends StatelessWidget {
  const _EnrollmentCard({
    required this.courseName,
    required this.courseCode,
    required this.batchNames,
  });

  final String courseName;
  final String courseCode;
  final String batchNames;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        CircleAvatar(
          backgroundColor: colors.primary.withValues(alpha: 0.1),
          foregroundColor: colors.primary,
          child: const Icon(Icons.functions),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(courseName, style: Theme.of(context).textTheme.labelLarge),
              Text(
                '$courseCode · $batchNames',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
        Icon(Icons.check_circle_outline, color: colors.primary, size: 20),
      ],
    );
  }
}

class _EmptyPanel extends StatelessWidget {
  const _EmptyPanel({
    required this.icon,
    required this.title,
    required this.message,
  });

  final IconData icon;
  final String title;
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
              Icon(icon, size: 30, color: colors.primary),
              const SizedBox(height: 8),
              Text(title, style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 4),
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

class _InfoText extends StatelessWidget {
  const _InfoText(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(text, style: Theme.of(context).textTheme.bodyMedium);
  }
}
