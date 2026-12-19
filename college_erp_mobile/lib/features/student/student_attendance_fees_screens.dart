import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';

import '../../data/local/models/learning_models.dart';
import '../../shared/ui/page_layout.dart';
import '../../data/local/providers.dart';
import '../../shared/services/local_pdf_service.dart';

class StudentAttendanceMonthSummary {
  const StudentAttendanceMonthSummary({
    required this.markedLectures,
    required this.presentMarks,
    required this.absentMarks,
    required this.presentDays,
    required this.absentDays,
    required this.mixedDays,
  });

  final int markedLectures;
  final int presentMarks;
  final int absentMarks;
  final int presentDays;
  final int absentDays;
  final int mixedDays;

  int? get attendancePercentage => markedLectures == 0
      ? null
      : (presentMarks * 100 / markedLectures).round();
}

StudentAttendanceMonthSummary summarizeStudentAttendanceMonth(
  List<LocalAttendanceRecord> records, {
  required DateTime month,
  String course = '',
  String batch = '',
}) {
  final monthlyRecords = records.where(
    (record) =>
        record.markedAt.year == month.year &&
        record.markedAt.month == month.month &&
        (course.isEmpty || record.courseName == course) &&
        (batch.isEmpty || record.batchName == batch),
  );
  final statusesByDate = <DateTime, Set<String>>{};
  var presentMarks = 0;
  var absentMarks = 0;
  var markedLectures = 0;
  for (final record in monthlyRecords) {
    markedLectures++;
    if (record.status == 'present') {
      presentMarks++;
    } else if (record.status == 'absent') {
      absentMarks++;
    }
    final date = DateUtils.dateOnly(record.markedAt);
    statusesByDate.putIfAbsent(date, () => <String>{}).add(record.status);
  }
  var presentDays = 0;
  var absentDays = 0;
  var mixedDays = 0;
  for (final statuses in statusesByDate.values) {
    if (statuses.contains('present') && statuses.contains('absent')) {
      mixedDays++;
    } else if (statuses.contains('present')) {
      presentDays++;
    } else if (statuses.contains('absent')) {
      absentDays++;
    }
  }
  return StudentAttendanceMonthSummary(
    markedLectures: markedLectures,
    presentMarks: presentMarks,
    absentMarks: absentMarks,
    presentDays: presentDays,
    absentDays: absentDays,
    mixedDays: mixedDays,
  );
}

class StudentAttendanceScreen extends ConsumerStatefulWidget {
  const StudentAttendanceScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  ConsumerState<StudentAttendanceScreen> createState() =>
      _StudentAttendanceScreenState();
}

