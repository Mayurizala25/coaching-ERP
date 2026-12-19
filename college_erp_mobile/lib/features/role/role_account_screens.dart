import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';
import '../auth/local_login_service.dart';

class RoleAccountScreen extends ConsumerWidget {
  const RoleAccountScreen({
    super.key,
    required this.role,
    required this.email,
    required this.moduleId,
  });

  final LocalUserRole role;
  final String email;
  final String moduleId;

  bool get _isStudent => role == LocalUserRole.student;
  bool get _isNotifications => moduleId == 'notifications';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final title = _isNotifications ? 'Notifications' : 'My Profile';
    final roleLabel = _isStudent ? 'Student' : 'Teacher';
    final account = ref.watch(
      roleAccountProvider(_isStudent ? 'student' : 'teacher'),
    );

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: responsivePagePadding(context),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 920),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '$roleLabel  /  $title',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 4),
              Text(
                title,
                key: ValueKey(
                  '${_isStudent ? 'student' : 'teacher'}-${moduleId == 'my-profile' ? 'profile' : moduleId}-title',
                ),
                style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 22, height: 1.15),
              ),
              const SizedBox(height: 4),
              Text(
                _isNotifications
                    ? 'Updates for your account only.'
                    : 'Profile information for your signed-in account.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 8),
              account.when(
                loading: () => _AccountPanel(
                  title: title,
                  subtitle: _isNotifications
                      ? 'Loading your local notifications…'
                      : 'Loading your profile…',
                  child: const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Row(
                      children: [
                        Icon(Icons.hourglass_empty_outlined),
                        SizedBox(width: 10),
                        Text('Loading…'),
                      ],
                    ),
                  ),
                ),
                error: (_, _) => _AccountPanel(
                  title: title,
                  subtitle: _isNotifications
                      ? 'Local notifications could not be loaded.'
                      : 'Local profile details could not be loaded.',
                  child: OutlinedButton.icon(
                    key: const ValueKey('role-account-retry'),
                    onPressed: () => ref.invalidate(
                      roleAccountProvider(_isStudent ? 'student' : 'teacher'),
                    ),
                    icon: const Icon(Icons.refresh),
                    label: const Text('Retry'),
                  ),
                ),
                data: (data) => _isNotifications
                    ? _notificationsPanel(context, data.notifications)
                    : _profilePanel(context, data),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }

  Widget _notificationsPanel(
    BuildContext context,
    List<LocalNotification> notifications,
  ) {
    if (notifications.isNotEmpty) {
      return _AccountPanel(
        title: 'Notifications',
        subtitle: _isStudent
            ? 'Local notification records for your account.'
            : 'Only your own safe notification envelope may be shown.',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final notification in notifications)
              _AccountDetail(
                label: notification.title,
                value: notification.message,
              ),
          ],
        ),
      );
    }
    final title = _isStudent
        ? 'No notifications are available.'
        : 'No authorized notification envelope available';
    final detail = _isStudent
        ? 'Notifications will appear here only when an approved event and recipient rule are available. No delivery provider is connected.'
        : "No notification records are available. Other users' data is never shown.";
    return _AccountPanel(
      title: 'Notifications',
      subtitle: _isStudent
          ? 'No notification records are available.'
          : 'Only your own safe notification envelope may be shown.',
      child: _EmptyAccountState(
        icon: Icons.notifications_none_outlined,
        title: title,
        detail: detail,
      ),
    );
  }

  Widget _profilePanel(BuildContext context, RoleAccountData? data) {
    final details = _isStudent
        ? <(String, String)>[
            ('Full name', data?.student?.name ?? 'Unavailable'),
            ('Admission number', data?.student?.id ?? 'Unavailable'),
            ('Email address', data?.student?.email ?? email),
            (
              'Enrolled course',
              data == null || data.courseNames.isEmpty
                  ? 'Unavailable'
                  : data.courseNames.join(', '),
            ),
            (
              'Enrolled batch',
              data == null || data.batchNames.isEmpty
                  ? 'Unavailable'
                  : data.batchNames.join(', '),
            ),
            ('Account status', data?.student?.status ?? 'Unavailable'),
            ('Phone', data?.student?.phone ?? 'Unavailable'),
            ('Date of birth', data?.student?.dateOfBirth ?? 'Unavailable'),
            ('Guardian', data?.student?.guardianName ?? 'Unavailable'),
            ('Address', data?.student?.address ?? 'Unavailable'),
          ]
        : <(String, String)>[
            ('Display name', data?.teacher?.name ?? 'Unavailable'),
            ('Email address', data?.teacher?.email ?? email),
            ('Phone', data?.teacher?.phone ?? 'Unavailable'),
            ('Employee ID', data?.teacher?.employeeId ?? 'Unavailable'),
            ('Employment type', data?.teacher?.employmentType ?? 'Unavailable'),
            ('Joining date', data?.teacher?.joiningDate ?? 'Unavailable'),
            ('Specialization', data?.teacher?.specialization ?? 'Unavailable'),
            ('Biography', data?.teacher?.biography ?? 'Unavailable'),
            (
              'Assigned batch IDs',
              data?.teacher?.assignedBatchIds.isNotEmpty == true
                  ? data!.teacher!.assignedBatchIds.join(', ')
                  : 'Unavailable',
            ),
            ('Account status', data?.teacher?.status ?? 'Unavailable'),
          ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _AccountPanel(
          title: _isStudent ? 'Student profile' : 'Basic profile',
          subtitle: _isStudent
              ? 'Admission and enrollment information available for your account.'
              : 'Your own basic identity details.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (final (label, value) in details)
                _AccountDetail(label: label, value: value),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                key: ValueKey(
                  '${_isStudent ? 'student' : 'teacher'}-profile-edit',
                ),
                onPressed: null,
                icon: const Icon(Icons.lock_outline),
                label: const Text('Edit profile'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        _AccountNotice(
          icon: Icons.info_outline,
          text: _isStudent
              ? 'Guardian and contact phone details are not stored on this device.'
              : 'Only your own locally stored profile details are shown.',
        ),
      ],
    );
  }
}

