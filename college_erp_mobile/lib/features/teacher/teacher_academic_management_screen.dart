import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/skillora_brand.dart';
import '../../shared/services/local_pdf_service.dart';

class TeacherAcademicManagementScreen extends ConsumerStatefulWidget {
  const TeacherAcademicManagementScreen({super.key, required this.initialTab});

  final String initialTab;

  @override
  ConsumerState<TeacherAcademicManagementScreen> createState() =>
      _TeacherAcademicManagementScreenState();
}

class _TeacherAcademicManagementScreenState
    extends ConsumerState<TeacherAcademicManagementScreen> {
  final _searchController = TextEditingController();
  late String _selectedTab;
  String _materialType = '';
  String _courseFilter = '';
  String _batchFilter = '';

  @override
  void initState() {
    super.initState();
    _selectedTab = _validTab(widget.initialTab);
  }

  @override
  void didUpdateWidget(covariant TeacherAcademicManagementScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialTab != widget.initialTab) {
      _selectedTab = _validTab(widget.initialTab);
      _searchController.clear();
      _materialType = '';
      _courseFilter = '';
      _batchFilter = '';
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(teacherAcademicDataProvider)
        .when(
          data: (data) => _buildPage(context, data),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load assigned academic data: $error'),
            ),
          ),
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
        );
  }

  Widget _buildPage(BuildContext context, LocalTeacherAcademicData data) {
    final title = switch (_selectedTab) {
      'content' => 'Course Content',
      'materials' => 'Study Materials',
      _ => 'My Courses & Materials',
    };
    final titleKey = switch (_selectedTab) {
      'content' => 'teacher-course-content-title',
      'materials' => 'teacher-study-materials-title',
      _ => 'teacher-my-courses-title',
    };
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(14, 6, 14, 12),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1000),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Teacher  /  $title',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 4),
              Text(
                title,
                key: ValueKey(titleKey),
                style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 22, height: 1.15),
              ),
              const SizedBox(height: 4),
              Text(
                'Assigned courses and published academic metadata.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 7),
              const _ReadOnlyNotice(),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(child: _AcademicSummary(
                    icon: Icons.menu_book_rounded,
                    value: '${data.courses.length}',
                    label: 'Courses',
                    color: const Color(0xFF2563EB),
                  )),
                  const SizedBox(width: 8),
                  Expanded(child: _AcademicSummary(
                    icon: Icons.library_books_rounded,
                    value: '${data.modules.length}',
                    label: 'Content',
                    color: const Color(0xFF8B5CF6),
                  )),
                  const SizedBox(width: 8),
                  Expanded(child: _AcademicSummary(
                    icon: Icons.folder_rounded,
                    value: '${data.materials.length}',
                    label: 'Materials',
                    color: const Color(0xFF10B981),
                  )),
                ],
              ),
              const SizedBox(height: 8),
              _buildTabs(context),
              const SizedBox(height: 12),
              if (_selectedTab == 'courses')
                _buildCourses(context, data)
              else if (_selectedTab == 'content')
                _buildContent(context, data)
              else
                _buildMaterials(context, data),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTabs(BuildContext context) {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        _tabChip(context, 'courses', 'My Courses'),
        _tabChip(context, 'content', 'Course Content'),
        _tabChip(context, 'materials', 'Study Materials'),
      ],
    );
  }

  Widget _tabChip(BuildContext context, String tab, String label) {
    return ChoiceChip(
      key: ValueKey('teacher-academic-tab-$tab'),
      label: Text(label),
      selected: _selectedTab == tab,
      onSelected: (selected) {
        if (!selected) return;
        setState(() {
          _selectedTab = tab;
          _searchController.clear();
          _materialType = '';
          _courseFilter = '';
          _batchFilter = '';
        });
      },
    );
  }

  Widget _buildCourses(BuildContext context, LocalTeacherAcademicData data) {
    final query = _searchController.text.trim().toLowerCase();
    final courses = data.courses.where((course) {
      final searchable = [
        course.name,
        course.code,
        course.category,
        ...course.batches.expand((batch) => [batch.name, batch.code]),
      ].join(' ').toLowerCase();
      return searchable.contains(query);
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _searchField(
          key: 'teacher-academic-course-search',
          hint: 'Search course or assigned batch',
        ),
        const SizedBox(height: 8),
        Text(
          '${courses.length} of ${data.courses.length} assigned courses',
          key: const ValueKey('teacher-academic-course-count'),
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: 10),
        if (courses.isEmpty)
          _EmptyAcademicState(
            title: data.courses.isEmpty
                ? 'No assigned courses'
                : 'No courses match this search',
            detail: data.courses.isEmpty
                ? 'Courses linked to your assigned batches will appear here.'
                : 'Try another course or batch search.',
          )
        else
          for (final course in courses)
            Card(
              key: ValueKey('teacher-academic-course-${course.id}'),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      course.name,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text('${course.code} · ${course.category}'),
                    const SizedBox(height: 8),
                    Text(
                      '${course.batches.length} assigned '
                      '${course.batches.length == 1 ? 'batch' : 'batches'}',
                      style: Theme.of(context).textTheme.labelLarge,
                    ),
                    for (final batch in course.batches)
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.groups_2_outlined),
                        title: Text(batch.name),
                        subtitle: Text('Batch code: ${batch.code}'),
                      ),
                  ],
                ),
              ),
            ),
      ],
    );
  }

  Widget _buildContent(BuildContext context, LocalTeacherAcademicData data) {
    final query = _searchController.text.trim().toLowerCase();
    final modules = data.modules.where((module) {
      return _matchesScope(module.courseName, module.batchId, data) &&
          [
            module.title,
            module.courseName,
            module.batchName,
            ...module.lessons.map((lesson) => lesson.title),
          ].join(' ').toLowerCase().contains(query);
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _searchField(
          key: 'teacher-academic-content-search',
          hint: 'Search published modules or lessons',
        ),
        const SizedBox(height: 8),
        _scopeFilters(context, data, 'content'),
        const SizedBox(height: 10),
        if (modules.isEmpty)
          _EmptyAcademicState(
            title: data.modules.isEmpty
                ? 'No published content metadata'
                : 'No content matches this search',
            detail: data.modules.isEmpty
                ? 'Published metadata for assigned batches will appear here.'
                : 'Try another module or lesson search.',
          )
        else
          for (final module in modules)
            Card(
              key: ValueKey('teacher-academic-module-${module.id}'),
              child: ExpansionTile(
                initiallyExpanded: true,
                leading: const Icon(Icons.library_books_outlined),
                trailing: const Chip(label: Text('Published')),
                title: Text(module.title),
                subtitle: Text(
                  '${module.courseName} · ${module.batchName} · '
                  '${module.lessons.length} lessons · '
                  '${module.resourceCount} resources',
                ),
                children: [
                  for (final lesson in module.lessons)
                    ListTile(
                      title: Text(lesson.title),
                      subtitle: Text(
                        '${lesson.durationMinutes} min · '
                        '${lesson.resourceCount} resources · Published',
                      ),
                    ),
                  const Padding(
                    padding: EdgeInsets.fromLTRB(16, 0, 16, 14),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Text(
                        'Published metadata only. Lesson text and files are unavailable.',
                      ),
                    ),
                  ),
                ],
              ),
            ),
      ],
    );
  }

  Widget _buildMaterials(BuildContext context, LocalTeacherAcademicData data) {
    final query = _searchController.text.trim().toLowerCase();
    final types = data.materials.map((material) => material.type).toSet()
      ..removeWhere((type) => type.isEmpty);
    final materials = data.materials.where((material) {
      final searchable = [
        material.name,
        material.type,
        material.moduleTitle,
        material.courseName,
        material.batchName,
      ].join(' ').toLowerCase();
      return searchable.contains(query) &&
          _matchesScope(material.courseName, material.batchId, data) &&
          (_materialType.isEmpty || material.type == _materialType);
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _searchField(
          key: 'teacher-academic-material-search',
          hint: 'Search name, type, course, or batch',
        ),
        const SizedBox(height: 10),
        _scopeFilters(context, data, 'materials'),
        const SizedBox(height: 6),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: FilledButton.icon(
            key: const ValueKey('teacher-notes-upload'),
            onPressed: _batchFilter.isEmpty ? null : _uploadNotes,
            icon: const Icon(Icons.upload_file_outlined),
            label: Text(_batchFilter.isEmpty ? 'Select a batch to upload notes' : 'Upload PDF notes'),
          ),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            _materialTypeChip(context, '', 'All types'),
            for (final type in types) _materialTypeChip(context, type, type),
          ],
        ),
        const SizedBox(height: 10),
        Text(
          '${materials.length} of ${data.materials.length} assigned resources',
          key: const ValueKey('teacher-academic-material-count'),
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: 8),
        if (materials.isEmpty)
          _EmptyAcademicState(
            title: data.materials.isEmpty
                ? 'No published material metadata'
                : 'No materials match these filters',
            detail: data.materials.isEmpty
                ? 'Published material metadata for assigned batches will appear here.'
                : 'Try another search or material type.',
          )
        else
          for (final material in materials)
            Card(
              key: ValueKey('teacher-academic-material-${material.id}'),
              child: ListTile(
                leading: const Icon(Icons.description_outlined),
                title: Text(material.name),
                subtitle: Text(
                  '${material.type} · ${material.moduleTitle}\n'
                  '${material.courseName} · ${material.batchName}',
                ),
                isThreeLine: true,
                trailing: material.filePath == null
                    ? const Icon(Icons.lock_outline)
                    : IconButton(
                        tooltip: 'Download PDF',
                        icon: const Icon(Icons.download_outlined),
                        onPressed: () => LocalPdfService.saveLocalPdf(
                          material.filePath!,
                          material.name,
                        ),
                      ),
              ),
            ),
        const SizedBox(height: 8),
        Text(
          'PDF notes are shared only with students enrolled in the selected batch.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    );
  }

  Widget _materialTypeChip(BuildContext context, String type, String label) {
    return ChoiceChip(
      key: ValueKey('teacher-academic-material-type-$type'),
      label: Text(label),
      selected: _materialType == type,
      onSelected: (selected) {
        setState(() => _materialType = selected ? type : '');
      },
    );
  }

  Future<void> _uploadNotes() async {
    if (_batchFilter.isEmpty) return;
    try {
      final file = await LocalPdfService.pickPdf();
      if (file == null || !mounted) return;
      final path = file['path'] as String?;
      final name = file['name'] as String?;
      if (path == null || name == null) return;
      await ref.read(learningRepositoryProvider).publishTeacherNote(
        teacherId: demoTeacherId,
        batchId: _batchFilter,
        name: name,
        filePath: path,
      );
      if (!mounted) return;
      ref.invalidate(teacherAcademicDataProvider);
      ref.invalidate(studentWorkProvider);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Notes published to the selected batch.')),
      );
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Unable to upload notes: $error')),
      );
    }
  }

  Widget _searchField({required String key, required String hint}) {
    return TextField(
      key: ValueKey(key),
      controller: _searchController,
      onChanged: (_) => setState(() {}),
      decoration: InputDecoration(
        prefixIcon: const Icon(Icons.search_rounded),
        hintText: hint,
        suffixIcon: _searchController.text.isEmpty
            ? null
            : IconButton(
                tooltip: 'Clear search',
                onPressed: () => setState(_searchController.clear),
                icon: const Icon(Icons.close_rounded),
              ),
      ),
    );
  }

  Widget _scopeFilters(
    BuildContext context,
    LocalTeacherAcademicData data,
    String keyPrefix,
  ) {
    final batches = data.courses
        .where((course) => _courseFilter.isEmpty || course.id == _courseFilter)
        .expand((course) => course.batches)
        .toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Course', style: Theme.of(context).textTheme.labelSmall),
        SizedBox(
          height: 38,
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(children: [
              _scopeChip(
                key: '$keyPrefix-course-all',
                label: 'All courses',
                selected: _courseFilter.isEmpty,
                onSelected: () => setState(() {
                  _courseFilter = '';
                  _batchFilter = '';
                }),
              ),
              for (final course in data.courses) ...[
                const SizedBox(width: 7),
                _scopeChip(
                  key: '$keyPrefix-course-${course.id}',
                  label: course.name,
                  selected: _courseFilter == course.id,
                  onSelected: () => setState(() {
                    _courseFilter = course.id;
                    _batchFilter = '';
                  }),
                ),
              ],
            ]),
          ),
        ),
        const SizedBox(height: 6),
        Text('Batch', style: Theme.of(context).textTheme.labelSmall),
        SizedBox(
          height: 38,
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(children: [
              _scopeChip(
                key: '$keyPrefix-batch-all',
                label: 'All batches',
                selected: _batchFilter.isEmpty,
                onSelected: () => setState(() => _batchFilter = ''),
              ),
              for (final batch in batches) ...[
                const SizedBox(width: 7),
                _scopeChip(
                  key: '$keyPrefix-batch-${batch.id}',
                  label: batch.name,
                  selected: _batchFilter == batch.id,
                  onSelected: () => setState(() => _batchFilter = batch.id),
                ),
              ],
            ]),
          ),
        ),
      ],
    );
  }

  Widget _scopeChip({
    required String key,
    required String label,
    required bool selected,
    required VoidCallback onSelected,
  }) {
    return ChoiceChip(
      key: ValueKey('teacher-academic-$key'),
      label: Text(label),
      selected: selected,
      onSelected: (_) => onSelected(),
      visualDensity: VisualDensity.compact,
    );
  }

  bool _matchesScope(
    String courseName,
    String batchId,
    LocalTeacherAcademicData data,
  ) {
    if (_batchFilter.isNotEmpty && batchId != _batchFilter) return false;
    if (_courseFilter.isEmpty) return true;
    return data.courses.any(
      (course) => course.id == _courseFilter && course.name == courseName,
    );
  }

  String _validTab(String value) =>
      const {'courses', 'content', 'materials'}.contains(value)
      ? value
      : 'courses';
}

class _AcademicSummary extends StatelessWidget {
  const _AcademicSummary({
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
  Widget build(BuildContext context) => Container(
    height: 72,
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: const Color(0xFFE1E9F7)),
    ),
    child: Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(icon, color: color, size: 22),
        Text(value,
            style: const TextStyle(
              color: skilloraNavy,
              fontSize: 17,
              fontWeight: FontWeight.w900,
            )),
        Text(label,
            style: const TextStyle(
              color: skilloraNavy,
              fontSize: 9,
              fontWeight: FontWeight.w700,
            )),
      ],
    ),
  );
}

class _ReadOnlyNotice extends StatelessWidget {
  const _ReadOnlyNotice();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(10),
      ),
      child: const Text(
        'Assigned-batch scope · Read-only course details and published metadata',
      ),
    );
  }
}

class _EmptyAcademicState extends StatelessWidget {
  const _EmptyAcademicState({required this.title, required this.detail});

  final String title;
  final String detail;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            const Icon(Icons.menu_book_outlined),
            const SizedBox(height: 8),
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 4),
            Text(detail, textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }
}
