import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/models/learning_models.dart';
import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';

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
  String _courseFilter = '';
  String _batchFilter = '';
  String? _selectedLearner;

  List<LocalTeacherRosterLearner> _filteredLearners(
    List<LocalTeacherRosterLearner> learners,
  ) {
    final query = _searchController.text.trim().toLowerCase();
    return learners.where((learner) {
      final matchesSearch =
          '${learner.displayName} ${learner.courseName} ${learner.batchName}'
              .toLowerCase()
              .contains(query);
      return matchesSearch &&
          (_courseFilter.isEmpty || learner.courseName == _courseFilter) &&
          (_batchFilter.isEmpty || learner.batchName == _batchFilter);
    }).toList();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(teacherStudentRosterProvider)
        .when(
          data: (learners) => _buildRoster(context, learners),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load assigned learners: $error'),
            ),
          ),
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
        );
  }

  Widget _buildRoster(
    BuildContext context,
    List<LocalTeacherRosterLearner> learners,
  ) {
    final filteredLearners = _filteredLearners(learners);
    final selectedLearner = filteredLearners
        .where((learner) => learner.id == _selectedLearner)
        .firstOrNull;
    final courses =
        learners.map((learner) => learner.courseName).toSet().toList()..sort();
    final batches =
        learners.map((learner) => learner.batchName).toSet().toList()..sort();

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
                'Teacher  /  My Students',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 4),
              Text(
                'My Students',
                key: const ValueKey('teacher-my-students-title'),
                style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 22, height: 1.15),
              ),
              const SizedBox(height: 4),
              Text(
                'View anonymized learners in your assigned batches.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 7),
              const _ScopeNotice(),
              const SizedBox(height: 10),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  _StudentMetric(
                    label: 'Assigned learners',
                    value: '${learners.length}',
                  ),
                  _StudentMetric(
                    label: 'Linked courses',
                    value: '${courses.length}',
                  ),
                  _StudentMetric(
                    label: 'Assigned batches',
                    value: '${batches.length}',
                  ),
                  _StudentMetric(label: 'Profile access', value: 'Safe'),
                ],
              ),
              const SizedBox(height: 10),
              _StudentPanel(
                title: 'Find assigned learners',
                subtitle:
                    'Search and filter the anonymized roster for your assignments.',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      key: const ValueKey('teacher-student-search'),
                      controller: _searchController,
                      onChanged: (_) => setState(() {}),
                      decoration: InputDecoration(
                        prefixIcon: const Icon(Icons.search_rounded),
                        hintText: 'Search learner, course, or batch',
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
                    Text(
                      'Assigned batch',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 6),
                    _FilterChips(
                      selected: _batchFilter,
                      options: [
                        ('', 'All assigned batches'),
                        ...batches.map((batch) => (batch, batch)),
                      ],
                      onSelected: (value) => setState(() {
                        _batchFilter = value;
                        _selectedLearner = null;
                      }),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Course',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 6),
                    _FilterChips(
                      selected: _courseFilter,
                      options: [
                        ('', 'All courses'),
                        ...courses.map((course) => (course, course)),
                      ],
                      onSelected: (value) => setState(() {
                        _courseFilter = value;
                        _selectedLearner = null;
                      }),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 10,
                      runSpacing: 6,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(
                          '${filteredLearners.length} of ${learners.length} anonymized assigned learners',
                          key: const ValueKey('teacher-student-result-count'),
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                        TextButton(
                          key: const ValueKey('teacher-student-clear-filters'),
                          onPressed: _clearFilters,
                          child: const Text('Clear filters'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _StudentPanel(
                title: 'Assigned roster',
                subtitle:
                    'Only anonymized learner labels and assigned course/batch are shown.',
                child: filteredLearners.isEmpty
                    ? _EmptyLearners(hasRoster: learners.isNotEmpty)
                    : Column(
                        children: [
                          for (final learner in filteredLearners) ...[
                            _LearnerCard(
                              learner: learner,
                              selected: learner.id == _selectedLearner,
                              onTap: () => setState(
                                () => _selectedLearner = learner.id,
                              ),
                            ),
                            if (learner != filteredLearners.last)
                              const SizedBox(height: 10),
                          ],
                        ],
                      ),
              ),
              if (selectedLearner != null) ...[
                const SizedBox(height: 12),
                _LearnerProfile(
                  learner: selectedLearner,
                  onClose: () => setState(() => _selectedLearner = null),
                  onViewBatches: () => widget.onNavigate('my-batches'),
                ),
              ],
              const SizedBox(height: 12),
              Text(
                'Student access is read-only and limited to assigned roster details.',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _clearFilters() {
    setState(() {
      _searchController.clear();
      _courseFilter = '';
      _batchFilter = '';
      _selectedLearner = null;
    });
  }
}

class _ScopeNotice extends StatelessWidget {
  const _ScopeNotice();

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
          Icon(Icons.shield_outlined, size: 18, color: color),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Roster entries for your assigned batches.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ],
      ),
    );
  }
}

class _StudentMetric extends StatelessWidget {
  const _StudentMetric({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 155,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(value, style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 4),
              Text(label, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
      ),
    );
  }
}

class _StudentPanel extends StatelessWidget {
  const _StudentPanel({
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

class _FilterChips extends StatelessWidget {
  const _FilterChips({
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
    return SizedBox(
      height: 38,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            for (var index = 0; index < options.length; index++) ...[
              if (index > 0) const SizedBox(width: 7),
              _chip(context, colors, options[index]),
            ],
          ],
        ),
      ),
    );
  }

  Widget _chip(
    BuildContext context,
    ColorScheme colors,
    (String, String) option,
  ) {
    final active = selected == option.$1;
    return ChoiceChip(
      key: ValueKey('teacher-filter-${option.$1}-${option.$2}'),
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

class _LearnerCard extends StatelessWidget {
  const _LearnerCard({
    required this.learner,
    required this.selected,
    required this.onTap,
  });

  final LocalTeacherRosterLearner learner;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        key: ValueKey(
          'teacher-learner-${learner.displayName.toLowerCase().replaceAll(' ', '-')}',
        ),
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(
            border: Border.all(
              color: selected ? colors.primary : Colors.transparent,
              width: selected ? 2 : 0,
            ),
            borderRadius: BorderRadius.circular(12),
          ),
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              CircleAvatar(
                backgroundColor: colors.primary.withValues(alpha: 0.12),
                foregroundColor: colors.primary,
                child: const Icon(Icons.person_outline),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      learner.displayName,
                      style: Theme.of(context).textTheme.labelLarge,
                    ),
                    const SizedBox(height: 3),
                    Text(
                      learner.courseName,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    Text(
                      learner.batchName,
                      style: Theme.of(context).textTheme.bodySmall,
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

class _LearnerProfile extends StatelessWidget {
  const _LearnerProfile({
    required this.learner,
    required this.onClose,
    required this.onViewBatches,
  });

  final LocalTeacherRosterLearner learner;
  final VoidCallback onClose;
  final VoidCallback onViewBatches;

  @override
  Widget build(BuildContext context) {
    return _StudentPanel(
      title: learner.displayName,
      subtitle: 'Anonymized assigned-roster entry',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _ProfileDetail(label: 'Course', value: learner.courseName),
          _ProfileDetail(label: 'Assigned batch', value: learner.batchName),
          const SizedBox(height: 8),
          Text(
            'Personal identifiers, contact details, attendance status, fees, and account information are not shown.',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton(
                key: const ValueKey('teacher-student-profile-close'),
                onPressed: onClose,
                child: const Text('Close profile'),
              ),
              OutlinedButton.icon(
                onPressed: onViewBatches,
                icon: const Icon(Icons.groups_2_outlined),
                label: const Text('View assigned batches'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ProfileDetail extends StatelessWidget {
  const _ProfileDetail({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: Theme.of(context).textTheme.bodySmall),
          ),
          const SizedBox(width: 10),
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

class _EmptyLearners extends StatelessWidget {
  const _EmptyLearners({required this.hasRoster});

  final bool hasRoster;

  @override
  Widget build(BuildContext context) {
    final color = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.surfaceContainerHighest.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        children: [
          Icon(Icons.people_outline, color: color.primary, size: 28),
          const SizedBox(height: 8),
          Text(
            !hasRoster
                ? 'No learners in this assigned scope'
                : 'No learners match these filters',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 4),
          Text(
            'Only anonymized entries from assigned batches are displayed.',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ),
    );
  }
}