class _StudentAttendanceScreenState
    extends ConsumerState<StudentAttendanceScreen> {
  DateTime _selectedDate = DateUtils.dateOnly(DateTime.now());
  String _view = 'daily';
  String _course = '';
  String _batch = '';

  DateTime get _month => DateTime(_selectedDate.year, _selectedDate.month);

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(studentAttendanceProvider)
        .when(
          data: (records) => _buildAttendance(context, records),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load local attendance records: $error'),
            ),
          ),
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
        );
  }

  Widget _buildAttendance(
    BuildContext context,
    List<LocalAttendanceRecord> records,
  ) {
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
                'Attendance',
                key: const ValueKey('student-my-attendance-title'),
                style: Theme.of(
                  context,
                ).textTheme.titleLarge?.copyWith(fontSize: 22, height: 1.15),
              ),
              const SizedBox(height: 3),
              Text(
                'Your recorded attendance for enrolled courses and batches.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 12),
              const _AttendanceNotice(),
              const SizedBox(height: 8),
              _buildFilters(context, records),
              const SizedBox(height: 8),
              _buildSummary(context, records),
              const SizedBox(height: 8),
              _buildMonthNavigation(context),
              const SizedBox(height: 4),
              _ChoiceChips(
                selected: _view,
                options: const [
                  ('daily', 'Lecture-wise view'),
                  ('monthly', 'Monthly calendar'),
                ],
                onSelected: (value) => setState(() => _view = value),
              ),
              const SizedBox(height: 6),
              Text(
                'Percentage uses recorded session marks only. Unmarked sessions are excluded and are not counted as absences.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 12),
              if (_view == 'daily')
                _buildDaily(context, records)
              else
                _buildCalendar(context, records),
              const SizedBox(height: 12),
              Text(
                'Attendance is read-only and reflects recorded marks only.',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFilters(
    BuildContext context,
    List<LocalAttendanceRecord> records,
  ) {
    final courses = records.map((record) => record.courseName).toSet().toList()
      ..sort();
    final batches = records.map((record) => record.batchName).toSet().toList()
      ..sort();
    return _Panel(
      title: 'Attendance filters',
      subtitle: 'Filter marked sessions by your enrolled course or batch.',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Course', style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 6),
          _ChoiceChips(
            selected: _course,
            options: [
              ('', 'All courses'),
              ...courses.map((course) => (course, course)),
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
              ...batches.map((batch) => (batch, batch)),
            ],
            onSelected: (value) => setState(() => _batch = value),
          ),
        ],
      ),
    );
  }

  Widget _buildMonthNavigation(BuildContext context) {
    final localizations = MaterialLocalizations.of(context);
    return Row(
      children: [
        IconButton(
          key: const ValueKey('attendance-previous-month'),
          tooltip: 'Previous month',
          onPressed: () => _shiftMonth(-1),
          icon: const Icon(Icons.chevron_left),
        ),
        Expanded(
          child: Text(
            localizations.formatMonthYear(_month),
            key: const ValueKey('attendance-month-label'),
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleMedium,
          ),
        ),
        IconButton(
          key: const ValueKey('attendance-next-month'),
          tooltip: 'Next month',
          onPressed: () => _shiftMonth(1),
          icon: const Icon(Icons.chevron_right),
        ),
      ],
    );
  }

  Widget _buildSummary(
    BuildContext context,
    List<LocalAttendanceRecord> records,
  ) {
    final summary = summarizeStudentAttendanceMonth(
      records,
      month: _month,
      course: _course,
      batch: _batch,
    );
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: [
        _SummaryCard(
          label: 'Monthly attendance',
          value: summary.attendancePercentage == null
              ? '—'
              : '${summary.attendancePercentage}%',
        ),
        _SummaryCard(
          label: 'Marked lectures',
          value: '${summary.markedLectures}',
        ),
        _SummaryCard(label: 'Present days', value: '${summary.presentDays}'),
        _SummaryCard(label: 'Absent days', value: '${summary.absentDays}'),
        if (summary.mixedDays > 0)
          _SummaryCard(
            label: 'Mixed-status days',
            value: '${summary.mixedDays}',
          ),
      ],
    );
  }

  Widget _buildDaily(
    BuildContext context,
    List<LocalAttendanceRecord> records,
  ) {
    final localizations = MaterialLocalizations.of(context);
    final dayRecords = records.where(
      (record) =>
          DateUtils.isSameDay(record.markedAt, _selectedDate) &&
          (_course.isEmpty || record.courseName == _course) &&
          (_batch.isEmpty || record.batchName == _batch),
    );
    return _Panel(
      title: 'Lecture-wise attendance',
      subtitle: 'Select a date to review recorded sessions.',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              IconButton.outlined(
                key: const ValueKey('attendance-previous-day'),
                tooltip: 'Previous day',
                onPressed: () => _shiftDay(-1),
                icon: const Icon(Icons.chevron_left),
              ),
              OutlinedButton.icon(
                key: const ValueKey('attendance-select-date'),
                onPressed: _pickDate,
                icon: const Icon(Icons.calendar_today_outlined, size: 17),
                label: Text(localizations.formatMediumDate(_selectedDate)),
              ),
              IconButton.outlined(
                key: const ValueKey('attendance-next-day'),
                tooltip: 'Next day',
                onPressed: () => _shiftDay(1),
                icon: const Icon(Icons.chevron_right),
              ),
              TextButton(
                onPressed: () => setState(
                  () => _selectedDate = DateUtils.dateOnly(DateTime.now()),
                ),
                child: const Text('Today'),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            localizations.formatFullDate(_selectedDate),
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          if (dayRecords.isEmpty)
            _EmptyState(
              title: 'No recorded attendance',
              message:
                  'No attendance mark is recorded for this date. Unmarked sessions are not treated as absent.',
              icon: Icons.fact_check_outlined,
            )
          else
            ...dayRecords.map(
              (record) => ListTile(
                leading: const Icon(Icons.fact_check_outlined),
                title: Text(record.subject),
                subtitle: Text('${record.courseName} · ${record.batchName}'),
                trailing: Text(
                  record.status == 'present' ? 'Present' : 'Absent',
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildCalendar(
    BuildContext context,
    List<LocalAttendanceRecord> records,
  ) {
    final firstOfMonth = DateTime(_month.year, _month.month);
    final offset = firstOfMonth.weekday - 1;
    final firstCell = firstOfMonth.subtract(Duration(days: offset));
    final daysInMonth = DateTime(_month.year, _month.month + 1, 0).day;
    final calendarCellCount = ((offset + daysInMonth + 6) ~/ 7) * 7;
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return _Panel(
      title: MaterialLocalizations.of(context).formatMonthYear(_month),
      subtitle: 'Select a date to review its recorded lectures.',
      child: Column(
        children: [
          Row(
            children: weekdays
                .map(
                  (day) => Expanded(
                    child: Center(
                      child: Text(
                        day,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 8),
          GridView.builder(
            key: const ValueKey('attendance-month-calendar'),
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: calendarCellCount,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 7,
              crossAxisSpacing: 5,
              mainAxisSpacing: 5,
              childAspectRatio: 1.15,
            ),
            itemBuilder: (context, index) {
              final date = firstCell.add(Duration(days: index));
              final dateRecords = records.where(
                (record) =>
                    DateUtils.isSameDay(record.markedAt, date) &&
                    (_course.isEmpty || record.courseName == _course) &&
                    (_batch.isEmpty || record.batchName == _batch),
              );
              final inMonth = date.month == _month.month;
              final selected = DateUtils.isSameDay(date, _selectedDate);
              final colors = Theme.of(context).colorScheme;
              return Semantics(
                button: inMonth,
                label:
                    '${MaterialLocalizations.of(context).formatFullDate(date)}: ${dateRecords.isEmpty ? 'no recorded attendance' : '${dateRecords.length} recorded marks'}',
                child: InkWell(
                  key: ValueKey(
                    'attendance-day-${date.year}-${date.month}-${date.day}',
                  ),
                  borderRadius: BorderRadius.circular(8),
                  onTap: inMonth
                      ? () => setState(() {
                          _selectedDate = date;
                          _view = 'daily';
                        })
                      : null,
                  child: Container(
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: selected
                          ? colors.primary.withValues(alpha: 0.12)
                          : null,
                      border: Border.all(
                        color: selected
                            ? colors.primary
                            : colors.outlineVariant,
                        width: selected ? 2 : 1,
                      ),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '${date.day}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: inMonth
                            ? colors.onSurface
                            : colors.onSurface.withValues(alpha: 0.3),
                        fontWeight: selected ? FontWeight.w700 : null,
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 12),
          if (!records.any(
            (record) =>
                record.markedAt.year == _month.year &&
                record.markedAt.month == _month.month &&
                (_course.isEmpty || record.courseName == _course) &&
                (_batch.isEmpty || record.batchName == _batch),
          ))
            const _EmptyState(
              title: 'No attendance marks this month',
              message:
                  'The calendar contains no recorded marks. Empty dates do not indicate absence.',
              icon: Icons.event_available_outlined,
            ),
        ],
      ),
    );
  }

  Future<void> _pickDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
    );
    if (date != null && mounted) {
      setState(() => _selectedDate = DateUtils.dateOnly(date));
    }
  }

  void _shiftDay(int direction) {
    setState(() {
      _selectedDate = _selectedDate.add(Duration(days: direction));
    });
  }

  void _shiftMonth(int direction) {
    setState(() {
      _selectedDate = DateTime(_month.year, _month.month + direction, 1);
    });
  }
}

class StudentFeesScreen extends ConsumerWidget {
  const StudentFeesScreen({super.key, required this.onNavigate});

  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ref
        .watch(studentFeesProvider)
        .when(
          data: (fees) => _buildFees(context, fees),
          error: (error, _) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Unable to load local fee records: $error'),
            ),
          ),
          loading: () =>
              const Center(child: CircularProgressIndicator.adaptive()),
        );
  }

  Widget _buildFees(BuildContext context, List<LocalFeeRecord> fees) {
    final total = fees.fold<double>(0, (sum, fee) => sum + fee.amount);
    final paid = fees.fold<double>(0, (sum, fee) => sum + fee.paidAmount);
    final outstanding = total - paid;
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
                'Student  /  Fees & Receipts',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 10),
              Text(
                'Fees & Receipts',
                key: const ValueKey('student-fees-title'),
                style: Theme.of(
                  context,
                ).textTheme.titleLarge?.copyWith(fontSize: 22, height: 1.15),
              ),
              const SizedBox(height: 4),
              Text(
                'View your fee records and confirmed payment receipts.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 12),
              const _FeeNotice(),
              const SizedBox(height: 8),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  _SummaryCard(label: 'Fee records', value: '${fees.length}'),
                  _SummaryCard(
                    label: 'Total fees',
                    value: _formatCurrency(total),
                  ),
                  _SummaryCard(label: 'Paid', value: _formatCurrency(paid)),
                  _SummaryCard(
                    label: 'Outstanding',
                    value: _formatCurrency(outstanding),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              _Panel(
                title: 'Your fee records',
                subtitle: 'Only fees linked to your Student account are shown.',
                child: Column(
                  children: fees.isEmpty
                      ? const [
                          _EmptyState(
                            title: 'No fee records',
                            message:
                                'No fee records are linked to your Student account.',
                            icon: Icons.receipt_long_outlined,
                          ),
                        ]
                      : fees
                            .map(
                              (fee) => Padding(
                                padding: const EdgeInsets.only(bottom: 12),
                                child: _FeeRecordCard(fee: fee),
                              ),
                            )
                            .toList(),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'Local fee entries are not payment-provider confirmations.',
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

class _FeeRecordCard extends StatelessWidget {
  const _FeeRecordCard({required this.fee});

  final LocalFeeRecord fee;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final statusColor = fee.isPaid ? const Color(0xFF16834A) : colors.tertiary;
    final statusBackground = fee.isPaid
        ? const Color(0xFF16834A).withValues(alpha: 0.12)
        : colors.tertiary.withValues(alpha: 0.12);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ONE-TIME FEE',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        fee.description,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      Text(
                        'Recorded ${MaterialLocalizations.of(context).formatMediumDate(fee.createdAt)}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: statusBackground,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    fee.isPaid ? 'Paid' : 'Outstanding',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: statusColor,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              _formatCurrency(fee.amount),
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            _AmountRow(label: 'Paid', amount: fee.paidAmount),
            _AmountRow(label: 'Outstanding', amount: fee.outstanding),
            const SizedBox(height: 8),
            if (fee.paidAt != null)
              OutlinedButton.icon(
                key: ValueKey('view-receipt-${fee.id}'),
                onPressed: () => showModalBottomSheet<void>(
                  context: context,
                  isScrollControlled: true,
                  useSafeArea: true,
                  builder: (context) => _ReceiptSheet(fee: fee),
                ),
                icon: const Icon(Icons.receipt_long_outlined),
                label: const Text('View receipt'),
              )
            else
              Text(
                'A receipt is available after payment is confirmed.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
        ),
      ),
    );
  }
}

class _ReceiptSheet extends StatelessWidget {
  const _ReceiptSheet({required this.fee});

  final LocalFeeRecord fee;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'PAYMENT RECEIPT',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    Text(
                      'Saved local fee record',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ],
                ),
              ),
              IconButton(
                key: const ValueKey('close-demo-receipt'),
                tooltip: 'Close receipt',
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(Icons.close),
              ),
            ],
          ),
          const SizedBox(height: 8),
          _ReceiptRow(label: 'Description', value: fee.description),
          _ReceiptRow(
            label: 'Amount received',
            value: _formatCurrency(fee.paidAmount),
          ),
          _ReceiptRow(
            label: 'Payment confirmed',
            value: MaterialLocalizations.of(
              context,
            ).formatMediumDate(fee.paidAt!),
          ),
          _ReceiptRow(label: 'Receipt reference', value: fee.id),
          const SizedBox(height: 8),
          const _InfoNote(
            'Generated from the saved local fee entry. No bank or payment provider reference is recorded.',
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton.icon(
                key: ValueKey('print-receipt-${fee.id}'),
                onPressed: () => _runReceiptAction(context, print: true),
                icon: const Icon(Icons.print_outlined),
                label: const Text('Print'),
              ),
              FilledButton.icon(
                key: ValueKey('download-receipt-${fee.id}'),
                onPressed: () => _runReceiptAction(context, print: false),
                icon: const Icon(Icons.download_outlined),
                label: const Text('Download PDF'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _runReceiptAction(
    BuildContext context, {
    required bool print,
  }) async {
    try {
      final paidAt = MaterialLocalizations.of(
        context,
      ).formatMediumDate(fee.paidAt!);
      final action = print
          ? LocalPdfService.printReceipt
          : LocalPdfService.saveReceipt;
      await action(
        description: fee.description,
        amount: _formatCurrency(fee.paidAmount),
        paidAt: paidAt,
        reference: fee.id,
      );
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              print
                  ? 'Receipt sent to Android print service.'
                  : 'Receipt PDF saved to Downloads/Skillora.',
            ),
          ),
        );
      }
    } on PlatformException catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(error.message ?? 'Unable to create the receipt PDF.'),
          ),
        );
      }
    } on MissingPluginException {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Receipt PDF actions are available on Android.'),
          ),
        );
      }
    }
  }
}

