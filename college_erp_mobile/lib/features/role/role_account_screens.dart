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
              const SizedBox(height: 10),
              Text(
                title,
                key: ValueKey(
                  '${_isStudent ? 'student' : 'teacher'}-${moduleId == 'my-profile' ? 'profile' : moduleId}-title',
                ),
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 4),
              Text(
                _isNotifications
                    ? 'Updates for your account only.'
                    : 'Read-only information for your signed-in account.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 16),
              account.when(
                loading: () => _isNotifications
                    ? _AccountPanel(
                        title: title,
                        subtitle: 'Loading local account records…',
                        child: const Padding(
                          padding: EdgeInsets.symmetric(vertical: 16),
                          child: Row(
                            children: [
                              Icon(Icons.hourglass_empty_outlined),
                              SizedBox(width: 10),
                              Text('Loading…'),
                            ],
                          ),
                        ),
                      )
                    : _profilePanel(context, null),
                error: (_, _) => _isNotifications
                    ? _AccountPanel(
                        title: title,
                        subtitle: 'Local notifications could not be loaded.',
                        child: OutlinedButton.icon(
                          key: const ValueKey('role-account-retry'),
                          onPressed: () => ref.invalidate(
                            roleAccountProvider(
                              _isStudent ? 'student' : 'teacher',
                            ),
                          ),
                          icon: const Icon(Icons.refresh),
                          label: const Text('Retry'),
                        ),
                      )
                    : _profilePanel(context, null),
                data: (data) => _isNotifications
                    ? _notificationsPanel(context, data.notifications)
                    : _profilePanel(context, data),
              ),
              const SizedBox(height: 16),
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

  Widget _notificationsPanel(
    BuildContext context,
    List<LocalNotification> notifications,
  ) {
    if (notifications.isNotEmpty) {
      return _AccountPanel(
        title: 'Notifications',
        subtitle: _isStudent
            ? 'Records available for this demo account.'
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
        : "No safe envelope records exist in this local demo. Restricted payload details, other users' data, and mark-read actions are unavailable.";
    return _AccountPanel(
      title: 'Notifications',
      subtitle: _isStudent
          ? 'No records are available for this demo account.'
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
            ('Full name', data?.student?.name ?? 'Student Demo'),
            ('Admission number', data?.student?.id ?? 'STU-DEMO-001'),
            ('Email address', data?.student?.email ?? email),
            (
              'Enrolled course',
              data == null || data.courseNames.isEmpty
                  ? 'Mathematics'
                  : data.courseNames.join(', '),
            ),
            (
              'Enrolled batch',
              data == null || data.batchNames.isEmpty
                  ? 'Foundation Batch'
                  : data.batchNames.join(', '),
            ),
          ]
        : <(String, String)>[
            ('Display name', data?.teacher?.name ?? 'Teacher Demo'),
            ('Email address', data?.teacher?.email ?? email),
          ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _AccountPanel(
          title: _isStudent ? 'Student profile' : 'Basic profile',
          subtitle: _isStudent
              ? 'Your local demo admission and enrollment information.'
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
              ? "Fictional local-demo data only. Guardian, security, and other Students' details are not shown. Profile editing is not enabled."
              : 'Only basic identity details are available in this mobile demo. Additional profile fields and editing are not enabled.',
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
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 4),
            Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 14),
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
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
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
      padding: const EdgeInsets.all(14),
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
      padding: const EdgeInsets.all(20),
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
