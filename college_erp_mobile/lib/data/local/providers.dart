import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

import 'app_database.dart';
import 'models/student_model.dart';
import 'models/teacher_model.dart';
import 'models/learning_models.dart';
import 'repositories/learning_repository.dart';
import 'repositories/student_repository.dart';
import 'repositories/teacher_repository.dart';

const demoStudentId = 'STU-DEMO-001';
const demoTeacherId = 'TCH-DEMO-001';

final appDatabaseProvider = Provider<AppDatabase>((ref) {
  AppDatabase database;
  try {
    database = AppDatabase();
  } catch (_) {
    sqfliteFfiInit();
    database = AppDatabase(factory: databaseFactoryFfi);
  }
  ref.onDispose(database.close);
  return database;
});

final studentRepositoryProvider = Provider<StudentRepository>((ref) {
  return StudentRepository(ref.watch(appDatabaseProvider));
});

final teacherRepositoryProvider = Provider<TeacherRepository>((ref) {
  return TeacherRepository(ref.watch(appDatabaseProvider));
});

final learningRepositoryProvider = Provider<LearningRepository>((ref) {
  return LearningRepository(ref.watch(appDatabaseProvider));
});

class LocalNotification {
  const LocalNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.createdAt,
  });

  final String id;
  final String title;
  final String message;
  final String createdAt;
}

class RoleAccountData {
  const RoleAccountData({
    this.student,
    this.teacher,
    this.courseNames = const [],
    this.batchNames = const [],
    this.notifications = const [],
  });

  final StudentModel? student;
  final TeacherModel? teacher;
  final List<String> courseNames;
  final List<String> batchNames;
  final List<LocalNotification> notifications;
}

final roleAccountProvider = FutureProvider.family<RoleAccountData, String>((
  ref,
  role,
) async {
  final database = ref.watch(appDatabaseProvider);
  final db = await database.database;
  if (role == 'student') {
    final student = await ref
        .read(studentRepositoryProvider)
        .getById(demoStudentId);
    final courses = student == null
        ? const <LocalCourse>[]
        : await ref
              .read(learningRepositoryProvider)
              .getStudentCourses(student.id);
    final batches = student == null
        ? const <LocalBatch>[]
        : await ref
              .read(learningRepositoryProvider)
              .getStudentBatches(student.id);
    final notificationRows = await db.query(
      'notifications',
      where:
          'recipient_role = ? AND (recipient_id IS NULL OR recipient_id = ?)',
      whereArgs: ['student', demoStudentId],
      orderBy: 'created_at DESC',
    );
    return RoleAccountData(
      student: student,
      courseNames: courses.map((course) => course.name).toList(),
      batchNames: batches.map((batch) => batch.name).toList(),
      notifications: notificationRows
          .map(
            (row) => LocalNotification(
              id: row['id'] as String,
              title: row['title'] as String,
              message: row['message'] as String,
              createdAt: row['created_at'] as String,
            ),
          )
          .toList(),
    );
  }
  final teacher = await ref
      .read(teacherRepositoryProvider)
      .getById(demoTeacherId);
  final notificationRows = await db.query(
    'notifications',
    where: 'recipient_role = ? AND (recipient_id IS NULL OR recipient_id = ?)',
    whereArgs: ['teacher', demoTeacherId],
    orderBy: 'created_at DESC',
  );
  return RoleAccountData(
    teacher: teacher,
    notifications: notificationRows
        .map(
          (row) => LocalNotification(
            id: row['id'] as String,
            title: row['title'] as String,
            message: row['message'] as String,
            createdAt: row['created_at'] as String,
          ),
        )
        .toList(),
  );
});

final studentCoursesProvider = FutureProvider<List<LocalCourse>>((ref) {
  return ref.watch(learningRepositoryProvider).getStudentCourses(demoStudentId);
});

final studentBatchesProvider = FutureProvider<List<LocalBatch>>((ref) {
  return ref.watch(learningRepositoryProvider).getStudentBatches(demoStudentId);
});

final studentSessionsProvider = FutureProvider<List<LocalClassSession>>((ref) {
  return ref
      .watch(learningRepositoryProvider)
      .getStudentSessions(demoStudentId);
});

