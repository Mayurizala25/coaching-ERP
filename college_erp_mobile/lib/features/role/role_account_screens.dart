import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/local/providers.dart';
import '../../shared/ui/page_layout.dart';
import '../../shared/ui/skillora_brand.dart';
import '../auth/local_login_service.dart';
import '../auth/logout_confirmation.dart';

class _TeacherAccountView extends StatelessWidget {
  const _TeacherAccountView({
    required this.moduleId,
    required this.email,
    required this.data,
    required this.ref,
  });

  final String moduleId;
  final String email;
  final RoleAccountData data;
  final WidgetRef ref;

  bool get _notifications => moduleId == 'notifications';

  @override
  Widget build(BuildContext context) {
    if (_notifications) return _TeacherNotificationsView(items: data.notifications);
    return _buildProfile(context);
  }

  Widget _buildProfile(BuildContext context) {
    final teacher = data.teacher;
    final assignedBatches = teacher?.assignedBatchIds ?? const <String>[];
    final batchLabel = assignedBatches.isEmpty
        ? 'No batches assigned'
        : assignedBatches.join(', ');
    final displayName =
        (teacher?.name.trim().isNotEmpty ?? false) ? teacher!.name.trim() : 'Teacher';
    final roleSubtitle =
        (teacher?.employmentType?.trim().isNotEmpty ?? false)
            ? teacher!.employmentType!.trim()
            : 'Academic Faculty';
    final initials = displayName
        .split(RegExp(r'\s+'))
        .where((p) => p.isNotEmpty)
        .take(2)
        .map((p) => p[0].toUpperCase())
        .join();

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: EdgeInsets.fromLTRB(
        14,
        10,
        14,
        24 + MediaQuery.paddingOf(context).bottom,
      ),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 780),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'My Profile',
                key: ValueKey('teacher-profile-title'),
                style: TextStyle(
                  color: skilloraNavy,
                  fontSize: 21,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFFE1E9F7)),
                ),
                child: Column(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(3),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: skilloraGold, width: 2.5),
                      ),
                      child: CircleAvatar(
                        radius: 34,
                        backgroundColor: skilloraNavy,
                        child: Text(
                          initials.isEmpty ? 'T' : initials,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      displayName,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: skilloraNavy,
                        fontSize: 19,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      roleSubtitle,
                      style: const TextStyle(
                        color: Color(0xFF64748B),
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    if (teacher?.employeeId?.isNotEmpty == true) ...[
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEAF1FF),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          teacher!.employeeId!,
                          style: const TextStyle(
                            color: Color(0xFF0A4DA6),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFFE1E9F7)),
                ),
                child: Column(
                  children: [
                    _profileIconRow(
                      Icons.mail_outline_rounded,
                      'Email',
                      teacher?.email ?? email,
                    ),
                    _profileDivider(),
                    _profileIconRow(
                      Icons.phone_outlined,
                      'Phone',
                      teacher?.phone ?? 'Unavailable',
                    ),
                    _profileDivider(),
                    _profileIconRow(
                      Icons.menu_book_rounded,
                      'Department / Specialization',
                      teacher?.specialization ?? 'Unavailable',
                    ),
                    _profileDivider(),
                    _profileIconRow(
                      Icons.groups_rounded,
                      'Assigned Batches',
                      batchLabel,
                    ),
                    _profileDivider(),
                    _profileIconRow(
                      Icons.calendar_today_outlined,
                      'Joining Date',
                      teacher?.joiningDate ?? 'Unavailable',
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                height: 44,
                child: FilledButton.icon(
                  onPressed: null,
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFF0A4DA6),
                    disabledBackgroundColor: const Color(0xFFEAF1FF),
                    disabledForegroundColor: const Color(0xFF64748B),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  icon: const Icon(Icons.lock_outline_rounded, size: 17),
                  label: const Text(
                    'Edit Profile',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFFE1E9F7)),
                ),
                child: Column(
                  children: [
                    ListTile(
                      dense: true,
                      leading: const Icon(
                        Icons.settings_outlined,
                        color: skilloraNavy,
                        size: 20,
                      ),
                      title: const Text(
                        'Settings',
                        style: TextStyle(
                          color: skilloraNavy,
                          fontWeight: FontWeight.w700,
                          fontSize: 13.5,
                        ),
                      ),
                      trailing: const Text(
                        'Local mode',
                        style: TextStyle(
                          color: Color(0xFF64748B),
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                    _profileDivider(),
                    ListTile(
                      key: const ValueKey('profile-logout-button'),
                      dense: true,
                      leading: const Icon(
                        Icons.logout_rounded,
                        color: Color(0xFFB91C1C),
                        size: 20,
                      ),
                      title: const Text(
                        'Logout',
                        style: TextStyle(
                          color: Color(0xFFB91C1C),
                          fontWeight: FontWeight.w800,
                          fontSize: 13.5,
                        ),
                      ),
                      trailing: const Icon(
                        Icons.chevron_right_rounded,
                        color: Color(0xFFB91C1C),
                        size: 20,
                      ),
                      onTap: () => confirmAndSignOut(context, ref),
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

  Widget _profileDivider() => const Divider(
        height: 1,
        thickness: 1,
        color: Color(0xFFEEF2FA),
      );

  Widget _profileIconRow(IconData icon, String label, String value) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 9),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: const Color(0xFFEAF1FF),
                borderRadius: BorderRadius.circular(9),
              ),
              child: Icon(icon, size: 17, color: const Color(0xFF0A4DA6)),
            ),
            const SizedBox(width: 11),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: const TextStyle(
                      color: Color(0xFF64748B),
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 1),
                  Text(
                    value,
                    style: const TextStyle(
                      color: skilloraNavy,
                      fontSize: 13.5,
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

class _TeacherNotificationsView extends StatefulWidget {
  const _TeacherNotificationsView({required this.items});

  final List<LocalNotification> items;

  @override
  State<_TeacherNotificationsView> createState() =>
      _TeacherNotificationsViewState();
}

class _TeacherNotificationsViewState extends State<_TeacherNotificationsView> {
  final Set<String> _readIds = {};

  (IconData, Color, Color) _iconForTitle(String title) {
    final lower = title.toLowerCase();
    if (lower.contains('assign')) {
      return (
        Icons.assignment_rounded,
        const Color(0xFF0A4DA6),
        const Color(0xFFEAF1FF),
      );
    }
    if (lower.contains('class') || lower.contains('schedule')) {
      return (
        Icons.calendar_month_rounded,
        const Color(0xFFB45309),
        const Color(0xFFFEF3C7),
      );
    }
    if (lower.contains('material') || lower.contains('note')) {
      return (
        Icons.menu_book_rounded,
        const Color(0xFF15803D),
        const Color(0xFFDCFCE7),
      );
    }
    if (lower.contains('attend')) {
      return (
        Icons.fact_check_rounded,
        const Color(0xFF7C3AED),
        const Color(0xFFF3E8FF),
      );
    }
    return (
      Icons.notifications_rounded,
      const Color(0xFF0A4DA6),
      const Color(0xFFEAF1FF),
    );
  }

  @override
  Widget build(BuildContext context) {
    final items = widget.items;
    final unreadCount = items.where((n) => !_readIds.contains(n.id)).length;

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: EdgeInsets.fromLTRB(
        14,
        10,
        14,
        24 + MediaQuery.paddingOf(context).bottom,
      ),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 780),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Expanded(
                    child: Text(
                      'Notifications',
                      key: ValueKey('teacher-notifications-title'),
                      style: TextStyle(
                        color: skilloraNavy,
                        fontSize: 21,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                  if (items.isNotEmpty && unreadCount > 0)
                    TextButton(
                      onPressed: () => setState(() {
                        _readIds.addAll(items.map((e) => e.id));
                      }),
                      child: const Text(
                        'Mark All Read',
                        style: TextStyle(
                          color: Color(0xFF0A4DA6),
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                ],
              ),
              const Text(
                'Updates for your account and assigned academic work.',
                style: TextStyle(color: Color(0xFF64748B), fontSize: 12.5),
              ),
              const SizedBox(height: 12),
              if (items.isEmpty)
                const _EmptyAccountState(
                  icon: Icons.notifications_none_rounded,
                  title: 'No authorized notification envelope available',
                  detail:
                      "No notification records are available. Other users' data is never shown.",
                )
              else
                for (final item in items) ...[
                  Builder(
                    builder: (_) {
                      final isRead = _readIds.contains(item.id);
                      final (icon, fg, bg) = _iconForTitle(item.title);
                      return Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        color: isRead ? Colors.white : const Color(0xFFF6F9FF),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(18),
                          onTap: () => setState(() => _readIds.add(item.id)),
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  width: 38,
                                  height: 38,
                                  decoration: BoxDecoration(
                                    color: bg,
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Icon(icon, color: fg, size: 20),
                                ),
                                const SizedBox(width: 11),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        item.title,
                                        style: TextStyle(
                                          color: skilloraNavy,
                                          fontSize: 13.5,
                                          fontWeight: isRead
                                              ? FontWeight.w700
                                              : FontWeight.w900,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        item.message,
                                        style: const TextStyle(
                                          color: Color(0xFF475569),
                                          fontSize: 12,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                if (!isRead)
                                  Container(
                                    width: 8,
                                    height: 8,
                                    margin: const EdgeInsets.only(
                                      left: 6,
                                      top: 5,
                                    ),
                                    decoration: const BoxDecoration(
                                      color: Color(0xFF0A4DA6),
                                      shape: BoxShape.circle,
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
        ),
      ),
    );
  }
}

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
    final account = ref.watch(
      roleAccountProvider(_isStudent ? 'student' : 'teacher'),
    );

    if (_isStudent) {
      return SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: Column(
          children: [
            const _NotificationsTopWave(),
            Padding(
              padding: responsivePagePadding(context).copyWith(top: 4),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 780),
                  child: account.when(
                    loading: () => const Padding(
                      padding: EdgeInsets.symmetric(vertical: 32),
                      child: Center(
                        child: CircularProgressIndicator.adaptive(),
                      ),
                    ),
                    error: (_, _) => _AccountPanel(
                      isStudent: true,
                      title: title,
                      subtitle: _isNotifications
                          ? 'Local notifications could not be loaded.'
                          : 'Local profile details could not be loaded.',
                      child: OutlinedButton.icon(
                        key: const ValueKey('role-account-retry'),
                        onPressed: () =>
                            ref.invalidate(roleAccountProvider('student')),
                        icon: const Icon(Icons.refresh),
                        label: const Text('Retry'),
                      ),
                    ),
                    data: (data) => _isNotifications
                        ? _StudentNotificationsView(
                            notifications: data.notifications,
                          )
                        : _StudentProfileView(email: email, data: data),
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    return account.when(
      loading: () => const Center(child: CircularProgressIndicator.adaptive()),
      error: (error, _) => Center(
        child: Text('Unable to load local Teacher $title: $error'),
      ),
      data: (data) => _TeacherAccountView(
        moduleId: moduleId,
        email: email,
        data: data,
        ref: ref,
      ),
    );
  }
}

class _AccountPanel extends StatelessWidget {
  const _AccountPanel({
    this.isStudent = false,
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final bool isStudent;
  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: EdgeInsets.all(isStudent ? 14 : 10),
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

enum _NotifCategory { all, assignments, classes, attendance, materials }

class _StudentNotificationsView extends StatefulWidget {
  const _StudentNotificationsView({required this.notifications});

  final List<LocalNotification> notifications;

  @override
  State<_StudentNotificationsView> createState() =>
      _StudentNotificationsViewState();
}

class _StudentNotificationsViewState extends State<_StudentNotificationsView> {
  _NotifCategory _selectedCategory = _NotifCategory.all;
  final Set<String> _readIds = {};

  _NotifCategory _categorize(LocalNotification n) {
    final text = '${n.title} ${n.message}'.toLowerCase();
    if (text.contains('attendance')) return _NotifCategory.attendance;
    if (text.contains('assignment') ||
        text.contains('deadline') ||
        text.contains('submit') ||
        text.contains('worksheet')) {
      return _NotifCategory.assignments;
    }
    if (text.contains('class') ||
        text.contains('session') ||
        text.contains('scheduled') ||
        text.contains('timetable')) {
      return _NotifCategory.classes;
    }
    return _NotifCategory.materials;
  }

  String _categoryLabel(_NotifCategory cat) => switch (cat) {
    _NotifCategory.all => 'All',
    _NotifCategory.assignments => 'Assignments',
    _NotifCategory.classes => 'Classes',
    _NotifCategory.attendance => 'Attendance',
    _NotifCategory.materials => 'Materials',
  };

  (IconData, Color, Color) _categoryStyle(_NotifCategory cat) => switch (cat) {
    _NotifCategory.assignments => (
      Icons.assignment_rounded,
      const Color(0xFFB87800),
      const Color(0xFFFFF1D4),
    ),
    _NotifCategory.classes => (
      Icons.calendar_month_rounded,
      const Color(0xFF0A4DA6),
      const Color(0xFFE6F0FF),
    ),
    _NotifCategory.attendance => (
      Icons.fact_check_rounded,
      const Color(0xFF15803D),
      const Color(0xFFDCFCE7),
    ),
    _NotifCategory.materials || _NotifCategory.all => (
      Icons.menu_book_rounded,
      skilloraNavy,
      const Color(0xFFEAF1FF),
    ),
  };

  String _formatTimestamp(String raw) {
    final parsed = DateTime.tryParse(raw);
    if (parsed == null) return raw;
    final diff = DateTime.now().difference(parsed);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inHours < 1) return '${diff.inMinutes}m ago';
    if (diff.inDays < 1) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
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
    return '${months[parsed.month - 1]} ${parsed.day}';
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    const royalBlue = Color(0xFF0A4DA6);
    final unreadCount = widget.notifications
        .where((n) => !_readIds.contains(n.id))
        .length;
    final filtered = widget.notifications.where((n) {
      if (_selectedCategory == _NotifCategory.all) return true;
      return _categorize(n) == _selectedCategory;
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              width: 3.5,
              height: 20,
              decoration: BoxDecoration(
                color: isDark ? skilloraGold : royalBlue,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                'Notifications',
                key: const ValueKey('student-notifications-title'),
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: isDark ? Colors.white : skilloraNavy,
                ),
              ),
            ),
            if (unreadCount > 0) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF1D4),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFF4D58D)),
                ),
                child: Text(
                  '$unreadCount unread',
                  style: const TextStyle(
                    color: Color(0xFF92400E),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: 4),
              TextButton(
                onPressed: () => setState(() {
                  _readIds.addAll(widget.notifications.map((n) => n.id));
                }),
                style: TextButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 6),
                  minimumSize: const Size(0, 30),
                ),
                child: const Text(
                  'Mark all read',
                  style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: 3),
        Text(
          'Alerts, class updates, and study notifications for your account.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: 12),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (final (index, cat) in _NotifCategory.values.indexed) ...[
                if (index > 0) const SizedBox(width: 8),
                Builder(
                  builder: (context) {
                    final selected = _selectedCategory == cat;
                    return Material(
                      color: selected
                          ? royalBlue
                          : isDark
                          ? const Color(0xFF141E2E)
                          : Colors.white,
                      borderRadius: BorderRadius.circular(24),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(24),
                        onTap: () => setState(() => _selectedCategory = cat),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 7,
                          ),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(
                              color: selected
                                  ? royalBlue
                                  : isDark
                                  ? const Color(0xFF283548)
                                  : const Color(0xFFD6E2F5),
                            ),
                          ),
                          child: Text(
                            _categoryLabel(cat),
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
                      ),
                    );
                  },
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (filtered.isEmpty)
          _EmptyAccountState(
            icon: Icons.notifications_none_outlined,
            title: widget.notifications.isEmpty
                ? 'No notifications are available.'
                : 'No notifications in this category.',
            detail: widget.notifications.isEmpty
                ? 'Updates for your classes, assignments, and materials will appear here.'
                : 'Try switching to All to view all your updates.',
          )
        else
          for (final item in filtered) ...[
            Builder(
              builder: (context) {
                final cat = _categorize(item);
                final (icon, iconColor, iconBg) = _categoryStyle(cat);
                final isUnread = !_readIds.contains(item.id);
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  decoration: BoxDecoration(
                    color: isUnread
                        ? isDark
                              ? const Color(0xFF17253D)
                              : const Color(0xFFF3F7FF)
                        : isDark
                        ? const Color(0xFF141E2E)
                        : Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: isUnread
                          ? royalBlue.withValues(alpha: 0.35)
                          : isDark
                          ? const Color(0xFF283548)
                          : const Color(0xFFE3EAF6),
                    ),
                    boxShadow: isDark
                        ? null
                        : const [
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
                      onTap: () => setState(() {
                        if (isUnread) {
                          _readIds.add(item.id);
                        } else {
                          _readIds.remove(item.id);
                        }
                      }),
                      child: Container(
                        decoration: BoxDecoration(
                          border: Border(
                            left: BorderSide(
                              color: isUnread
                                  ? skilloraGold
                                  : Colors.transparent,
                              width: 3.5,
                            ),
                          ),
                        ),
                        padding: const EdgeInsets.fromLTRB(11, 11, 12, 11),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 38,
                              height: 38,
                              decoration: BoxDecoration(
                                color: iconBg,
                                shape: BoxShape.circle,
                              ),
                              child: Icon(icon, color: iconColor, size: 19),
                            ),
                            const SizedBox(width: 11),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 7,
                                          vertical: 2,
                                        ),
                                        decoration: BoxDecoration(
                                          color: iconBg,
                                          borderRadius: BorderRadius.circular(
                                            10,
                                          ),
                                        ),
                                        child: Text(
                                          _categoryLabel(cat),
                                          style: TextStyle(
                                            color: iconColor,
                                            fontSize: 10,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      ),
                                      const Spacer(),
                                      Text(
                                        _formatTimestamp(item.createdAt),
                                        style: Theme.of(context)
                                            .textTheme
                                            .bodySmall
                                            ?.copyWith(fontSize: 11),
                                      ),
                                      if (isUnread) ...[
                                        const SizedBox(width: 6),
                                        Container(
                                          width: 8,
                                          height: 8,
                                          decoration: const BoxDecoration(
                                            color: royalBlue,
                                            shape: BoxShape.circle,
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                  const SizedBox(height: 5),
                                  Text(
                                    item.title,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleSmall
                                        ?.copyWith(
                                          fontWeight: isUnread
                                              ? FontWeight.w800
                                              : FontWeight.w700,
                                          color: isDark
                                              ? Colors.white
                                              : skilloraNavy,
                                        ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    item.message,
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: Theme.of(context).textTheme.bodySmall
                                        ?.copyWith(
                                          height: 1.35,
                                          color: isDark
                                              ? Colors.white70
                                              : const Color(0xFF475569),
                                        ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ],
      ],
    );
  }
}

class _NotificationsTopWave extends StatelessWidget {
  const _NotificationsTopWave();

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 18,
    width: double.infinity,
    child: CustomPaint(painter: _NotificationsWavePainter()),
  );
}

class _StudentProfileView extends ConsumerWidget {
  const _StudentProfileView({required this.email, required this.data});

  final String email;
  final RoleAccountData? data;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    const royalBlue = Color(0xFF0A4DA6);
    final student = data?.student;
    final name = (student?.name.trim().isNotEmpty ?? false)
        ? student!.name.trim()
        : 'Aarav Sharma';
    final initials = name
        .split(RegExp(r'\s+'))
        .take(2)
        .map((p) => p.isEmpty ? '' : p[0].toUpperCase())
        .join();
    final admissionId = student?.id ?? 'Unavailable';
    final studentEmail = student?.email ?? email;
    final status = student?.status ?? 'active';
    final courseNames = data?.courseNames ?? const <String>[];
    final batchNames = data?.batchNames ?? const <String>[];
    final cardBg = isDark ? const Color(0xFF141E2E) : Colors.white;
    final cardBorder = isDark
        ? const Color(0xFF283548)
        : const Color(0xFFE1E9F7);

    Widget sectionHeader(String title, IconData icon) => Row(
      children: [
        Container(
          width: 3.5,
          height: 18,
          decoration: BoxDecoration(
            color: isDark ? skilloraGold : royalBlue,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 8),
        Icon(icon, size: 17, color: isDark ? skilloraGold : royalBlue),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: isDark ? Colors.white : skilloraNavy,
            ),
          ),
        ),
      ],
    );

    Widget infoRow(
      IconData icon,
      String label,
      String value, {
      bool last = false,
    }) => Column(
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 9),
          child: Row(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF1E2D45)
                      : const Color(0xFFEAF1FF),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Icon(
                  icon,
                  size: 16,
                  color: isDark ? skilloraGold : royalBlue,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 4,
                child: Text(
                  label,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 6,
                child: Text(
                  value,
                  textAlign: TextAlign.end,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: isDark ? Colors.white : skilloraNavy,
                  ),
                ),
              ),
            ],
          ),
        ),
        if (!last)
          Divider(
            height: 1,
            color: isDark ? const Color(0xFF283548) : const Color(0xFFEEF2FA),
          ),
      ],
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              width: 3.5,
              height: 20,
              decoration: BoxDecoration(
                color: isDark ? skilloraGold : royalBlue,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              'My Profile',
              key: const ValueKey('student-profile-title'),
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: isDark ? Colors.white : skilloraNavy,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        const _AccountNotice(
          icon: Icons.science_outlined,
          text: 'Demo student record — Aarav Sharma, CBSE Class 12 Science.',
        ),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFF0A2E72), skilloraNavy],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: skilloraGold.withValues(alpha: 0.45),
              width: 1.2,
            ),
            boxShadow: const [
              BoxShadow(
                color: Color(0x1E061B4A),
                blurRadius: 14,
                offset: Offset(0, 6),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white,
                  border: Border.all(color: skilloraGold, width: 2.5),
                ),
                alignment: Alignment.center,
                child: Text(
                  initials,
                  style: const TextStyle(
                    color: skilloraNavy,
                    fontSize: 20,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFDCFCE7),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            status.toUpperCase(),
                            style: const TextStyle(
                              color: Color(0xFF166534),
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Icon(
                          Icons.badge_outlined,
                          size: 13,
                          color: skilloraGold,
                        ),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            admissionId,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: skilloraGold,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        Icon(
                          Icons.mail_outline_rounded,
                          size: 13,
                          color: Colors.white.withValues(alpha: 0.8),
                        ),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            studentEmail,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.85),
                              fontSize: 12,
                            ),
                          ),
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
              child: _ProfileStatTile(
                label: 'Courses',
                value: '${courseNames.length}',
                icon: Icons.menu_book_rounded,
                isDark: isDark,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _ProfileStatTile(
                label: 'Batches',
                value: '${batchNames.length}',
                icon: Icons.groups_rounded,
                isDark: isDark,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _ProfileStatTile(
                label: 'Account',
                value: status,
                icon: Icons.verified_user_rounded,
                isDark: isDark,
                goldAccent: true,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: cardBg,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: cardBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              sectionHeader('Academic Enrollment', Icons.school_rounded),
              const SizedBox(height: 10),
              infoRow(
                Icons.confirmation_number_outlined,
                'Admission number',
                'CBSE-2026-12045',
              ),
              infoRow(
                Icons.event_available_outlined,
                'Admission date',
                '05 Apr 2026',
              ),
              infoRow(Icons.login_outlined, 'Joining date', '06 Apr 2026'),
              infoRow(
                Icons.calendar_month_outlined,
                'Academic year',
                '2026–27',
              ),
              infoRow(Icons.school_outlined, 'Course', 'CBSE Class 12 Science'),
              infoRow(Icons.groups_outlined, 'Batch', 'Science Batch — S12A'),
              infoRow(
                Icons.menu_book_outlined,
                'Subjects',
                'Physics, Chemistry, Mathematics, Biology, English Core',
              ),
              infoRow(
                Icons.people_alt_outlined,
                'Assigned teachers',
                'Dr. Rohan Mehta; Ms. Kavita Rao; Mr. Vikram Singh; Dr. Priya Nair; Ms. Anjali Deshmukh',
                last: true,
              ),
              const SizedBox(height: 12),
              Text(
                'Enrolled Courses',
                style: Theme.of(
                  context,
                ).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 6),
              if (courseNames.isEmpty)
                const Text('Unavailable')
              else
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final c in courseNames)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: isDark
                              ? const Color(0xFF1E2D45)
                              : const Color(0xFFEAF1FF),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          c,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: isDark ? Colors.white : skilloraNavy,
                          ),
                        ),
                      ),
                  ],
                ),
              const SizedBox(height: 12),
              Text(
                'Enrolled Batches',
                style: Theme.of(
                  context,
                ).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 6),
              if (batchNames.isEmpty)
                const Text('Unavailable')
              else
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final b in batchNames)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: isDark
                              ? const Color(0xFF2B2416)
                              : const Color(0xFFFFF6E3),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: isDark
                                ? const Color(0xFF5A451E)
                                : const Color(0xFFF3DEAE),
                          ),
                        ),
                        child: Text(
                          b,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: isDark
                                ? skilloraGold
                                : const Color(0xFF8A5A00),
                          ),
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: cardBg,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: cardBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              sectionHeader(
                'Personal & Contact Details',
                Icons.person_outline_rounded,
              ),
              const SizedBox(height: 6),
              infoRow(
                Icons.phone_outlined,
                'Phone',
                student?.phone ?? 'Unavailable',
              ),
              infoRow(
                Icons.cake_outlined,
                'Date of birth',
                student?.dateOfBirth ?? 'Unavailable',
              ),
              infoRow(
                Icons.family_restroom_outlined,
                'Guardian',
                student?.guardianName ?? 'Unavailable',
              ),
              infoRow(
                Icons.location_on_outlined,
                'Address',
                student?.address ?? 'Unavailable',
                last: true,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                key: const ValueKey('student-profile-edit'),
                onPressed: null,
                icon: const Icon(Icons.lock_outline, size: 17),
                label: const Text('Edit profile'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton.tonalIcon(
                key: const ValueKey('profile-logout-button'),
                onPressed: () => confirmAndSignOut(context, ref),
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFFFEE2E2),
                  foregroundColor: const Color(0xFFB91C1C),
                ),
                icon: const Icon(Icons.logout_rounded, size: 17),
                label: const Text('Log out'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        const _AccountNotice(
          icon: Icons.info_outline,
          text:
              'Guardian and contact phone details are stored locally for your account.',
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}

class _ProfileStatTile extends StatelessWidget {
  const _ProfileStatTile({
    required this.label,
    required this.value,
    required this.icon,
    required this.isDark,
    this.goldAccent = false,
  });

  final String label;
  final String value;
  final IconData icon;
  final bool isDark;
  final bool goldAccent;

  @override
  Widget build(BuildContext context) {
    final bg = isDark
        ? const Color(0xFF141E2E)
        : goldAccent
        ? const Color(0xFFFFF8EA)
        : const Color(0xFFF2F6FF);
    final border = isDark
        ? const Color(0xFF283548)
        : goldAccent
        ? const Color(0xFFF4E2BE)
        : const Color(0xFFDCE7FA);
    final accent = goldAccent
        ? const Color(0xFFB87909)
        : const Color(0xFF0A4DA6);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: isDark ? skilloraGold : accent),
          const SizedBox(height: 6),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: isDark ? Colors.white : skilloraNavy,
            ),
          ),
          Text(
            label,
            style: Theme.of(
              context,
            ).textTheme.bodySmall?.copyWith(fontSize: 11),
          ),
        ],
      ),
    );
  }
}

class _NotificationsWavePainter extends CustomPainter {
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
  bool shouldRepaint(covariant _NotificationsWavePainter oldDelegate) => false;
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
