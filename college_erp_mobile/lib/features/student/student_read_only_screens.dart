import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/local/models/learning_models.dart';
import '../../shared/ui/page_layout.dart';
import '../../data/local/providers.dart';
import '../../shared/services/local_pdf_service.dart';
import '../../shared/ui/skillora_brand.dart';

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
  String _statusFilter = 'all';
  String _resourceType = '';
  DateTime? _dueDate;
  String _selectedAssignmentId = '';
  String _selectedMaterialId = '';
  String _assignmentSubView = 'list'; // 'list' | 'details' | 'submit' | 'success'
  String? _pendingSubmissionPath;
  String? _pendingSubmissionName;
  DateTime? _lastSubmittedAt;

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
                    if (_isAssignments) ...[
                      if (_assignmentSubView == 'list') ...[
                        SkilloraPageHeader(
                          title: 'My Assignments',
                          titleKey: ValueKey('student-${widget.moduleId}-title'),
                          subtitle:
                              'Track deadlines, preview briefs, and submit completed work.',
                        ),
                        const SizedBox(height: 10),
                      ],
                      _buildAssignments(context, data),
                    ] else ...[
                      SkilloraPageHeader(
                        title: title,
                        titleKey: ValueKey('student-${widget.moduleId}-title'),
                        subtitle:
                            'Find published resources for your enrolled courses and batches.',
                      ),
                      const SizedBox(height: 10),
                      _buildMaterials(context, data),
                    ],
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

  String _assignmentStatus(LocalStudentAssignment a, DateTime now) {
    if (a.submittedAt != null) return 'submitted';
    if (a.dueAt != null && a.dueAt!.isBefore(now)) return 'overdue';
    return 'pending';
  }

  Widget _buildAssignments(BuildContext context, StudentWorkData data) {
    final now = DateTime.now();
    final pendingCount =
        data.assignments.where((a) => _assignmentStatus(a, now) == 'pending').length;
    final submittedCount =
        data.assignments.where((a) => _assignmentStatus(a, now) == 'submitted').length;
    final overdueCount =
        data.assignments.where((a) => _assignmentStatus(a, now) == 'overdue').length;

    final selectedAssignment = data.assignments
        .where((a) => a.id == _selectedAssignmentId)
        .firstOrNull;

    if (_assignmentSubView == 'success' && selectedAssignment != null) {
      return _AssignmentSuccessView(
        assignment: selectedAssignment,
        submittedAt: _lastSubmittedAt ?? selectedAssignment.submittedAt ?? now,
        onViewSubmission: () {
          final subPath = selectedAssignment.submissionPath;
          if (_hasLocalPdf(subPath)) {
            _openMaterial(subPath!);
          } else {
            setState(() => _assignmentSubView = 'details');
          }
        },
        onBackToAssignments: () => setState(() {
          _assignmentSubView = 'list';
          _pendingSubmissionPath = null;
          _pendingSubmissionName = null;
        }),
      );
    }

    if (_assignmentSubView == 'submit' && selectedAssignment != null) {
      return _AssignmentSubmitView(
        assignment: selectedAssignment,
        pickedPath: _pendingSubmissionPath,
        pickedName: _pendingSubmissionName,
        onBack: () => setState(() => _assignmentSubView = 'details'),
        onPickFile: () async {
          final messenger = ScaffoldMessenger.of(context);
          try {
            final file = await LocalPdfService.pickPdf();
            if (file == null || !mounted) return;
            final path = file['path'] as String?;
            if (path == null || path.isEmpty) return;
            final name = (file['name'] as String?) ??
                path.split(RegExp(r'[/\\]')).last;
            setState(() {
              _pendingSubmissionPath = path;
              _pendingSubmissionName = name;
            });
          } on PlatformException catch (error) {
            if (mounted) {
              messenger.showSnackBar(
                SnackBar(content: Text(error.message ?? 'Unable to pick PDF.')),
              );
            }
          } on MissingPluginException {
            if (mounted) {
              messenger.showSnackBar(
                const SnackBar(
                  content: Text('File picker is available on Android.'),
                ),
              );
            }
          }
        },
        onPreviewPicked: () {
          if (_pendingSubmissionPath != null) {
            _openMaterial(_pendingSubmissionPath!);
          }
        },
        onRemovePicked: () => setState(() {
          _pendingSubmissionPath = null;
          _pendingSubmissionName = null;
        }),
        onSubmit: _pendingSubmissionPath == null ||
                selectedAssignment.teacherAssignmentId == null
            ? null
            : () => _confirmAssignmentSubmission(
                  selectedAssignment,
                  _pendingSubmissionPath!,
                ),
      );
    }

    if (_assignmentSubView == 'details' && selectedAssignment != null) {
      return _AssignmentDetailsView(
        assignment: selectedAssignment,
        status: _assignmentStatus(selectedAssignment, now),
        hasLocalPdf: _hasLocalPdf(selectedAssignment.filePath),
        hasSubmissionPdf: _hasLocalPdf(selectedAssignment.submissionPath),
        onBack: () => setState(() => _assignmentSubView = 'list'),
        onPreviewFile: () => _openMaterial(selectedAssignment.filePath!),
        onDownloadFile: () => _downloadMaterial(
          selectedAssignment.filePath!,
          '${selectedAssignment.title}.pdf',
        ),
        onPreviewSubmission: () =>
            _openMaterial(selectedAssignment.submissionPath!),
        onStartSubmit: selectedAssignment.teacherAssignmentId == null
            ? null
            : () => setState(() {
                  _pendingSubmissionPath = null;
                  _pendingSubmissionName = null;
                  _assignmentSubView = 'submit';
                }),
      );
    }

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
      final status = _assignmentStatus(assignment, now);
      final matchesStatus =
          _statusFilter == 'all' ||
          status == _statusFilter ||
          (_statusFilter == 'completed' && status == 'submitted');
      return matchesText &&
          matchesDate &&
          matchesStatus &&
          (_course.isEmpty || assignment.courseName == _course) &&
          (_batch.isEmpty || assignment.batchName == _batch);
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: _AssignmentStatusTile(
                label: 'Pending',
                count: '$pendingCount',
                bg: const Color(0xFFEAF1FF),
                fg: const Color(0xFF0A4DA6),
              ),
            ),
            const SizedBox(width: 7),
            Expanded(
              child: _AssignmentStatusTile(
                label: 'Submitted',
                count: '$submittedCount',
                bg: const Color(0xFFE0E7FF),
                fg: const Color(0xFF3730A3),
              ),
            ),
            const SizedBox(width: 7),
            Expanded(
              child: _AssignmentStatusTile(
                label: 'Overdue',
                count: '$overdueCount',
                bg: const Color(0xFFFEE2E2),
                fg: const Color(0xFFB91C1C),
              ),
            ),
            const SizedBox(width: 7),
            Expanded(
              child: _AssignmentStatusTile(
                label: 'Completed',
                count: '$submittedCount',
                bg: const Color(0xFFDCFCE7),
                fg: const Color(0xFF15803D),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        TextField(
          key: const ValueKey('student-assignment-search'),
          controller: _searchController,
          textInputAction: TextInputAction.search,
          decoration:
              const InputDecoration(
                prefixIcon: Icon(Icons.search_rounded),
                hintText: 'Search assignments...',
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
        _ChoiceChips(
          selected: _statusFilter,
          options: const [
            ('all', 'All'),
            ('pending', 'Pending'),
            ('submitted', 'Submitted'),
            ('overdue', 'Overdue'),
            ('completed', 'Completed'),
          ],
          onSelected: (value) => setState(() => _statusFilter = value),
        ),
        const SizedBox(height: 10),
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
              const SizedBox(height: 8),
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
                    icon: const Icon(Icons.calendar_today_outlined, size: 16),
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
              const SizedBox(height: 4),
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
          for (final assignment in matchingAssignments) ...[
            _StitchAssignmentCard(
              key: ValueKey('student-assignment-${assignment.id}'),
              assignment: assignment,
              status: _assignmentStatus(assignment, now),
              onTap: () => setState(() {
                _selectedAssignmentId = assignment.id;
                _assignmentSubView = 'details';
              }),
            ),
            const SizedBox(height: 10),
          ],
      ],
    );
  }

  Widget _buildMaterials(BuildContext context, StudentWorkData data) {
    final query = _searchController.text.trim().toLowerCase();
    final matchingMaterials = data.materials.where((material) {
      final searchable = [
        material.name,
        material.courseName,
        material.batchName,
        material.subject ?? '',
        material.chapter ?? '',
        material.topic ?? '',
      ].join(' ').toLowerCase();
      return (query.isEmpty || searchable.contains(query)) &&
          (_resourceType.isEmpty || material.format == _resourceType) &&
          (_course.isEmpty || material.courseName == _course) &&
          (_batch.isEmpty || material.batchName == _batch);
    }).toList();
    final resourceTypes = data.materials
        .map((material) => material.format)
        .whereType<String>()
        .where((format) => format.trim().isNotEmpty)
        .toSet()
        .toList()
      ..sort();
    final selectedMaterial = matchingMaterials
        .where((material) => material.id == _selectedMaterialId)
        .firstOrNull;
    final courses =
        data.courses.map((course) => course.name).toSet().toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [skilloraNavy, Color(0xFF0A4DA6)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(18),
          ),
          child: Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Notes & Downloads',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 21,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    SizedBox(height: 5),
                    Text(
                      'Academic resources for your enrolled courses',
                      style: TextStyle(
                        color: Color(0xFFE2E8F0),
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: const Icon(
                  Icons.menu_book_rounded,
                  color: Colors.white,
                  size: 27,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        TextField(
          key: const ValueKey('student-material-search'),
          controller: _searchController,
          textInputAction: TextInputAction.search,
          decoration: InputDecoration(
            prefixIcon: const Icon(Icons.search_rounded),
            hintText: 'Search notes, subjects, chapters or topics',
            filled: true,
            fillColor: Colors.white,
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
        const Text(
          'Resource type',
          style: TextStyle(
            color: skilloraNavy,
            fontSize: 12.5,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 7),
        Wrap(
          spacing: 7,
          runSpacing: 7,
          children: [
            ('', 'All'),
            ...resourceTypes.map((type) => (type, type)),
          ].map((option) {
            final selected = _resourceType == option.$1;
            return ChoiceChip(
              selected: selected,
              label: Text(option.$2),
              selectedColor: const Color(0xFF0A4DA6),
              labelStyle: TextStyle(
                color: selected ? Colors.white : const Color(0xFF475569),
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
              onSelected: (_) => setState(() => _resourceType = option.$1),
            );
          }).toList(),
        ),
        const SizedBox(height: 10),
        const Text(
          'Course',
          style: TextStyle(
            color: skilloraNavy,
            fontSize: 12.5,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 7),
        Wrap(
          spacing: 7,
          runSpacing: 7,
          children: [
            ('', 'All courses'),
            ...courses.map((course) => (course, course)),
          ].map((option) {
            final selected = _course == option.$1;
            return ChoiceChip(
              selected: selected,
              label: Text(option.$2),
              selectedColor: const Color(0xFF0A4DA6),
              labelStyle: TextStyle(
                color: selected ? Colors.white : const Color(0xFF475569),
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
              onSelected: (_) => setState(() {
                _course = option.$1;
                _batch = '';
              }),
            );
          }).toList(),
        ),
        const SizedBox(height: 10),
        const Text(
          'Batch',
          style: TextStyle(
            color: skilloraNavy,
            fontSize: 12.5,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 7),
        Wrap(
          spacing: 7,
          runSpacing: 7,
          children: [
            ('', 'All batches'),
            ...data.batches.map((batch) => (batch.name, batch.name)),
          ].map((option) {
            final selected = _batch == option.$1;
            return ChoiceChip(
              selected: selected,
              label: Text(option.$2),
              selectedColor: const Color(0xFF0A4DA6),
              labelStyle: TextStyle(
                color: selected ? Colors.white : const Color(0xFF475569),
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
              onSelected: (_) => setState(() => _batch = option.$1),
            );
          }).toList(),
        ),
        const SizedBox(height: 8),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            key: const ValueKey('material-clear-filters'),
            onPressed: _clearFilters,
            child: const Text('Clear filters'),
          ),
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            const Expanded(
              child: Text(
                'Academic resources',
                style: TextStyle(
                  color: skilloraNavy,
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
            Text(
              '${matchingMaterials.length} files',
              key: const ValueKey('material-result-count'),
              style: const TextStyle(color: Color(0xFF64748B), fontSize: 12),
            ),
          ],
        ),
        const SizedBox(height: 8),
        if (data.materials.isEmpty)
          const _EmptyPanel(
            icon: Icons.folder_off_outlined,
            title: 'No published resources',
            message:
                'No Student-published notes or downloads are available for this course and batch.',
          )
        else if (matchingMaterials.isEmpty)
          const _EmptyPanel(
            icon: Icons.folder_off_outlined,
            title: 'No matching resources',
            message: 'Try another search or resource type.',
          )
        else
          ...matchingMaterials.map((material) {
            final isVideo = _isVideoFormat(material.format);
            final isRemote = _isRemoteUrl(material.filePath);
            final accent = isVideo
                ? const Color(0xFFDC2626)
                : isRemote
                ? const Color(0xFF059669)
                : const Color(0xFF2563EB);
            final selected = material.id == _selectedMaterialId;
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Container(
                key: ValueKey('student-material-${material.id}'),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(15),
                  border: Border.all(
                    color: selected
                        ? const Color(0xFF0A4DA6)
                        : const Color(0xFFE1E9F7),
                    width: selected ? 1.5 : 1,
                  ),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x0A061B4A),
                      blurRadius: 8,
                      offset: Offset(0, 3),
                    ),
                  ],
                ),
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            width: 42,
                            height: 42,
                            decoration: BoxDecoration(
                              color: accent.withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(11),
                            ),
                            child: Icon(
                              isVideo
                                  ? Icons.play_circle_fill_rounded
                                  : isRemote
                                  ? Icons.link_rounded
                                  : Icons.picture_as_pdf_outlined,
                              color: accent,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  material.name,
                                  style: const TextStyle(
                                    color: skilloraNavy,
                                    fontSize: 14,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  '${material.subject ?? material.courseName}${material.chapter == null ? '' : ' · ${material.chapter}'}',
                                  style: const TextStyle(
                                    color: Color(0xFF64748B),
                                    fontSize: 11.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: accent.withValues(alpha: 0.10),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              material.format ?? 'Resource',
                              style: TextStyle(
                                color: accent,
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 9),
                      Text(
                        '${material.topic ?? 'Course resource'} · ${material.courseName}',
                        style: const TextStyle(
                          color: Color(0xFF475569),
                          fontSize: 11.5,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          if (isRemote)
                            FilledButton.icon(
                              onPressed: material.filePath == null
                                  ? null
                                  : () => _openMaterial(material.filePath!),
                              icon: Icon(
                                isVideo
                                    ? Icons.play_arrow_rounded
                                    : Icons.open_in_new_rounded,
                                size: 17,
                              ),
                              label: Text(isVideo ? 'Watch video' : 'Open link'),
                            ),
                          if (_hasLocalPdf(material.filePath)) ...[
                            OutlinedButton.icon(
                              onPressed: () =>
                                  _openMaterial(material.filePath!),
                              icon: const Icon(
                                Icons.visibility_outlined,
                                size: 17,
                              ),
                              label: const Text('Preview'),
                            ),
                            FilledButton.icon(
                              onPressed: () => _downloadMaterial(
                                material.filePath!,
                                material.name,
                              ),
                              icon: const Icon(
                                Icons.download_outlined,
                                size: 17,
                              ),
                              label: const Text('Download'),
                            ),
                          ],
                          TextButton(
                            onPressed: () =>
                                setState(() => _selectedMaterialId = material.id),
                            child: Text(
                              selected ? 'Details selected' : 'View details',
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
        if (selectedMaterial != null) ...[
          const SizedBox(height: 4),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: const Color(0xFFE1E9F7)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Resource details',
                  style: TextStyle(
                    color: skilloraNavy,
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                Text(selectedMaterial.name),
                if (selectedMaterial.subject != null)
                  Text('Subject: ${selectedMaterial.subject}'),
                if (selectedMaterial.chapter != null)
                  Text('Chapter: ${selectedMaterial.chapter}'),
                if (selectedMaterial.topic != null)
                  Text('Topic: ${selectedMaterial.topic}'),
                Text('Course: ${selectedMaterial.courseName}'),
                Text('Batch: ${selectedMaterial.batchName}'),
              ],
            ),
          ),
        ],
      ],
    );
  }

  // Legacy resource layout kept only for reference.
  // ignore: unused_element
  Widget _buildMaterialsLegacy(BuildContext context, StudentWorkData data) {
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

    final importantResources = data.materials
        .where((m) => !_isVideoFormat(m.format))
        .take(3)
        .toList();
    final recentResources = data.materials.take(4).toList();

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
        if (importantResources.isNotEmpty) ...[
          const SizedBox(height: 12),
          const Text(
            'Important Resources',
            style: TextStyle(
              color: skilloraNavy,
              fontSize: 15,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 92,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: importantResources.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (context, index) {
                final item = importantResources[index];
                return InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () {
                    setState(() => _selectedMaterialId = item.id);
                    if (item.filePath != null &&
                        item.filePath!.trim().isNotEmpty) {
                      _openMaterial(item.filePath!);
                    }
                  },
                  child: Container(
                    width: 210,
                    padding: const EdgeInsets.all(11),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF8E8),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: const Color(0xFFF3D58D),
                        width: 1.2,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.star_rounded,
                              color: Color(0xFFB45309),
                              size: 16,
                            ),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                item.name,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  color: skilloraNavy,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const Spacer(),
                        Text(
                          '${item.courseName} · ${item.format ?? 'PDF'}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Color(0xFF475569),
                            fontSize: 10.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
        if (recentResources.isNotEmpty) ...[
          const SizedBox(height: 12),
          const Text(
            'Recently Added',
            style: TextStyle(
              color: skilloraNavy,
              fontSize: 15,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 86,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: recentResources.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (context, index) {
                final item = recentResources[index];
                final isVid = _isVideoFormat(item.format);
                return InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () {
                    setState(() => _selectedMaterialId = item.id);
                    if (item.filePath != null &&
                        item.filePath!.trim().isNotEmpty) {
                      _openMaterial(item.filePath!);
                    }
                  },
                  child: Container(
                    width: 210,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFE1E9F7)),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: isVid
                                ? const Color(0xFFEAF1FF)
                                : const Color(0xFFFEE2E2),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Icon(
                            isVid
                                ? Icons.play_arrow_rounded
                                : Icons.picture_as_pdf_outlined,
                            color: isVid
                                ? const Color(0xFF0A4DA6)
                                : const Color(0xFFDC2626),
                            size: 21,
                          ),
                        ),
                        const SizedBox(width: 9),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                item.name,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  color: skilloraNavy,
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                isVid ? 'Watch →' : 'Preview →',
                                style: const TextStyle(
                                  color: Color(0xFF0A4DA6),
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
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
            final isVideo = _isVideoFormat(material.format);
            final accent = isVideo
                ? const Color(0xFFDC2626)
                : const Color(0xFF2563EB);
            return Container(
                  key: ValueKey('student-material-${material.id}'),
              margin: const EdgeInsets.only(bottom: 10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: material.id == _selectedMaterialId
                      ? accent
                      : const Color(0xFFE3E8F2),
                ),
                  ),
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () =>
                    setState(() => _selectedMaterialId = material.id),
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: accent.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Icon(
                          isVideo
                              ? Icons.play_arrow_rounded
                              : Icons.picture_as_pdf_outlined,
                          color: accent,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              material.name,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              '${material.format ?? 'Resource'} · $metadata',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        tooltip: isVideo ? 'Watch Video' : 'Preview',
                        onPressed: material.filePath == null ||
                                material.filePath!.trim().isEmpty
                            ? null
                            : () => _openMaterial(material.filePath!),
                        icon: Icon(
                          isVideo
                              ? Icons.play_circle_filled_rounded
                              : Icons.visibility_outlined,
                          color: accent,
                        ),
                      ),
                      if (_hasLocalPdf(material.filePath))
                        IconButton(
                          tooltip: 'Download',
                          onPressed: () => _downloadMaterial(
                            material.filePath!,
                            material.name,
                          ),
                          icon: Icon(Icons.download_outlined, color: accent),
                        ),
                    ],
                  ),
                ),
              ),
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
                    if (_isRemoteUrl(selectedMaterial.filePath))
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          FilledButton.icon(
                            onPressed: () =>
                                _openMaterial(selectedMaterial.filePath!),
                            icon: Icon(
                              _isVideoFormat(selectedMaterial.format)
                                  ? Icons.play_arrow_rounded
                                  : Icons.open_in_new_rounded,
                            ),
                            label: Text(
                              _isVideoFormat(selectedMaterial.format)
                                  ? 'Watch video'
                                  : 'Open resource',
                            ),
                          ),
                        ],
                      )
                    else if (_hasLocalPdf(selectedMaterial.filePath))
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

  bool _isRemoteUrl(String? path) {
    if (path == null) return false;
    final trimmed = path.trim().toLowerCase();
    return trimmed.startsWith('https://') || trimmed.startsWith('http://');
  }

  bool _isVideoFormat(String? format) {
    final normalized = format?.trim().toLowerCase();
    return normalized == 'video' || normalized == 'youtube';
  }

  bool _hasLocalPdf(String? path) =>
      path != null &&
      path.trim().isNotEmpty &&
      path.toLowerCase().endsWith('.pdf') &&
      (path.startsWith('assets/') || File(path).existsSync());

  Future<void> _openMaterial(String path) async {
    if (path.startsWith('http')) {
      await launchUrl(Uri.parse(path), mode: LaunchMode.externalApplication);
      return;
    }
    final resolved = await _resolvePdfPath(path);
    if (resolved == null) return;
    await _runPdfAction(
      () => LocalPdfService.openLocalPdf(resolved),
      'PDF preview opened.',
    );
  }

  Future<String?> _resolvePdfPath(String path) async {
    if (!path.startsWith('assets/')) {
      return File(path).existsSync() ? path : null;
    }
    final data = await rootBundle.load(path);
    final file = File(
      '${Directory.systemTemp.path}/${path.split('/').last}',
    );
    await file.writeAsBytes(data.buffer.asUint8List(), flush: true);
    return file.path;
  }

  Future<void> _confirmAssignmentSubmission(
    LocalStudentAssignment assignment,
    String path,
  ) async {
    try {
      await ref
          .read(learningRepositoryProvider)
          .submitStudentAssignment(
            studentId: demoStudentId,
            assignmentId: assignment.id,
            filePath: path,
          );
      if (!mounted) return;
      ref.invalidate(studentWorkProvider);
      setState(() {
        _lastSubmittedAt = DateTime.now();
        _assignmentSubView = 'success';
      });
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
    if (path.startsWith('http')) {
      await launchUrl(Uri.parse(path), mode: LaunchMode.externalApplication);
      return;
    }
    final resolved = await _resolvePdfPath(path);
    if (resolved == null) return;
    await _runPdfAction(
      () => LocalPdfService.saveLocalPdf(resolved, name),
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
      _statusFilter = 'all';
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
        padding: const EdgeInsets.all(14),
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

class _AssignmentStatusTile extends StatelessWidget {
  const _AssignmentStatusTile({
    required this.label,
    required this.count,
    required this.bg,
    required this.fg,
  });

  final String label;
  final String count;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 9),
    decoration: BoxDecoration(
      color: bg,
      borderRadius: BorderRadius.circular(12),
    ),
    child: Column(
      children: [
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            label,
            maxLines: 1,
            style: TextStyle(
              color: fg,
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          count,
          style: TextStyle(
            color: fg,
            fontSize: 17,
            fontWeight: FontWeight.w800,
            height: 1.05,
          ),
        ),
      ],
    ),
  );
}

class _StitchAssignmentCard extends StatelessWidget {
  const _StitchAssignmentCard({
    super.key,
    required this.assignment,
    required this.status,
    required this.onTap,
  });

  final LocalStudentAssignment assignment;
  final String status;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final loc = MaterialLocalizations.of(context);
    final (badgeLabel, badgeBg, badgeFg) = switch (status) {
      'submitted' => (
        'Submitted',
        const Color(0xFFDCFCE7),
        const Color(0xFF166534),
      ),
      'overdue' => (
        'Overdue',
        const Color(0xFFFEE2E2),
        const Color(0xFF991B1B),
      ),
      _ => ('Pending', const Color(0xFFFEF3C7), const Color(0xFF92400E)),
    };

    final dueText = assignment.submittedAt != null
        ? 'Submitted ${loc.formatShortDate(assignment.submittedAt!)}'
        : assignment.dueAt != null
        ? 'Due ${loc.formatMediumDate(assignment.dueAt!)}'
        : 'No due date';
    final isDoc =
        (assignment.filePath ?? '').toLowerCase().endsWith('.doc') ||
        (assignment.filePath ?? '').toLowerCase().endsWith('.docx');

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE1E9F7)),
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
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(13),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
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
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const Spacer(),
                    Text(
                      dueText,
                      style: const TextStyle(
                        color: Color(0xFF64748B),
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            assignment.title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: skilloraNavy,
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            '${assignment.courseName} · ${assignment.batchName}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Color(0xFF475569),
                              fontSize: 12,
                            ),
                          ),
                          if (assignment.dueAt != null) ...[
                            const SizedBox(height: 5),
                            Row(
                              children: [
                                const Icon(
                                  Icons.calendar_today_rounded,
                                  size: 13,
                                  color: Color(0xFF64748B),
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  loc.formatMediumDate(assignment.dueAt!),
                                  style: const TextStyle(
                                    color: Color(0xFF475569),
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Container(
                      width: 40,
                      height: 46,
                      decoration: BoxDecoration(
                        color: isDoc
                            ? const Color(0xFF1D4ED8)
                            : const Color(0xFFDC2626),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        isDoc ? 'DOC' : 'PDF',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _AssignmentDetailsView extends StatelessWidget {
  const _AssignmentDetailsView({
    required this.assignment,
    required this.status,
    required this.hasLocalPdf,
    required this.hasSubmissionPdf,
    required this.onBack,
    required this.onPreviewFile,
    required this.onDownloadFile,
    required this.onPreviewSubmission,
    required this.onStartSubmit,
  });

  final LocalStudentAssignment assignment;
  final String status;
  final bool hasLocalPdf;
  final bool hasSubmissionPdf;
  final VoidCallback onBack;
  final VoidCallback onPreviewFile;
  final VoidCallback onDownloadFile;
  final VoidCallback onPreviewSubmission;
  final VoidCallback? onStartSubmit;

  @override
  Widget build(BuildContext context) {
    final loc = MaterialLocalizations.of(context);
    final isSubmitted = status == 'submitted';
    final fileName = assignment.filePath == null || assignment.filePath!.isEmpty
        ? 'Assignment_Brief.pdf'
        : assignment.filePath!.split(RegExp(r'[/\\]')).last;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            IconButton(
              onPressed: onBack,
              icon: const Icon(Icons.arrow_back_rounded, color: skilloraNavy),
              tooltip: 'Back to My Assignments',
            ),
            const Expanded(
              child: Text(
                'Assignment Details',
                style: TextStyle(
                  color: skilloraNavy,
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
            if (hasLocalPdf)
              IconButton(
                onPressed: onDownloadFile,
                icon: const Icon(Icons.download_rounded, color: skilloraNavy),
                tooltip: 'Download',
              ),
          ],
        ),
        const SizedBox(height: 8),
        Text(
          assignment.title,
          style: const TextStyle(
            color: skilloraNavy,
            fontSize: 20,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          '${assignment.courseName} · ${assignment.batchName}',
          style: const TextStyle(
            color: Color(0xFF475569),
            fontSize: 13,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            const Icon(
              Icons.calendar_today_rounded,
              size: 15,
              color: Color(0xFF0A4DA6),
            ),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                assignment.dueAt == null
                    ? 'Due date not provided'
                    : 'Due Date: ${loc.formatMediumDate(assignment.dueAt!)}',
                style: const TextStyle(
                  color: skilloraNavy,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
              decoration: BoxDecoration(
                color: isSubmitted
                    ? const Color(0xFFDCFCE7)
                    : status == 'overdue'
                    ? const Color(0xFFFEE2E2)
                    : const Color(0xFFFEF3C7),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Text(
                isSubmitted
                    ? 'Submitted'
                    : status == 'overdue'
                    ? 'Overdue'
                    : 'Pending',
                style: TextStyle(
                  color: isSubmitted
                      ? const Color(0xFF166534)
                      : status == 'overdue'
                      ? const Color(0xFF991B1B)
                      : const Color(0xFF92400E),
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        const Text(
          'Attached Files',
          style: TextStyle(
            color: skilloraNavy,
            fontSize: 14.5,
            fontWeight: FontWeight.w800,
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
          child: Row(
            children: [
              Container(
                width: 36,
                height: 40,
                decoration: BoxDecoration(
                  color: hasLocalPdf
                      ? const Color(0xFFDC2626)
                      : const Color(0xFF94A3B8),
                  borderRadius: BorderRadius.circular(8),
                ),
                alignment: Alignment.center,
                child: const Text(
                  'PDF',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      fileName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      hasLocalPdf
                          ? 'Stored locally on this device'
                          : 'No PDF attached yet',
                      style: const TextStyle(
                        color: Color(0xFF64748B),
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: hasLocalPdf ? onPreviewFile : null,
                icon: const Icon(Icons.visibility_outlined),
                tooltip: 'Preview PDF',
              ),
              IconButton(
                onPressed: hasLocalPdf ? onDownloadFile : null,
                icon: const Icon(Icons.download_outlined),
                tooltip: 'Download',
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        const Text(
          'Submission Status',
          style: TextStyle(
            color: skilloraNavy,
            fontSize: 14.5,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 8),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: isSubmitted
                ? const Color(0xFFDCFCE7)
                : const Color(0xFFFFF8E8),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isSubmitted
                  ? const Color(0xFF86EFAC)
                  : const Color(0xFFF3D58D),
            ),
          ),
          child: Row(
            children: [
              Icon(
                isSubmitted
                    ? Icons.check_circle_rounded
                    : Icons.access_time_filled_rounded,
                color: isSubmitted
                    ? const Color(0xFF15803D)
                    : const Color(0xFFB45309),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isSubmitted ? 'Submitted' : 'Not Submitted',
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      isSubmitted && assignment.submittedAt != null
                          ? 'Submitted on ${loc.formatMediumDate(assignment.submittedAt!)}'
                          : assignment.dueAt != null
                          ? 'Submit before ${loc.formatMediumDate(assignment.dueAt!)}'
                          : 'Upload your completed PDF to submit',
                      style: const TextStyle(
                        color: Color(0xFF475569),
                        fontSize: 11.5,
                      ),
                    ),
                  ],
                ),
              ),
              if (hasSubmissionPdf)
                IconButton(
                  onPressed: onPreviewSubmission,
                  icon: const Icon(
                    Icons.visibility_outlined,
                    color: skilloraNavy,
                  ),
                  tooltip: 'Preview submission',
                ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          height: 46,
          child: FilledButton.icon(
            key: ValueKey('student-submit-assignment-${assignment.id}'),
            onPressed: onStartSubmit,
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFF0A4DA6),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            icon: const Icon(Icons.upload_file_outlined, size: 18),
            label: Text(
              assignment.submissionPath == null
                  ? 'Submit Assignment'
                  : 'Replace Submission',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    );
  }
}

class _AssignmentSubmitView extends StatelessWidget {
  const _AssignmentSubmitView({
    required this.assignment,
    required this.pickedPath,
    required this.pickedName,
    required this.onBack,
    required this.onPickFile,
    required this.onPreviewPicked,
    required this.onRemovePicked,
    required this.onSubmit,
  });

  final LocalStudentAssignment assignment;
  final String? pickedPath;
  final String? pickedName;
  final VoidCallback onBack;
  final VoidCallback onPickFile;
  final VoidCallback onPreviewPicked;
  final VoidCallback onRemovePicked;
  final VoidCallback? onSubmit;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      Row(
        children: [
          IconButton(
            onPressed: onBack,
            icon: const Icon(Icons.arrow_back_rounded, color: skilloraNavy),
            tooltip: 'Back',
          ),
          const Expanded(
            child: Text(
              'Submit Assignment',
              style: TextStyle(
                color: skilloraNavy,
                fontSize: 17,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ],
      ),
      const SizedBox(height: 18),
      Container(
        width: 68,
        height: 68,
        decoration: const BoxDecoration(
          color: Color(0xFF0A4DA6),
          shape: BoxShape.circle,
        ),
        child: const Icon(
          Icons.cloud_upload_rounded,
          color: Colors.white,
          size: 34,
        ),
      ),
      const SizedBox(height: 12),
      const Text(
        'Upload Your Assignment',
        style: TextStyle(
          color: skilloraNavy,
          fontSize: 18,
          fontWeight: FontWeight.w800,
        ),
      ),
      const SizedBox(height: 4),
      Text(
        'Please upload your completed file (PDF) for ${assignment.title}',
        textAlign: TextAlign.center,
        style: const TextStyle(color: Color(0xFF64748B), fontSize: 12.5),
      ),
      const SizedBox(height: 16),
      InkWell(
        onTap: onPickFile,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 16),
          decoration: BoxDecoration(
            color: const Color(0xFFF5F8FE),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFF93C5FD), width: 1.5),
          ),
          child: const Column(
            children: [
              Icon(
                Icons.upload_file_rounded,
                color: Color(0xFF0A4DA6),
                size: 28,
              ),
              SizedBox(height: 6),
              Text(
                'Tap to choose file',
                style: TextStyle(
                  color: skilloraNavy,
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                ),
              ),
              SizedBox(height: 2),
              Text(
                'Supports PDF files stored on this device',
                style: TextStyle(color: Color(0xFF64748B), fontSize: 11.5),
              ),
            ],
          ),
        ),
      ),
      if (pickedPath != null) ...[
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFE1E9F7)),
          ),
          child: Row(
            children: [
              Container(
                width: 34,
                height: 36,
                decoration: BoxDecoration(
                  color: const Color(0xFFDC2626),
                  borderRadius: BorderRadius.circular(8),
                ),
                alignment: Alignment.center,
                child: const Text(
                  'PDF',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  pickedName ?? 'Selected.pdf',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              IconButton(
                onPressed: onPreviewPicked,
                icon: const Icon(Icons.visibility_outlined, size: 19),
                tooltip: 'Preview',
              ),
              IconButton(
                onPressed: onRemovePicked,
                icon: const Icon(Icons.close_rounded, size: 19),
                tooltip: 'Remove',
              ),
            ],
          ),
        ),
      ],
      const SizedBox(height: 18),
      SizedBox(
        width: double.infinity,
        height: 46,
        child: FilledButton(
          onPressed: onSubmit,
          style: FilledButton.styleFrom(
            backgroundColor: const Color(0xFF0A4DA6),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
          child: const Text(
            'Submit Assignment',
            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
          ),
        ),
      ),
    ],
  );
}

class _AssignmentSuccessView extends StatelessWidget {
  const _AssignmentSuccessView({
    required this.assignment,
    required this.submittedAt,
    required this.onViewSubmission,
    required this.onBackToAssignments,
  });

  final LocalStudentAssignment assignment;
  final DateTime submittedAt;
  final VoidCallback onViewSubmission;
  final VoidCallback onBackToAssignments;

  @override
  Widget build(BuildContext context) {
    final loc = MaterialLocalizations.of(context);
    final dateStr =
        '${loc.formatMediumDate(submittedAt)}, ${TimeOfDay.fromDateTime(submittedAt).format(context)}';
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 28),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF0A2E72), skilloraNavy],
        ),
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        children: [
          Container(
            width: 68,
            height: 68,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: skilloraGold, width: 3),
            ),
            child: const Icon(
              Icons.check_rounded,
              color: skilloraGold,
              size: 38,
            ),
          ),
          const SizedBox(height: 14),
          const Text(
            'Submission Successful!',
            style: TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'Your assignment "${assignment.title}" has been submitted successfully.',
            textAlign: TextAlign.center,
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.85),
              fontSize: 12.5,
            ),
          ),
          const SizedBox(height: 16),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Column(
              children: [
                const Text(
                  'Submission Date',
                  style: TextStyle(color: Color(0xFF64748B), fontSize: 11.5),
                ),
                const SizedBox(height: 3),
                Text(
                  dateStr,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            height: 44,
            child: FilledButton(
              onPressed: onViewSubmission,
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF0A4DA6),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: const Text(
                'View Submission',
                style: TextStyle(fontWeight: FontWeight.w800),
              ),
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            height: 44,
            child: OutlinedButton(
              onPressed: onBackToAssignments,
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.white,
                side: BorderSide(color: Colors.white.withValues(alpha: 0.4)),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: const Text(
                'Back to Assignments',
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