final studentAttendanceProvider = FutureProvider<List<LocalAttendanceRecord>>((
  ref,
) {
  return ref
      .watch(learningRepositoryProvider)
      .getStudentAttendance(demoStudentId);
});

final studentFeesProvider = FutureProvider<List<LocalFeeRecord>>((ref) {
  return ref.watch(learningRepositoryProvider).getStudentFees(demoStudentId);
});

final studentLiveClassesProvider = FutureProvider<List<LocalStudentLiveClass>>((
  ref,
) {
  return ref
      .watch(learningRepositoryProvider)
      .getStudentLiveClasses(demoStudentId);
});

class StudentWorkData {
  const StudentWorkData({
    required this.courses,
    required this.batches,
    required this.assignments,
    required this.materials,
  });

  final List<LocalCourse> courses;
  final List<LocalBatch> batches;
  final List<LocalStudentAssignment> assignments;
  final List<LocalStudentMaterial> materials;
}

final studentWorkProvider = FutureProvider<StudentWorkData>((ref) async {
  final repository = ref.watch(learningRepositoryProvider);
  return StudentWorkData(
    courses: await repository.getStudentCourses(demoStudentId),
    batches: await repository.getStudentBatches(demoStudentId),
    assignments: await repository.getStudentAssignments(demoStudentId),
    materials: await repository.getStudentMaterials(demoStudentId),
  );
});

final teacherStudentRosterProvider =
    FutureProvider<List<LocalTeacherRosterLearner>>((ref) {
      return ref
          .watch(learningRepositoryProvider)
          .getTeacherRoster(demoTeacherId);
    });

final teacherAssignmentsProvider = FutureProvider<List<LocalTeacherAssignment>>(
  (ref) {
    return ref
        .watch(learningRepositoryProvider)
        .getTeacherAssignments(demoTeacherId);
  },
);

final teacherAcademicDataProvider = FutureProvider<LocalTeacherAcademicData>((
  ref,
) {
  return ref
      .watch(learningRepositoryProvider)
      .getTeacherAcademicData(demoTeacherId);
});

final teacherAttendanceDatabaseProvider =
    FutureProvider<Map<String, Map<String, String>>>((ref) {
      return ref
          .watch(learningRepositoryProvider)
          .getTeacherAttendance(demoTeacherId);
    });

final teacherOperationsDataProvider =
    FutureProvider<LocalTeacherOperationsData>((ref) {
      return ref
          .watch(learningRepositoryProvider)
          .getTeacherOperationsData(demoTeacherId);
    });

final studentsProvider =
    AsyncNotifierProvider<StudentsController, List<StudentModel>>(
      StudentsController.new,
    );

class StudentsController extends AsyncNotifier<List<StudentModel>> {
  @override
  Future<List<StudentModel>> build() {
    return ref.read(studentRepositoryProvider).getAll();
  }

  Future<void> create(StudentModel student) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      await ref.read(studentRepositoryProvider).create(student);
      return ref.read(studentRepositoryProvider).getAll();
    });
  }

  Future<void> save(StudentModel student) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      await ref.read(studentRepositoryProvider).update(student);
      return ref.read(studentRepositoryProvider).getAll();
    });
  }

  Future<void> delete(String id) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      await ref.read(studentRepositoryProvider).delete(id);
      return ref.read(studentRepositoryProvider).getAll();
    });
  }
}

final teachersProvider =
    AsyncNotifierProvider<TeachersController, List<TeacherModel>>(
      TeachersController.new,
    );

class TeachersController extends AsyncNotifier<List<TeacherModel>> {
  @override
  Future<List<TeacherModel>> build() {
    return ref.read(teacherRepositoryProvider).getAll();
  }

  Future<void> create(TeacherModel teacher) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      await ref.read(teacherRepositoryProvider).create(teacher);
      return ref.read(teacherRepositoryProvider).getAll();
    });
  }

  Future<void> save(TeacherModel teacher) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      await ref.read(teacherRepositoryProvider).update(teacher);
      return ref.read(teacherRepositoryProvider).getAll();
    });
  }

  Future<void> delete(String id) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      await ref.read(teacherRepositoryProvider).delete(id);
      return ref.read(teacherRepositoryProvider).getAll();
    });
  }
}
