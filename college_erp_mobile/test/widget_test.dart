import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

import 'package:college_erp_mobile/core/theme/app_theme.dart';
import 'package:college_erp_mobile/data/local/app_database.dart';
import 'package:college_erp_mobile/data/local/models/learning_models.dart';
import 'package:college_erp_mobile/data/local/models/student_model.dart';
import 'package:college_erp_mobile/data/local/models/teacher_model.dart';
import 'package:college_erp_mobile/data/local/providers.dart';
import 'package:college_erp_mobile/data/local/repositories/learning_repository.dart';
import 'package:college_erp_mobile/main.dart';
import 'package:college_erp_mobile/features/student/student_modules.dart';
import 'package:college_erp_mobile/features/teacher/teacher_modules.dart';
import 'package:college_erp_mobile/shared/ui/skillora_brand.dart';

void main() {
  testWidgets('login screen enforces light mode only', (
    WidgetTester tester,
  ) async {
    await _pumpLoginScreen(tester);

    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.themeMode, ThemeMode.light);
    expect(app.theme?.scaffoldBackgroundColor, AppTheme.lightColors.background);
    expect(
      find.text('Access your Skillora Academic ERP account'),
      findsOneWidget,
    );
    expect(find.byKey(const ValueKey('theme-toggle')), findsNothing);
  });

  testWidgets('Teacher and Student demo roles validate and navigate locally', (
    WidgetTester tester,
  ) async {
    await _pumpLoginScreen(tester);

    await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('teacher-demo')));
    await tester.pump();
    expect(
      tester
          .widget<TextField>(find.byKey(const ValueKey('email-field')))
          .controller
          ?.text,
      'teacher@gmail.com',
    );

    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('dashboard-title')), findsOneWidget);
    expect(find.text('Batches'), findsWidgets);
    expect(find.textContaining('Teacher'), findsWidgets);
    expect(find.text('MAIN MENU'), findsNothing);
    expect(find.text('Menu'), findsNothing);
    expect(teacherModules.length, 12);
    expect(
      teacherModules
          .where((module) => module.showInMenu)
          .map((module) => module.label)
          .toList(),
      [
        'Dashboard',
        'My Timetable',
        'My Batches',
        'My Students',
        'Attendance',
        'My Courses & Materials',
        'Assignments',
        'Live Classes',
        'My Profile',
      ],
    );

    await tester.tap(find.text('More').last);
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const ValueKey('more-sign-out')));
    await tester.tap(find.byKey(const ValueKey('more-sign-out')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('logout-confirm')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('student-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('dashboard-title')), findsOneWidget);
    expect(find.text('Courses'), findsWidgets);
    expect(find.text('Quick Access'), findsOneWidget);
    expect(find.text('Next Class'), findsOneWidget);
    expect(find.text('92%'), findsNothing);
    expect(find.text('—'), findsOneWidget);
    expect(find.text('Assignments'), findsWidgets);
    expect(find.text('Practice set 2'), findsNothing);
    expect(find.text('MAIN MENU'), findsNothing);
    expect(find.text('Menu'), findsNothing);
    expect(studentModules.length, 11);
    expect(
      studentModules
          .where((module) => module.showInMenu)
          .map((module) => module.label)
          .toList(),
      [
        'Dashboard',
        'My Courses',
        'My Batches',
        'Attendance',
        'My Timetable',
        'Assignments',
        'Live Classes',
        'Fees & Receipts',
        'Notes & Downloads',
        'My Profile',
      ],
    );

    Navigator.of(
      tester.element(find.byType(Scaffold).first),
    ).pushNamed('/teacher/dashboard');
    await tester.pumpAndSettle();
    expect(find.text('Access blocked'), findsOneWidget);

    await tester.tap(find.text('Return to login'));
    await tester.pumpAndSettle();
    Navigator.of(
      tester.element(find.byType(Scaffold)),
    ).pushNamed('/student/my-courses');
    await tester.pumpAndSettle();
    expect(
      find.text('Access your Skillora Academic ERP account'),
      findsOneWidget,
    );
  });

  testWidgets('Student dashboard uses recorded attendance and class data', (
    WidgetTester tester,
  ) async {
    await _pumpLoginScreen(tester, withStudentDashboardRecords: true);
    await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('student-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('dashboard-title')), findsOneWidget);
    expect(find.text('2'), findsWidgets);
    expect(find.text('50%'), findsOneWidget);
    expect(find.text('Attendance'), findsWidgets);
    expect(find.textContaining('Algebra'), findsWidgets);
    expect(find.textContaining('Geometry'), findsNothing);
    expect(
      find.byKey(const ValueKey('portal-pull-to-refresh')),
      findsOneWidget,
    );
    await tester.dragFrom(const Offset(180, 300), const Offset(0, 420));
    await tester.pumpAndSettle();
    expect(find.text('50%'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Student academic screens search and navigate timetable dates', (
    WidgetTester tester,
  ) async {
    await _pumpLoginScreen(tester);
    await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('student-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();

    final navigator = tester.state<NavigatorState>(
      find.byType(Navigator).first,
    );
    navigator.pushReplacementNamed('/student/my-courses');
    await tester.pumpAndSettle();
    expect(find.text('Mathematics'), findsWidgets);
    await tester.enterText(
      find.byKey(const ValueKey('student-course-search')),
      'not-found',
    );
    await tester.pumpAndSettle();
    expect(
      find.text(
        'No courses match these filters. Try another search or category.',
      ),
      findsOneWidget,
    );
    await tester.enterText(
      find.byKey(const ValueKey('student-course-search')),
      'MTH-101',
    );
    await tester.pumpAndSettle();
    expect(
      find.text(
        'No courses match these filters. Try another search or category.',
      ),
      findsNothing,
    );

    navigator.pushReplacementNamed('/student/my-batches');
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('student-my-batches-title')),
      findsOneWidget,
    );
    expect(find.text('Foundation Batch'), findsWidgets);
    await tester.enterText(
      find.byKey(const ValueKey('student-batch-search')),
      'not-found',
    );
    await tester.pumpAndSettle();
    expect(
      find.text('No active batches match your current search or filter.'),
      findsOneWidget,
    );

    navigator.pushReplacementNamed('/student/my-timetable');
    await tester.pumpAndSettle();
    expect(find.text('Weekly Schedule'), findsOneWidget);
    await tester.tap(find.text('Day'));
    await tester.pumpAndSettle();
    expect(find.text('Daily Schedule'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('timetable-next')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Algebra'));
    expect(find.text('Algebra'), findsOneWidget);
    await tester.tap(find.text('Algebra'));
    await tester.pumpAndSettle();
    expect(find.text('CLASS DETAILS'), findsOneWidget);
    expect(find.text('Teacher Demo'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('timetable-details-close')));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const ValueKey('student-timetable-search')),
      'not-found',
    );
    await tester.pumpAndSettle();
    expect(find.text('Showing 0 scheduled classes'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'Student assignments and materials stay read-only and filterable',
    (WidgetTester tester) async {
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('student-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      final navigator = tester.state<NavigatorState>(
        find.byType(Navigator).first,
      );
      navigator.pushReplacementNamed('/student/assignments');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('student-assignments-title')),
        findsOneWidget,
      );
      expect(find.text('0 of 0 assignments'), findsOneWidget);
      expect(find.text('No assignment records'), findsOneWidget);

      await tester.enterText(
        find.byKey(const ValueKey('student-assignment-search')),
        'algebra',
      );
      await tester.ensureVisible(find.text('Mathematics').last);
      await tester.tap(find.text('Mathematics').last);
      await tester.ensureVisible(find.text('Foundation Batch').last);
      await tester.tap(find.text('Foundation Batch').last);
      await tester.ensureVisible(
        find.byKey(const ValueKey('assignment-due-date-filter')),
      );
      await tester.tap(
        find.byKey(const ValueKey('assignment-due-date-filter')),
      );
      await tester.pumpAndSettle();
      expect(find.byType(DatePickerDialog), findsOneWidget);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('assignment-clear-filters')));
      await tester.pumpAndSettle();
      expect(
        tester
            .widget<TextField>(
              find.byKey(const ValueKey('student-assignment-search')),
            )
            .controller
            ?.text,
        isEmpty,
      );

      navigator.pushReplacementNamed('/student/study-materials');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('student-study-materials-title')),
        findsOneWidget,
      );
      expect(find.text('0 files'), findsOneWidget);
      expect(
        find.textContaining('No Student-published notes or downloads'),
        findsOneWidget,
      );
      await tester.enterText(
        find.byKey(const ValueKey('student-material-search')),
        'chapter',
      );
      expect(find.text('PDF notes'), findsNothing);
      await tester.ensureVisible(find.text('Mathematics').last);
      await tester.tap(find.text('Mathematics').last);
      await tester.ensureVisible(find.text('Foundation Batch').last);
      await tester.tap(find.text('Foundation Batch').last);
      await tester.ensureVisible(
        find.byKey(const ValueKey('material-clear-filters')),
      );
      await tester.tap(find.byKey(const ValueKey('material-clear-filters')));
      await tester.pumpAndSettle();
      expect(
        tester
            .widget<TextField>(
              find.byKey(const ValueKey('student-material-search')),
            )
            .controller
            ?.text,
        isEmpty,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Student attendance stays mark-backed and fee receipts are read-only demos',
    (WidgetTester tester) async {
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('student-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      final navigator = tester.state<NavigatorState>(
        find.byType(Navigator).first,
      );
      navigator.pushReplacementNamed('/student/my-attendance');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('student-my-attendance-title')),
        findsOneWidget,
      );
      expect(find.text('No recorded attendance'), findsOneWidget);
      expect(
        find.textContaining('Unmarked sessions are not treated as absent'),
        findsWidgets,
      );
      expect(find.text('0'), findsNWidgets(3));

      await tester.ensureVisible(
        find.byKey(const ValueKey('attendance-month-calendar')),
      );
      expect(
        find.byKey(const ValueKey('attendance-month-calendar')),
        findsOneWidget,
      );
      expect(find.text('No attendance marks this month'), findsOneWidget);
      final today = DateTime.now();
      await tester.tap(
        find.byKey(ValueKey('attendance-day-${today.year}-${today.month}-15')),
      );
      await tester.pumpAndSettle();
      expect(find.text('Session Details'), findsOneWidget);
      expect(tester.takeException(), isNull);

      navigator.pushReplacementNamed('/student/fees');
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('student-fees-title')), findsOneWidget);
      expect(find.textContaining('Local fee entries'), findsWidgets);
      expect(find.text('₹1500.00'), findsOneWidget);
      expect(find.text('Sample fee record — unpaid'), findsOneWidget);
      await tester.ensureVisible(find.text('View receipt'));
      await tester.tap(find.text('View receipt'));
      await tester.pumpAndSettle();
      expect(find.text('PAYMENT RECEIPT'), findsOneWidget);
      expect(find.text('1a53b1f8-a31b-4e56-80dc-bd59ed01a6e2'), findsOneWidget);
      expect(
        find.textContaining('No bank or payment provider reference'),
        findsOneWidget,
      );
      await tester.tap(find.byKey(const ValueKey('close-demo-receipt')));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Teacher dashboard is assignment-scoped and My Students stays private',
    (WidgetTester tester) async {
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('teacher-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      expect(find.text('Batches'), findsWidgets);
      expect(find.text('Students'), findsWidgets);
      expect(find.text('Subjects'), findsOneWidget);
      expect(find.text('Today'), findsWidgets);
      expect(
        find.byKey(const ValueKey('portal-pull-to-refresh')),
        findsOneWidget,
      );
      await tester.dragFrom(const Offset(180, 300), const Offset(0, 420));
      await tester.pumpAndSettle();
      expect(find.text('My Students'), findsWidgets);

      await tester.ensureVisible(find.text('My Students').last);
      await tester.tap(find.text('My Students').last);
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-my-students-title')),
        findsOneWidget,
      );
      expect(find.text('Students (5)'), findsOneWidget);
      expect(find.text('Math Demo Learner 01'), findsOneWidget);
      expect(find.text('Math Demo Learner 05'), findsOneWidget);
      expect(find.text('studentId'), findsNothing);
      expect(find.text('Fees'), findsNothing);

      await tester.enterText(
        find.byKey(const ValueKey('teacher-student-search')),
        'learner 03',
      );
      await tester.pumpAndSettle();
      expect(find.text('Students (1)'), findsOneWidget);
      expect(find.text('Math Demo Learner 03'), findsOneWidget);
      expect(find.text('Math Demo Learner 02'), findsNothing);

      await tester.ensureVisible(find.text('Math Demo Learner 03'));
      await tester.tap(find.text('Math Demo Learner 03'));
      await tester.pumpAndSettle();
      expect(find.text('View Attendance'), findsOneWidget);
      await tester.tap(find.byIcon(Icons.close_rounded).last);
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Teacher attendance and Live Classes stay within assigned-batch rules',
    (WidgetTester tester) async {
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('teacher-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      final navigator = tester.state<NavigatorState>(
        find.byType(Navigator).first,
      );
      navigator.pushReplacementNamed('/teacher/attendance');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-attendance-title')),
        findsOneWidget,
      );
      expect(find.text('Attendance marking'), findsOneWidget);
      expect(find.text('Learner attendance overview'), findsOneWidget);
      expect(find.text('Present'), findsWidgets);
      expect(find.text('Absent'), findsWidgets);
      expect(find.text('5'), findsWidgets);
      expect(find.text('1'), findsWidgets);
      await tester.enterText(
        find.byKey(const ValueKey('teacher-attendance-search')),
        'no-session',
      );
      await tester.pumpAndSettle();
      expect(find.text('0 matching sessions'), findsOneWidget);
      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-attendance-clear-filters')),
      );
      await tester.tap(
        find.byKey(const ValueKey('teacher-attendance-clear-filters')),
      );
      await tester.pumpAndSettle();
      expect(find.text('3 matching sessions'), findsOneWidget);
      await tester.ensureVisible(
        find.byKey(const ValueKey('attendance-session-attendance-today')),
      );
      await tester.tap(
        find.byKey(const ValueKey('attendance-session-attendance-today')),
      );
      await tester.pumpAndSettle();
      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-attendance-save')),
      );
      await tester.tap(find.byKey(const ValueKey('teacher-attendance-save')));
      await tester.pumpAndSettle();
      expect(
        find.text('Choose Present or Absent for every learner before saving.'),
        findsOneWidget,
      );

      for (var index = 1; index <= 6; index++) {
        final markKey = ValueKey(
          'attendance-mark-Math-Demo-Learner-${index.toString().padLeft(2, '0')}-present',
        );
        await tester.ensureVisible(find.byKey(markKey));
        await tester.tap(find.byKey(markKey));
      }

      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-attendance-save')),
      );
      await tester.tap(find.byKey(const ValueKey('teacher-attendance-save')));
      await tester.pumpAndSettle();
      expect(find.text('Attendance saved on this device.'), findsOneWidget);

      navigator.pushReplacementNamed('/teacher/live-classes');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-live-classes-title')),
        findsOneWidget,
      );
      expect(find.text('Algebra practice session'), findsWidgets);
      expect(find.text('Not added'), findsOneWidget);
      await tester.enterText(
        find.byKey(const ValueKey('teacher-live-class-search')),
        'not-found',
      );
      await tester.pumpAndSettle();
      expect(find.text('No Live Classes match these filters'), findsOneWidget);
      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-live-class-clear-filters')),
      );
      await tester.tap(
        find.byKey(const ValueKey('teacher-live-class-clear-filters')),
      );
      await tester.pumpAndSettle();
      expect(find.text('1 matching session'), findsOneWidget);
      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-live-class-edit')),
      );
      await tester.tap(find.byKey(const ValueKey('teacher-live-class-edit')));
      await tester.pumpAndSettle();
      await tester.enterText(
        find.byKey(const ValueKey('live-class-title-field')),
        'Updated algebra session',
      );
      await tester.enterText(
        find.byKey(const ValueKey('live-class-link-field')),
        'http://example.test/meeting',
      );
      await tester.tap(find.byKey(const ValueKey('live-class-save')));
      await tester.pumpAndSettle();
      expect(
        find.textContaining('Joining links must use HTTPS'),
        findsOneWidget,
      );
      await tester.enterText(
        find.byKey(const ValueKey('live-class-link-field')),
        'https://meet.example.test/session/demo',
      );
      await tester.tap(find.byKey(const ValueKey('live-class-save')));
      await tester.pumpAndSettle();
      expect(find.text('Updated algebra session'), findsWidgets);
      expect(
        find.text('https://meet.example.test/session/demo'),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Teacher assignments expose assigned metadata but no submission details',
    (WidgetTester tester) async {
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('teacher-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      final navigator = tester.state<NavigatorState>(
        find.byType(Navigator).first,
      );
      navigator.pushReplacementNamed('/teacher/assignments');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-assignments-title')),
        findsOneWidget,
      );
      expect(find.text('2 of 2 assigned-batch assignments'), findsOneWidget);
      expect(find.text('Learning experience map'), findsWidgets);
      expect(find.text('Interface critique'), findsWidgets);
      expect(find.textContaining('Mathematics · Morning batch'), findsWidgets);

      await tester.enterText(
        find.byKey(const ValueKey('teacher-assignment-search')),
        'Interface',
      );
      await tester.pumpAndSettle();
      expect(find.text('1 of 2 assigned-batch assignments'), findsOneWidget);
      expect(find.text('Learning experience map'), findsNothing);
      expect(find.text('Interface critique'), findsWidgets);
      final reviewButton = tester.widget<OutlinedButton>(
        find.byKey(const ValueKey('teacher-assignment-review')),
      );
      expect(reviewButton.onPressed, isNotNull);
      expect(
        find.text(
          'Submissions are linked to enrolled students and remain available on this device. Grading is not provided.',
        ),
        findsOneWidget,
      );

      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-assignment-clear-filters')),
      );
      await tester.tap(
        find.byKey(const ValueKey('teacher-assignment-clear-filters')),
      );
      await tester.pumpAndSettle();
      expect(find.text('2 of 2 assigned-batch assignments'), findsOneWidget);
      await tester.ensureVisible(
        find.byKey(
          const ValueKey('teacher-choice-filter-by-due-month-2026-12'),
        ),
      );
      await tester.tap(
        find.byKey(
          const ValueKey('teacher-choice-filter-by-due-month-2026-12'),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('2 of 2 assigned-batch assignments'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Teacher Course Content filters published metadata and withholds files',
    (WidgetTester tester) async {
      await tester.binding.setSurfaceSize(const Size(360, 640));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('teacher-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      final navigator = tester.state<NavigatorState>(
        find.byType(Navigator).first,
      );
      navigator.pushReplacementNamed('/teacher/course-content');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-course-content-title')),
        findsOneWidget,
      );
      expect(find.text('Demo Module 1'), findsWidgets);
      expect(find.text('Demo Lesson 1'), findsWidgets);
      expect(find.textContaining('35 min'), findsWidgets);
      expect(find.text('Published'), findsWidgets);
      expect(tester.takeException(), isNull);

      await tester.enterText(
        find.byKey(const ValueKey('teacher-academic-content-search')),
        'Demo Module 2',
      );
      await tester.pumpAndSettle();
      expect(find.text('Demo Module 1'), findsNothing);
      expect(find.text('Demo Module 2'), findsWidgets);
      await tester.enterText(
        find.byKey(const ValueKey('teacher-academic-content-search')),
        '',
      );
      await tester.pumpAndSettle();
      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-academic-tab-materials')),
      );
      await tester.tap(
        find.byKey(const ValueKey('teacher-academic-tab-materials')),
      );
      await tester.pumpAndSettle();
      expect(find.text('Demo Module 1 Reference Guide'), findsOneWidget);
      expect(find.byIcon(Icons.lock_outline), findsWidgets);
      expect(find.textContaining('Download'), findsNothing);
      await tester.ensureVisible(
        find.byKey(const ValueKey('teacher-academic-material-search')),
      );
      await tester.enterText(
        find.byKey(const ValueKey('teacher-academic-material-search')),
        'Practice Sheet',
      );
      await tester.pumpAndSettle();
      expect(find.text('Demo Module 1 Reference Guide'), findsNothing);
      expect(find.text('Demo Module 1 Practice Sheet'), findsOneWidget);
      await tester.enterText(
        find.byKey(const ValueKey('teacher-academic-material-search')),
        '',
      );
      await tester.tap(
        find.byKey(const ValueKey('teacher-academic-material-type-PDF')),
      );
      await tester.pumpAndSettle();
      expect(find.text('2 of 4 assigned resources'), findsOneWidget);
      expect(find.text('Demo Module 1 Practice Sheet'), findsNothing);
      expect(find.text('Add material'), findsNothing);
      expect(find.text('Publish'), findsNothing);
      expect(
        find.byKey(const ValueKey('teacher-study-materials-title')),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Student and Teacher profile and notification routes stay read-only',
    (WidgetTester tester) async {
      await tester.binding.setSurfaceSize(const Size(360, 640));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('student-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      unawaited(
        tester
            .state<NavigatorState>(find.byType(Navigator).first)
            .pushReplacementNamed('/student/notifications'),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('student-notifications-title')),
        findsOneWidget,
      );
      expect(find.text('No notifications are available.'), findsOneWidget);

      unawaited(
        tester
            .state<NavigatorState>(find.byType(Navigator).first)
            .pushReplacementNamed('/student/my-profile'),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('student-profile-title')),
        findsOneWidget,
      );
      expect(find.text('STU-DEMO-001'), findsOneWidget);
      expect(find.text('student@gmail.com'), findsOneWidget);
      expect(find.text('Foundation Batch'), findsOneWidget);
      expect(find.text('Demo Guardian'), findsNothing);
      expect(tester.takeException(), isNull);

      await tester.tap(find.text('Profile').last);
      await tester.pumpAndSettle();
      await tester.ensureVisible(
        find.byKey(const ValueKey('profile-logout-button')),
      );
      await tester.tap(find.byKey(const ValueKey('profile-logout-button')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('logout-confirm')));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('teacher-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      unawaited(
        tester
            .state<NavigatorState>(find.byType(Navigator).first)
            .pushReplacementNamed('/teacher/notifications'),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-notifications-title')),
        findsOneWidget,
      );
      expect(
        find.text('No authorized notification envelope available'),
        findsOneWidget,
      );
      unawaited(
        tester
            .state<NavigatorState>(find.byType(Navigator).first)
            .pushReplacementNamed('/teacher/my-profile'),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-profile-title')),
        findsOneWidget,
      );
      expect(find.text('Teacher Demo'), findsOneWidget);
      expect(find.text('teacher@gmail.com'), findsOneWidget);
      expect(find.textContaining('employee ID'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Student Live Classes reads local data and date/time filters safely',
    (WidgetTester tester) async {
      await tester.binding.setSurfaceSize(const Size(360, 640));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('student-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      final navigator = tester.state<NavigatorState>(
        find.byType(Navigator).first,
      );
      navigator.pushReplacementNamed('/student/live-classes');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('student-live-classes-title')),
        findsOneWidget,
      );
      expect(find.textContaining('matching classes'), findsOneWidget);
      expect(find.textContaining('Open recorded external link'), findsNothing);

      await tester.enterText(
        find.byKey(const ValueKey('student-live-class-search')),
        'algebra',
      );
      await tester.pumpAndSettle();
      expect(find.textContaining('matching classes'), findsOneWidget);
      await tester.ensureVisible(
        find.byKey(const ValueKey('student-live-class-date-filter')),
      );
      await tester.tap(
        find.byKey(const ValueKey('student-live-class-date-filter')),
      );
      await tester.pumpAndSettle();
      expect(find.byType(DatePickerDialog), findsOneWidget);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      await tester.ensureVisible(
        find.byKey(const ValueKey('student-live-class-time-filter')),
      );
      await tester.tap(
        find.byKey(const ValueKey('student-live-class-time-filter')),
      );
      await tester.pumpAndSettle();
      expect(find.byType(TimePickerDialog), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.byType(TimePickerDialog), findsNothing);
      await tester.tap(
        find.byKey(const ValueKey('student-live-class-clear-filters')),
      );
      await tester.pumpAndSettle();
      expect(
        tester
            .widget<TextField>(
              find.byKey(const ValueKey('student-live-class-search')),
            )
            .controller
            ?.text,
        isEmpty,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Teacher batch, timetable, course and material screens filter safely',
    (WidgetTester tester) async {
      await tester.binding.setSurfaceSize(const Size(360, 640));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await _pumpLoginScreen(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('teacher-demo')));
      await tester.pump();
      await tester.enterText(
        find.byKey(const ValueKey('password-field')),
        '12345678',
      );
      await tester.tap(find.byKey(const ValueKey('sign-in-button')));
      await tester.pumpAndSettle();

      final navigator = tester.state<NavigatorState>(
        find.byType(Navigator).first,
      );
      navigator.pushReplacementNamed('/teacher/my-batches');
      await tester.pumpAndSettle();
      expect(find.text('1 of 1 assigned batches'), findsOneWidget);
      await tester.enterText(
        find.byKey(const ValueKey('teacher-batch-search')),
        'not-found',
      );
      await tester.pumpAndSettle();
      expect(find.text('0 of 1 assigned batches'), findsOneWidget);

      navigator.pushReplacementNamed('/teacher/my-timetable');
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('teacher-my-timetable-title')),
        findsOneWidget,
      );
      expect(find.textContaining('Classes'), findsWidgets);

      navigator.pushReplacementNamed('/teacher/my-courses');
      await tester.pumpAndSettle();
      expect(find.text('Mathematics'), findsWidgets);
      await tester.enterText(
        find.byKey(const ValueKey('teacher-academic-course-search')),
        'not-found',
      );
      await tester.pumpAndSettle();
      expect(find.text('No courses match this search'), findsOneWidget);

      navigator.pushReplacementNamed('/teacher/study-materials');
      await tester.pumpAndSettle();
      expect(find.text('4 of 4 assigned resources'), findsOneWidget);
      await tester.enterText(
        find.byKey(const ValueKey('teacher-academic-material-search')),
        'Reference Guide',
      );
      await tester.pumpAndSettle();
      expect(find.text('2 of 4 assigned resources'), findsOneWidget);
      expect(find.byIcon(Icons.lock_outline), findsWidgets);
      expect(find.textContaining('Download'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('all Teacher modules open through authorized local routes', (
    WidgetTester tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(360, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await _pumpLoginScreen(tester);
    await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('teacher-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    final navigator = tester.state<NavigatorState>(
      find.byType(Navigator).first,
    );
    const teacherTitleKeys = {
      'dashboard': 'dashboard-title',
      'my-batches': 'teacher-my-batches-title',
      'my-students': 'teacher-my-students-title',
      'my-timetable': 'teacher-my-timetable-title',
      'my-courses': 'teacher-my-courses-title',
      'course-content': 'teacher-course-content-title',
      'attendance': 'teacher-attendance-title',
      'study-materials': 'teacher-study-materials-title',
      'live-classes': 'teacher-live-classes-title',
      'assignments': 'teacher-assignments-title',
      'notifications': 'teacher-notifications-title',
      'my-profile': 'teacher-profile-title',
    };
    for (final module in teacherModules) {
      navigator.pushReplacementNamed('/teacher/${module.id}');
      await tester.pumpAndSettle();
      expect(
        find.byKey(ValueKey(teacherTitleKeys[module.id]!)),
        findsOneWidget,
      );
      final moduleTheme = Theme.of(
        tester.element(find.byKey(ValueKey(teacherTitleKeys[module.id]!))),
      );
      expect(moduleTheme.brightness, Brightness.light);
      expect(
        moduleTheme.cardTheme.color,
        isNot(moduleTheme.scaffoldBackgroundColor),
      );
      expect(
        _contrastRatio(
          moduleTheme.colorScheme.onSurface,
          moduleTheme.colorScheme.surface,
        ),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        find.text('This module is not available in this mobile portal.'),
        findsNothing,
      );
      expect(find.byType(Drawer), findsNothing);
      expect(find.byIcon(Icons.menu), findsNothing);
    }

    navigator.pushNamed('/student/dashboard');
    await tester.pumpAndSettle();
    expect(find.text('Access blocked'), findsOneWidget);
    await tester.tap(find.text('Return to login'));
    await tester.pumpAndSettle();
    expect(
      find.text('Access your Skillora Academic ERP account'),
      findsOneWidget,
    );
  });

  testWidgets('all Student modules open and invalid routes are blocked', (
    WidgetTester tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(360, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await _pumpLoginScreen(tester);
    await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('student-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();

    final navigator = tester.state<NavigatorState>(
      find.byType(Navigator).first,
    );
    const studentTitleKeys = {
      'dashboard': 'dashboard-title',
      'my-courses': 'student-my-courses-title',
      'my-batches': 'student-my-batches-title',
      'my-timetable': 'student-my-timetable-title',
      'my-attendance': 'student-my-attendance-title',
      'assignments': 'student-assignments-title',
      'study-materials': 'student-study-materials-title',
      'live-classes': 'student-live-classes-title',
      'fees': 'student-fees-title',
      'notifications': 'student-notifications-title',
      'my-profile': 'student-profile-title',
    };
    for (final module in studentModules) {
      navigator.pushReplacementNamed('/student/${module.id}');
      await tester.pumpAndSettle();
      expect(
        find.byKey(ValueKey(studentTitleKeys[module.id]!)),
        findsOneWidget,
      );
      final moduleTheme = Theme.of(
        tester.element(find.byKey(ValueKey(studentTitleKeys[module.id]!))),
      );
      expect(moduleTheme.brightness, Brightness.light);
      expect(
        moduleTheme.cardTheme.color,
        isNot(moduleTheme.scaffoldBackgroundColor),
      );
      expect(
        _contrastRatio(
          moduleTheme.colorScheme.onSurface,
          moduleTheme.colorScheme.surface,
        ),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        find.text('This module is not available in this mobile portal.'),
        findsNothing,
      );
      expect(find.byType(Drawer), findsNothing);
      expect(find.byIcon(Icons.menu), findsNothing);
    }

    navigator.pushNamed('/unknown/module');
    await tester.pumpAndSettle();
    expect(find.text('Access blocked'), findsOneWidget);
    await tester.tap(find.text('Return to login'));
    await tester.pumpAndSettle();
    expect(
      find.text('Access your Skillora Academic ERP account'),
      findsOneWidget,
    );
  });

  testWidgets('invalid credentials and direct navigation are protected', (
    WidgetTester tester,
  ) async {
    await _pumpLoginScreen(tester);

    await tester.enterText(
      find.byKey(const ValueKey('email-field')),
      'student@gmail.com',
    );
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      'wrong-password',
    );
    await tester.ensureVisible(find.byKey(const ValueKey('sign-in-button')));
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pump();
    expect(find.byKey(const ValueKey('login-error')), findsOneWidget);

    final navigator = tester.state<NavigatorState>(
      find.byType(Navigator).first,
    );
    navigator.pushNamed('/student/dashboard');
    await tester.pumpAndSettle();
    expect(
      find.text('Access your Skillora Academic ERP account'),
      findsOneWidget,
    );
  });

  testWidgets('login and portal remain usable at narrow mobile widths', (
    WidgetTester tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(360, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await _pumpLoginScreen(tester);
    expect(tester.takeException(), isNull);
    expect(
      find.text('Access your Skillora Academic ERP account'),
      findsOneWidget,
    );

    await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('student-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(find.byKey(const ValueKey('dashboard-title')), findsOneWidget);

    final navigator = tester.state<NavigatorState>(
      find.byType(Navigator).first,
    );
    for (final moduleId in [
      'my-courses',
      'my-batches',
      'my-timetable',
      'my-attendance',
      'assignments',
      'study-materials',
      'fees',
    ]) {
      navigator.pushReplacementNamed('/student/$moduleId');
      await tester.pumpAndSettle();
      expect(
        tester.takeException(),
        isNull,
        reason: 'Unexpected exception on /student/$moduleId',
      );
      expect(find.byKey(ValueKey('student-$moduleId-title')), findsOneWidget);
    }

    navigator.pushReplacementNamed('/student/dashboard');
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(find.byKey(const ValueKey('dashboard-title')), findsOneWidget);

    await tester.tap(find.text('Profile').last);
    await tester.pumpAndSettle();
    await tester.ensureVisible(
      find.byKey(const ValueKey('profile-logout-button')),
    );
    await tester.tap(find.byKey(const ValueKey('profile-logout-button')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('logout-confirm')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('teacher-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(find.byKey(const ValueKey('dashboard-title')), findsOneWidget);
    navigator.pushReplacementNamed('/teacher/my-students');
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(
      find.byKey(const ValueKey('teacher-my-students-title')),
      findsOneWidget,
    );
    navigator.pushReplacementNamed('/teacher/attendance');
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(
      find.byKey(const ValueKey('teacher-attendance-title')),
      findsOneWidget,
    );
    navigator.pushReplacementNamed('/teacher/live-classes');
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(
      find.byKey(const ValueKey('teacher-live-classes-title')),
      findsOneWidget,
    );
  });

  testWidgets('Stage 1 Teacher dashboard screenshot', (
    WidgetTester tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await _pumpLoginScreen(tester);
    await tester.ensureVisible(find.byKey(const ValueKey('teacher-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('teacher-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/stage1_teacher_dashboard.png'),
    );
  });

  testWidgets('Stage 1 Student dashboard screenshot', (
    WidgetTester tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await _pumpLoginScreen(tester);
    await tester.ensureVisible(find.byKey(const ValueKey('student-demo')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('student-demo')));
    await tester.pump();
    await tester.enterText(
      find.byKey(const ValueKey('password-field')),
      '12345678',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/stage1_student_dashboard.png'),
    );
  });
}

Future<void> _pumpLoginScreen(
  WidgetTester tester, {
  bool withStudentDashboardRecords = false,
}) async {
  await tester.pumpWidget(
    _testApp(withStudentDashboardRecords: withStudentDashboardRecords),
  );
  await tester.runAsync(
    () => precacheImage(
      const AssetImage(skilloraLogoAsset),
      tester.element(find.byType(MaterialApp)),
    ),
  );
  await tester.pump();
  await tester.ensureVisible(find.byKey(const ValueKey('welcome-continue')));
  await tester.tap(find.byKey(const ValueKey('welcome-continue')));
  await tester.pumpAndSettle();
}

Widget _testApp({bool withStudentDashboardRecords = false}) => ProviderScope(
  overrides: [
    roleAccountProvider.overrideWith(
      (ref, role) async => role == 'student'
          ? RoleAccountData(
              student: const StudentModel(
                id: 'STU-DEMO-001',
                name: 'Student Demo',
                email: 'student@gmail.com',
                courseId: 'MTH-101',
                batchId: 'STU-DEMO-BATCH',
              ),
              courseNames: const ['Mathematics'],
              batchNames: const ['Foundation Batch'],
            )
          : RoleAccountData(
              teacher: const TeacherModel(
                id: 'TCH-DEMO-001',
                name: 'Teacher Demo',
                email: 'teacher@gmail.com',
                assignedBatchIds: ['math-morning'],
              ),
            ),
    ),
    appDatabaseProvider.overrideWith((ref) {
      sqfliteFfiInit();
      final database = AppDatabase(factory: databaseFactoryFfi);
      ref.onDispose(database.close);
      return database;
    }),
    learningRepositoryProvider.overrideWithValue(
      _TestLearningRepository(
        withStudentDashboardRecords: withStudentDashboardRecords,
      ),
    ),
  ],
  child: const MyApp(),
);

double _contrastRatio(Color foreground, Color background) {
  final luminances = [
    foreground.computeLuminance(),
    background.computeLuminance(),
  ]..sort((a, b) => b.compareTo(a));
  return (luminances.first + 0.05) / (luminances.last + 0.05);
}

class _TestLearningRepository extends LearningRepository {
  _TestLearningRepository({this.withStudentDashboardRecords = false})
    : super(AppDatabase(factory: databaseFactoryFfi));

  final bool withStudentDashboardRecords;

  static const _teacherLearners = [
    'Math Demo Learner 01',
    'Math Demo Learner 02',
    'Math Demo Learner 03',
    'Math Demo Learner 04',
    'Math Demo Learner 05',
    'Math Demo Learner 06',
  ];

  final Map<String, Map<String, String>> _marks = {
    'attendance-yesterday': {
      for (final learner in _teacherLearners)
        learner: learner.endsWith('06') ? 'absent' : 'present',
    },
  };
  final List<LocalTeacherLiveClass> _liveClasses = [
    LocalTeacherLiveClass(
      id: 'live-demo-class',
      batchId: 'math-morning',
      courseId: 'MTH-101',
      courseName: 'Mathematics',
      batchName: 'Morning batch',
      title: 'Algebra practice session',
      date: DateUtils.dateOnly(DateTime.now()).add(const Duration(days: 3)),
      startTime: '17:00',
      endTime: '18:00',
      joinUrl: '',
    ),
  ];

  @override
  Future<List<LocalCourse>> getStudentCourses(String studentId) async => [
    const LocalCourse(
      id: 'MTH-101',
      name: 'Mathematics',
      code: 'MTH-101',
      category: 'Mathematics',
    ),
  ];

  @override
  Future<List<LocalBatch>> getStudentBatches(String studentId) async => [
    const LocalBatch(
      id: 'STU-DEMO-BATCH',
      courseId: 'MTH-101',
      name: 'Foundation Batch',
      code: 'FND-DEMO-001',
    ),
  ];

  @override
  Future<List<LocalStudentLiveClass>> getStudentLiveClasses(
    String studentId,
  ) async => [
    LocalStudentLiveClass(
      id: 'student-live-algebra',
      courseId: 'MTH-101',
      courseName: 'Mathematics',
      batchId: 'STU-DEMO-BATCH',
      batchName: 'Foundation Batch',
      title: 'Algebra doubt-clearing session',
      date: DateUtils.dateOnly(DateTime.now()).add(const Duration(days: 3)),
      startTime: '17:00',
      endTime: '18:00',
    ),
  ];

  @override
  Future<List<LocalClassSession>> getStudentSessions(String studentId) async {
    final today = DateTime.now();
    return [
      LocalClassSession(
        id: 'student-demo-session-1',
        batchId: 'STU-DEMO-BATCH',
        subject: 'Algebra',
        teacher: 'Teacher Demo',
        courseName: 'Mathematics',
        batchName: 'Foundation Batch',
        startsAt: DateTime(today.year, today.month, today.day + 1, 10),
        endsAt: DateTime(today.year, today.month, today.day + 1, 11),
      ),
      LocalClassSession(
        id: 'student-demo-session-2',
        batchId: 'STU-DEMO-BATCH',
        subject: 'Geometry',
        teacher: 'Teacher Demo',
        courseName: 'Mathematics',
        batchName: 'Foundation Batch',
        startsAt: DateTime(today.year, today.month, today.day + 2, 11, 30),
        endsAt: DateTime(today.year, today.month, today.day + 2, 12, 30),
      ),
    ];
  }

  @override
  Future<List<LocalAttendanceRecord>> getStudentAttendance(
    String studentId,
  ) async {
    if (!withStudentDashboardRecords) return [];
    final today = DateUtils.dateOnly(DateTime.now());
    return [
      LocalAttendanceRecord(
        id: 'dashboard-attendance-present',
        sessionId: 'dashboard-session-present',
        status: 'present',
        subject: 'Algebra',
        courseName: 'Mathematics',
        batchName: 'Foundation Batch',
        markedAt: today.subtract(const Duration(days: 1)),
      ),
      LocalAttendanceRecord(
        id: 'dashboard-attendance-absent',
        sessionId: 'dashboard-session-absent',
        status: 'absent',
        subject: 'Geometry',
        courseName: 'Mathematics',
        batchName: 'Foundation Batch',
        markedAt: today.subtract(const Duration(days: 2)),
      ),
    ];
  }

  @override
  Future<List<LocalStudentAssignment>> getStudentAssignments(
    String studentId,
  ) async => [];

  @override
  Future<List<LocalStudentMaterial>> getStudentMaterials(
    String studentId,
  ) async => [];

  @override
  Future<List<LocalFeeRecord>> getStudentFees(String studentId) async => [
    LocalFeeRecord(
      id: '1a53b1f8-a31b-4e56-80dc-bd59ed01a6e2',
      description: 'Sample fee record — paid',
      amount: 1000,
      paidAmount: 1000,
      createdAt: DateTime(2026, 12, 9),
      paidAt: DateTime(2026, 12, 10),
    ),
    LocalFeeRecord(
      id: '7c91d4a0-6568-47d7-bb7f-dfdc37768e82',
      description: 'Sample fee record — unpaid',
      amount: 500,
      paidAmount: 0,
      createdAt: DateTime(2026, 12, 11),
    ),
  ];

  @override
  Future<Map<String, Map<String, String>>> getTeacherAttendance(
    String teacherId,
  ) async => _marks;

  @override
  Future<List<LocalTeacherSelfAttendance>> getTeacherSelfAttendance(
    String teacherId,
  ) async => const [];

  @override
  Future<List<LocalTeacherAssignment>> getTeacherAssignments(
    String teacherId,
  ) async => [
    LocalTeacherAssignment(
      id: 'demo-assignment-learning-map',
      title: 'Learning experience map',
      courseId: 'MTH-101',
      courseName: 'Mathematics',
      batchId: 'math-morning',
      batchName: 'Morning batch',
      dueAt: DateTime(2026, 12, 10),
    ),
    LocalTeacherAssignment(
      id: 'demo-assignment-interface-critique',
      title: 'Interface critique',
      courseId: 'MTH-101',
      courseName: 'Mathematics',
      batchId: 'math-morning',
      batchName: 'Morning batch',
      dueAt: DateTime(2026, 12, 15),
    ),
  ];

  @override
  Future<LocalTeacherOperationsData> getTeacherOperationsData(
    String teacherId,
  ) async {
    final today = DateUtils.dateOnly(DateTime.now());
    return LocalTeacherOperationsData(
      batches: const [
        LocalTeacherAssignedBatch(
          id: 'math-morning',
          courseId: 'MTH-101',
          courseName: 'Mathematics',
          name: 'Morning batch',
          code: 'math-morning',
        ),
      ],
      sessions: [
        for (final (id, topic, day) in [
          ('attendance-yesterday', 'Algebra practice', -1),
          ('attendance-today', 'Functions and graphs', 0),
          ('attendance-upcoming', 'Weekly problem-solving', 2),
        ])
          LocalTeacherSession(
            id: id,
            batchId: 'math-morning',
            courseId: 'MTH-101',
            courseName: 'Mathematics',
            batchName: 'Morning batch',
            topic: topic,
            date: today.add(Duration(days: day)),
            startTime: '16:00',
            endTime: '17:30',
          ),
      ],
      learners: [
        for (final learner in _teacherLearners)
          LocalTeacherLearner(
            id: learner,
            displayName: learner,
            batchId: 'math-morning',
            courseName: 'Mathematics',
            batchName: 'Morning batch',
          ),
      ],
      attendance: {
        for (final entry in _marks.entries) entry.key: Map.of(entry.value),
      },
      liveClasses: List.unmodifiable(_liveClasses),
    );
  }

  @override
  Future<List<LocalTeacherRosterLearner>> getTeacherRoster(
    String teacherId,
  ) async => [
    for (var index = 1; index <= 5; index++)
      LocalTeacherRosterLearner(
        id: 'Math Demo Learner ${index.toString().padLeft(2, '0')}',
        displayName: 'Math Demo Learner ${index.toString().padLeft(2, '0')}',
        courseName: 'Mathematics',
        batchName: 'Morning batch',
      ),
  ];

  @override
  Future<LocalTeacherAcademicData> getTeacherAcademicData(
    String teacherId,
  ) async => LocalTeacherAcademicData(
    courses: const [
      LocalTeacherAcademicCourse(
        id: 'MTH-101',
        name: 'Mathematics',
        code: 'MTH-101',
        category: 'Mathematics',
        batches: [
          LocalTeacherAcademicBatch(
            id: 'math-morning',
            name: 'Morning batch',
            code: 'math-morning',
          ),
        ],
      ),
    ],
    modules: [
      for (var moduleNumber = 1; moduleNumber <= 2; moduleNumber++)
        LocalTeacherContentModule(
          id: 'demo-content-math-morning-$moduleNumber',
          title: 'Demo Module $moduleNumber',
          courseName: 'Mathematics',
          batchId: 'math-morning',
          batchName: 'Morning batch',
          lessons: [
            for (var lessonNumber = 1; lessonNumber <= 2; lessonNumber++)
              LocalTeacherContentLesson(
                id: 'lesson-$moduleNumber-$lessonNumber',
                title: 'Demo Lesson $lessonNumber',
                durationMinutes: 30 + lessonNumber * 5,
                resourceCount: 1,
              ),
          ],
        ),
    ],
    materials: [
      for (var moduleNumber = 1; moduleNumber <= 2; moduleNumber++)
        for (final (suffix, name, type) in [
          ('guide', 'Demo Module $moduleNumber Reference Guide', 'PDF'),
          (
            'worksheet',
            'Demo Module $moduleNumber Practice Sheet',
            'Worksheet',
          ),
        ])
          LocalTeacherAcademicMaterial(
            id: 'demo-material-$moduleNumber-$suffix',
            name: name,
            type: type,
            moduleTitle: 'Demo Module $moduleNumber',
            courseName: 'Mathematics',
            batchId: 'math-morning',
            batchName: 'Morning batch',
          ),
    ],
  );

  @override
  Future<void> saveTeacherAttendance({
    required String teacherId,
    required String sessionId,
    required Map<String, String> marks,
  }) async {
    if (teacherId != 'TCH-DEMO-001' ||
        !{
          'attendance-yesterday',
          'attendance-today',
          'attendance-upcoming',
        }.contains(sessionId) ||
        marks.keys.toSet().difference(_teacherLearners.toSet()).isNotEmpty ||
        marks.keys.length != _teacherLearners.length ||
        marks.values.any(
          (status) => status != 'present' && status != 'absent',
        )) {
      throw ArgumentError('Attendance is outside the assigned demo scope.');
    }
    _marks[sessionId] = Map.of(marks);
  }

  @override
  Future<LocalTeacherLiveClass> createTeacherLiveClass({
    required String teacherId,
    required String batchId,
    required String title,
    required DateTime date,
    required String startTime,
    required String endTime,
    required String joinUrl,
  }) async {
    if (teacherId != 'TCH-DEMO-001' || batchId != 'math-morning') {
      throw ArgumentError('Live Class is outside the assigned demo scope.');
    }
    final saved = LocalTeacherLiveClass(
      id: 'live-test-${_liveClasses.length}',
      batchId: batchId,
      courseId: 'MTH-101',
      courseName: 'Mathematics',
      batchName: 'Morning batch',
      title: title,
      date: DateUtils.dateOnly(date),
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl,
    );
    _liveClasses.add(saved);
    return saved;
  }

  @override
  Future<LocalTeacherLiveClass> updateTeacherLiveClass({
    required String teacherId,
    required String id,
    required String title,
    required DateTime date,
    required String startTime,
    required String endTime,
    required String joinUrl,
  }) async {
    final index = _liveClasses.indexWhere((item) => item.id == id);
    if (teacherId != 'TCH-DEMO-001' || index == -1) {
      throw ArgumentError('Live Class is outside the assigned demo scope.');
    }
    final existing = _liveClasses[index];
    final saved = LocalTeacherLiveClass(
      id: existing.id,
      batchId: existing.batchId,
      courseId: existing.courseId,
      courseName: existing.courseName,
      batchName: existing.batchName,
      title: title,
      date: DateUtils.dateOnly(date),
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl,
    );
    _liveClasses[index] = saved;
    return saved;
  }
}
