import 'dart:io';

import 'package:college_erp_mobile/data/local/app_database.dart';
import 'package:college_erp_mobile/data/local/models/learning_models.dart';
import 'package:college_erp_mobile/data/local/models/student_model.dart';
import 'package:college_erp_mobile/data/local/models/teacher_model.dart';
import 'package:college_erp_mobile/data/local/repositories/learning_repository.dart';
import 'package:college_erp_mobile/data/local/repositories/student_repository.dart';
import 'package:college_erp_mobile/data/local/repositories/teacher_repository.dart';
import 'package:college_erp_mobile/features/student/student_attendance_fees_screens.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:college_erp_mobile/data/local/providers.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  sqfliteFfiInit();
  databaseFactory = databaseFactoryFfi;

  late AppDatabase database;
  late StudentRepository students;
  late TeacherRepository teachers;
  late LearningRepository learning;

  setUp(() async {
    database = AppDatabase(
      factory: databaseFactoryFfi,
      databasePath: inMemoryDatabasePath,
    );
    students = StudentRepository(database);
    teachers = TeacherRepository(database);
    learning = LearningRepository(database);
  });

  tearDown(() async {
    await database.close();
  });

  test('SQLite initializes demo Student and Teacher records', () async {
    final studentList = await students.getAll();
    final teacherList = await teachers.getAll();

    expect(studentList.single.id, 'STU-DEMO-001');
    expect(teacherList.single.id, 'TCH-DEMO-001');
  });

  test('Notifications persist across SQLite reopen', () async {
    final directory = await Directory.systemTemp.createTemp(
      'college_erp_notification_test',
    );
    final path = '${directory.path}${Platform.pathSeparator}notifications.db';
    final persistentDatabase = AppDatabase(
      factory: databaseFactoryFfi,
      databasePath: path,
    );

    final db = await persistentDatabase.database;
    await db.insert('notifications', {
      'id': 'notification-persisted',
      'recipient_role': 'student',
      'recipient_id': 'STU-DEMO-001',
      'title': 'Persisted notice',
      'message': 'Stored locally',
      'created_at': '2026-12-17T10:00:00.000',
      'is_read': 0,
    });
    await persistentDatabase.close();

    final reopened = AppDatabase(
      factory: databaseFactoryFfi,
      databasePath: path,
    );
    final reopenedDb = await reopened.database;
    final rows = await reopenedDb.query(
      'notifications',
      where: 'id = ?',
      whereArgs: ['notification-persisted'],
    );

    expect(rows.single['title'], 'Persisted notice');
    await reopened.close();
    await directory.delete(recursive: true);
  });

  test('Student repository supports create, read, update and delete', () async {
    const student = StudentModel(
      id: 'STU-TEST-001',
      name: 'Test Student',
      email: 'test.student@example.local',
      courseId: 'MTH-101',
      batchId: 'TEST-BATCH',
    );

    await students.create(student);
    expect((await students.getById(student.id))?.name, 'Test Student');

    await students.update(
      student.copyWith(name: 'Updated Student', status: 'inactive'),
    );
    expect((await students.getById(student.id))?.name, 'Updated Student');

    expect(await students.delete(student.id), isTrue);
    expect(await students.getById(student.id), isNull);
  });

  test('Teacher repository supports create, read, update and delete', () async {
    const teacher = TeacherModel(
      id: 'TCH-TEST-001',
      name: 'Test Teacher',
      email: 'test.teacher@example.local',
      assignedBatchIds: ['TEST-BATCH'],
    );

    await teachers.create(teacher);
    expect((await teachers.getById(teacher.id))?.name, 'Test Teacher');

    await teachers.update(
      teacher.copyWith(name: 'Updated Teacher', assignedBatchIds: const []),
    );
    expect((await teachers.getById(teacher.id))?.name, 'Updated Teacher');

    expect(await teachers.delete(teacher.id), isTrue);
    expect(await teachers.getById(teacher.id), isNull);
  });

  test('Teacher self-attendance persists once per local date', () async {
    final first = await learning.saveTeacherSelfAttendance(
      teacherId: 'TCH-DEMO-001',
      date: '2026-12-17',
      status: 'present',
    );
    final duplicate = await learning.saveTeacherSelfAttendance(
      teacherId: 'TCH-DEMO-001',
      date: '2026-12-17',
      status: 'absent',
    );
    final history = await learning.getTeacherSelfAttendance('TCH-DEMO-001');
    final savedForDate = history.where((record) => record.date == '2026-12-17');

    expect(duplicate.status, first.status);
    expect(duplicate.markedAt, first.markedAt);
    expect(savedForDate, hasLength(1));
    expect(savedForDate.single.status, 'present');
  });

  test(
    'Student learning screens read only their persisted local records',
    () async {
      expect(
        (await learning.getStudentCourses(
          'STU-DEMO-001',
        )).map((course) => course.code),
        containsAll(<String>{
          'MTH-101',
          'PHY-101',
          'ENG-101',
          'CSC-101',
          'HST-101',
        }),
      );
      expect((await learning.getStudentBatches('STU-DEMO-001')), hasLength(5));
      expect(await learning.getStudentSessions('STU-DEMO-001'), hasLength(10));
      expect(await learning.getStudentAttendance('STU-DEMO-001'), hasLength(5));
      expect(
        (await learning.getStudentLiveClasses(
          'STU-DEMO-001',
        )).map((liveClass) => liveClass.title),
        contains('Algebra doubt-clearing session'),
      );
      expect(await learning.getStudentFees('STU-DEMO-001'), hasLength(5));
      expect(await learning.getTeacherRoster('TCH-DEMO-001'), hasLength(5));
      expect(await learning.getTeacherRoster('TCH-OTHER'), isEmpty);
    },
  );

  test(
    'assignments and published materials are limited to enrolled Student records',
    () async {
      final db = await database.database;
      await db.insert('student_assignments', {
        'id': 'assignment-for-student',
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'title': 'Verified homework',
        'due_at': '2026-12-20T00:00:00.000',
      });
      await db.insert('student_assignments', {
        'id': 'assignment-for-other',
        'student_id': 'STU-OTHER',
        'batch_id': 'STU-DEMO-BATCH',
        'title': 'Other Student homework',
        'due_at': null,
      });
      await db.insert('student_materials', {
        'id': 'published-material',
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'name': 'Verified worksheet',
        'format': 'PDF',
        'subject': 'Algebra',
        'chapter': 'Equations',
        'topic': 'Linear equations',
        'size_bytes': 1200,
        'uploaded_at': '2026-12-15T00:00:00.000',
        'is_published': 1,
      });
      await db.insert('student_materials', {
        'id': 'unpublished-material',
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'name': 'Draft worksheet',
        'is_published': 0,
      });
      await db.insert('student_materials', {
        'id': 'material-for-other',
        'student_id': 'STU-OTHER',
        'batch_id': 'STU-DEMO-BATCH',
        'name': 'Other Student file',
        'is_published': 1,
      });

      final assignments = await learning.getStudentAssignments('STU-DEMO-001');
      final materials = await learning.getStudentMaterials('STU-DEMO-001');

      expect(
        assignments.map((item) => item.title),
        containsAll([
          'Verified homework',
          'Linear equations practice set',
          'Coordinate geometry worksheet',
        ]),
      );
      expect(
        assignments.every((item) => item.courseName == 'Mathematics'),
        isTrue,
      );
      expect(
        materials.map((item) => item.name),
        containsAll([
          'Verified worksheet',
          'Linear Equations Formula Guide',
          'Coordinate Geometry Practice Sheet',
        ]),
      );
      expect(materials.any((item) => item.topic == 'Linear equations'), isTrue);
    },
  );

  test(
    'Teacher academic metadata is published and limited to assigned batches',
    () async {
      final db = await database.database;
      await db.insert('teacher_content_modules', {
        'id': 'draft-module',
        'teacher_id': 'TCH-DEMO-001',
        'batch_id': 'math-morning',
        'title': 'Draft module',
        'is_published': 0,
      });
      await db.insert('teacher_content_lessons', {
        'id': 'draft-lesson',
        'module_id': 'draft-module',
        'title': 'Draft lesson',
        'duration_minutes': 10,
        'resource_count': 1,
        'is_published': 1,
      });
      await db.insert('teacher_academic_materials', {
        'id': 'draft-material',
        'teacher_id': 'TCH-DEMO-001',
        'batch_id': 'math-morning',
        'module_id': 'demo-content-math-morning-1',
        'name': 'Draft material',
        'type': 'PDF',
        'is_published': 0,
      });
      await db.insert('teacher_content_modules', {
        'id': 'unassigned-module',
        'teacher_id': 'TCH-OTHER',
        'batch_id': 'math-morning',
        'title': 'Unassigned module',
        'is_published': 1,
      });
      await db.insert('teacher_academic_materials', {
        'id': 'unassigned-material',
        'teacher_id': 'TCH-OTHER',
        'batch_id': 'math-morning',
        'module_id': 'unassigned-module',
        'name': 'Unassigned material',
        'type': 'PDF',
        'is_published': 1,
      });

      final academic = await learning.getTeacherAcademicData('TCH-DEMO-001');
      expect(academic.courses, hasLength(5));
      expect(
        academic.courses.map((course) => course.name),
        containsAll(<String>{
          'Mathematics',
          'Applied Sciences',
          'English Foundations',
          'Computer Fundamentals',
          'World History',
        }),
      );
      expect(
        academic.courses
            .singleWhere((course) => course.name == 'Mathematics')
            .batches
            .single
            .id,
        'math-morning',
      );
      expect(academic.modules, hasLength(5));
      expect(academic.modules.first.lessons, hasLength(2));
      expect(academic.modules.first.resourceCount, 2);
      expect(academic.materials, hasLength(10));

      final unrelatedTeacher = await learning.getTeacherAcademicData(
        'TCH-OTHER',
      );
      expect(unrelatedTeacher.courses, isEmpty);
      expect(unrelatedTeacher.modules, isEmpty);
      expect(unrelatedTeacher.materials, isEmpty);
    },
  );

  test('SQLite v4 upgrades with Teacher academic metadata', () async {
    final directory = await Directory.systemTemp.createTemp(
      'college-erp-migration-',
    );
    final path = '${directory.path}${Platform.pathSeparator}migration.db';
    final previousDatabase = AppDatabase(
      factory: databaseFactoryFfi,
      databasePath: path,
    );
    final oldDb = await previousDatabase.database;
    await oldDb.execute('DROP TABLE teacher_academic_materials');
    await oldDb.execute('DROP TABLE teacher_content_lessons');
    await oldDb.execute('DROP TABLE teacher_content_modules');
    await oldDb.execute('DROP TABLE teacher_live_classes');
    await oldDb.execute('PRAGMA user_version = 4');
    await previousDatabase.close();

    final upgradedDatabase = AppDatabase(
      factory: databaseFactoryFfi,
      databasePath: path,
    );
    try {
      final academic = await LearningRepository(
        upgradedDatabase,
      ).getTeacherAcademicData('TCH-DEMO-001');
      expect(academic.modules, hasLength(5));
      expect(academic.materials, hasLength(10));
      expect(
        (await LearningRepository(
          upgradedDatabase,
        ).getTeacherLiveClasses('TCH-DEMO-001')),
        hasLength(5),
      );
    } finally {
      await upgradedDatabase.deleteDatabase();
      await directory.delete();
    }
  });

  test('monthly attendance distinguishes marked lectures from days', () {
    final summary = summarizeStudentAttendanceMonth([
      for (final (index, status) in [
        (1, 'present'),
        (1, 'absent'),
        (2, 'present'),
        (3, 'absent'),
      ])
        LocalAttendanceRecord(
          id: 'attendance-$index-$status',
          sessionId: 'session-$index-$status',
          status: status,
          subject: 'Mathematics',
          courseName: 'Mathematics',
          batchName: 'Foundation Batch',
          markedAt: DateTime(2026, 12, index, 10),
        ),
    ], month: DateTime(2026, 12));

    expect(summary.markedLectures, 4);
    expect(summary.attendancePercentage, 50);
    expect(summary.presentDays, 1);
    expect(summary.absentDays, 1);
    expect(summary.mixedDays, 1);
  });

  test(
    'Teacher can persist marks only for existing assigned sessions',
    () async {
      await expectLater(
        learning.saveTeacherAttendance(
          teacherId: 'TCH-DEMO-001',
          sessionId: 'not-assigned',
          marks: {'Math Demo Learner 01': 'present'},
        ),
        throwsArgumentError,
      );

      final marks = {
        for (var index = 1; index <= 6; index++)
          'Math Demo Learner ${index.toString().padLeft(2, '0')}': 'present',
      };
      await learning.saveTeacherAttendance(
        teacherId: 'TCH-DEMO-001',
        sessionId: 'attendance-today',
        marks: marks,
      );
      expect(
        (await learning.getTeacherAttendance(
          'TCH-DEMO-001',
        ))['attendance-today'],
        marks,
      );
    },
  );

  test('Teacher Operations load only assigned SQLite records', () async {
    final operations = await learning.getTeacherOperationsData('TCH-DEMO-001');
    expect(operations.batches, hasLength(5));
    expect(operations.sessions, hasLength(5));
    expect(operations.learners, hasLength(6));
    expect(operations.attendance['attendance-yesterday'], hasLength(6));
    expect(operations.liveClasses, hasLength(5));
    expect(
      operations.liveClasses.map((liveClass) => liveClass.title),
      contains('Algebra practice session'),
    );

    final otherTeacher = await learning.getTeacherOperationsData('TCH-OTHER');
    expect(otherTeacher.batches, isEmpty);
    expect(otherTeacher.sessions, isEmpty);
    expect(otherTeacher.learners, isEmpty);
    expect(otherTeacher.attendance, isEmpty);
    expect(otherTeacher.liveClasses, isEmpty);
  });

  test(
    'Teacher attendance stops exposing data after batch reassignment',
    () async {
      final db = await database.database;
      await db.update(
        'batches',
        {'teacher_id': 'TCH-OTHER'},
        where: 'id = ?',
        whereArgs: ['math-morning'],
      );

      expect(await learning.getTeacherAttendance('TCH-DEMO-001'), isEmpty);
      expect(
        (await learning.getTeacherOperationsData('TCH-DEMO-001')).sessions,
        isEmpty,
      );
      await expectLater(
        learning.saveTeacherAttendance(
          teacherId: 'TCH-DEMO-001',
          sessionId: 'attendance-today',
          marks: {
            for (var index = 1; index <= 6; index++)
              'Math Demo Learner ${index.toString().padLeft(2, '0')}':
                  'present',
          },
        ),
        throwsArgumentError,
      );
    },
  );

  test(
    'Live Class create and edit persist and enforce assigned-batch scope',
    () async {
      final directory = await Directory.systemTemp.createTemp(
        'college-erp-live-classes-',
      );
      final path = '${directory.path}${Platform.pathSeparator}teacher-ops.db';
      final persistentDatabase = AppDatabase(
        factory: databaseFactoryFfi,
        databasePath: path,
      );
      final repository = LearningRepository(persistentDatabase);
      try {
        final created = await repository.createTeacherLiveClass(
          teacherId: 'TCH-DEMO-001',
          batchId: 'math-morning',
          title: 'Review session',
          date: DateTime(2026, 12, 22, 14),
          startTime: '17:00',
          endTime: '18:00',
          joinUrl: 'https://meet.example.test/review',
        );
        final updated = await repository.updateTeacherLiveClass(
          teacherId: 'TCH-DEMO-001',
          id: created.id,
          title: 'Updated review session',
          date: DateTime(2026, 12, 23),
          startTime: '18:00',
          endTime: '19:00',
          joinUrl: '',
        );
        expect(updated.title, 'Updated review session');
        await expectLater(
          repository.createTeacherLiveClass(
            teacherId: 'TCH-OTHER',
            batchId: 'math-morning',
            title: 'Out of scope',
            date: DateTime(2026, 12, 24),
            startTime: '17:00',
            endTime: '18:00',
            joinUrl: '',
          ),
          throwsArgumentError,
        );
        await expectLater(
          repository.updateTeacherLiveClass(
            teacherId: 'TCH-OTHER',
            id: created.id,
            title: 'Out of scope',
            date: DateTime(2026, 12, 24),
            startTime: '17:00',
            endTime: '18:00',
            joinUrl: '',
          ),
          throwsArgumentError,
        );
        await expectLater(
          repository.createTeacherLiveClass(
            teacherId: 'TCH-DEMO-001',
            batchId: 'math-morning',
            title: 'Invalid link',
            date: DateTime(2026, 12, 24),
            startTime: '17:00',
            endTime: '18:00',
            joinUrl: 'http://example.test/meeting',
          ),
          throwsArgumentError,
        );
        await persistentDatabase.close();

        final reopened = AppDatabase(
          factory: databaseFactoryFfi,
          databasePath: path,
        );
        final persistedClasses = await LearningRepository(
          reopened,
        ).getTeacherLiveClasses('TCH-DEMO-001');
        expect(
          persistedClasses.singleWhere((item) => item.id == created.id).title,
          'Updated review session',
        );
        await reopened.deleteDatabase();
      } finally {
        await persistentDatabase.close();
        if (await directory.exists()) await directory.delete();
      }
    },
  );

  test('Riverpod learning providers complete database reads', () async {
    final container = ProviderContainer(
      overrides: [learningRepositoryProvider.overrideWithValue(learning)],
    );
    final results = await Future.wait([
      container.read(studentCoursesProvider.future),
      container.read(studentBatchesProvider.future),
      container.read(studentSessionsProvider.future),
    ]);
    expect(results[0], hasLength(5));
    expect(results[1], hasLength(5));
    expect(results[2], hasLength(greaterThanOrEqualTo(5)));
    container.dispose();
  });
}