class _AccountPanel extends StatelessWidget {
  const _AccountPanel({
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
            const SizedBox(height: 4),
            Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 7),
            child,
          ],
        ),
      ),
    );
  }
}

class _AccountDetail extends StatelessWidget {
  const _AccountDetail({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: colors.surfaceContainerHighest.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(10),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final stacked = constraints.maxWidth < 420;
          final labelWidget = Text(
            label,
            style: Theme.of(context).textTheme.bodySmall,
          );
          final valueWidget = Text(
            value,
            textAlign: stacked ? TextAlign.start : TextAlign.end,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w600),
          );
          return stacked
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    labelWidget,
                    const SizedBox(height: 3),
                    valueWidget,
                  ],
                )
              : Row(
                  children: [
                    Expanded(child: labelWidget),
                    const SizedBox(width: 12),
                    Flexible(child: valueWidget),
                  ],
                );
        },
      ),
    );
  }
}

class _AccountNotice extends StatelessWidget {
  const _AccountNotice({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: colors.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: colors.primary.withValues(alpha: 0.18)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: colors.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text, style: Theme.of(context).textTheme.bodySmall),
          ),
        ],
      ),
    );
  }
}

class _EmptyAccountState extends StatelessWidget {
  const _EmptyAccountState({
    required this.icon,
    required this.title,
    required this.detail,
  });

  final IconData icon;
  final String title;
  final String detail;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: colors.surfaceContainerHighest.withValues(alpha: 0.38),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        children: [
          Icon(icon, size: 32, color: colors.primary),
          const SizedBox(height: 10),
          Text(
            title,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 6),
          Text(
            detail,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ],
      ),
    );
  }
}