class _ReceiptRow extends StatelessWidget {
  const _ReceiptRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 9),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: Theme.of(context).textTheme.bodySmall),
          ),
          const SizedBox(width: 12),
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

class _AmountRow extends StatelessWidget {
  const _AmountRow({required this.label, required this.amount});

  final String label;
  final double amount;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: Theme.of(context).textTheme.bodySmall),
          ),
          Text(
            _formatCurrency(amount),
            style: Theme.of(context).textTheme.labelLarge,
          ),
        ],
      ),
    );
  }
}

class _AttendanceNotice extends StatelessWidget {
  const _AttendanceNotice();

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return _Notice(
      icon: Icons.info_outline,
      text: 'Attendance shown here comes from locally recorded marks.',
      color: colors.primary,
    );
  }
}

class _FeeNotice extends StatelessWidget {
  const _FeeNotice();

  @override
  Widget build(BuildContext context) {
    return const _Notice(
      icon: Icons.info_outline,
      text: 'Local fee entries are not confirmed by a payment provider.',
      color: Color(0xFF4F46E5),
    );
  }
}

class _Notice extends StatelessWidget {
  const _Notice({required this.icon, required this.text, required this.color});

  final IconData icon;
  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) {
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
          Icon(icon, size: 18, color: color),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text, style: Theme.of(context).textTheme.bodySmall),
          ),
        ],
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

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({required this.label, required this.value});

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
    final active = selected == option.$1;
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
          Icon(icon, color: colors.primary, size: 26),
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

class _InfoNote extends StatelessWidget {
  const _InfoNote(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(text, style: Theme.of(context).textTheme.bodySmall);
  }
}

String _formatCurrency(double amount) => '₹${amount.toStringAsFixed(2)}';
