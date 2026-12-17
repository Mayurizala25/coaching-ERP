import 'package:sqflite/sqflite.dart';

class AppDatabase {
  AppDatabase({DatabaseFactory? factory, String? databasePath})
    : _factory = factory ?? databaseFactory,
      _databasePath = databasePath;

  static const databaseName = 'coaching_erp_mobile.db';
  static const databaseVersion = 8;

  final DatabaseFactory _factory;
  final String? _databasePath;
  Database? _database;
  Future<Database>? _databaseOpening;

  Future<Database> get database async {
    final existing = _database;
    if (existing != null) return existing;
    final opening = _databaseOpening;
    if (opening != null) return opening;

    final pending = _openDatabase();
    _databaseOpening = pending;
    try {
      return await pending;
    } finally {
      _databaseOpening = null;
    }
  }

  Future<Database> _openDatabase() async {
    final path = _databasePath ?? await _resolvedDatabasePath();
    _database = await _factory.openDatabase(
      path,
      options: OpenDatabaseOptions(
        version: databaseVersion,
        onCreate: _createSchema,
        onUpgrade: _upgradeSchema,
      ),
    );
    return _database!;
  }

  Future<void> close() async {
    final opening = _databaseOpening;
    final current = _database ?? (opening == null ? null : await opening);
    await current?.close();
    _database = null;
  }

  Future<void> deleteDatabase() async {
    await close();
    await _factory.deleteDatabase(
      _databasePath ?? await _resolvedDatabasePath(),
    );
  }

  Future<String> _resolvedDatabasePath() async {
    final path = await _factory.getDatabasesPath();
    return '$path/$databaseName';
  }

  Future<void> _createSchema(Database db, int version) async {
    await _createPeopleSchema(db);
    await _createLearningSchema(db);
    await _createStudentWorkSchema(db);
    await _createTeacherRosterSchema(db);
    await _createTeacherAcademicSchema(db);
    await _createTeacherLiveClassSchema(db);
    await _createNotificationSchema(db);
    await _createDemoExtensionSchema(db);
    await _seedDemoData(db);
  }

  Future<void> _upgradeSchema(
    Database db,
    int oldVersion,
    int newVersion,
  ) async {
    if (oldVersion < 2) {
      await _createLearningSchema(db);
      await _seedLearningData(db);
    }
    if (oldVersion < 3) {
      await _createStudentWorkSchema(db);
    }
    if (oldVersion < 4) {
      await _createTeacherRosterSchema(db);
      await _seedTeacherRoster(db);
    }
    if (oldVersion < 5) {
      await _createTeacherAcademicSchema(db);
      await _seedTeacherAcademicData(db);
    }
    if (oldVersion < 6) {
      await _createTeacherLiveClassSchema(db);
      await _seedTeacherLiveClasses(db);
    }
    if (oldVersion < 7) {
      await _createNotificationSchema(db);
    }
    if (oldVersion < 8) {
      await _createDemoExtensionSchema(db);
      await _seedDemoExtensions(db);
    }
  }

  Future<void> _createPeopleSchema(Database db) async {
    await db.execute('''
      CREATE TABLE students (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        course_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT,
        updated_at TEXT
      )
    ''');
    await db.execute('''
      CREATE TABLE teachers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        assigned_batch_ids TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT,
        updated_at TEXT
      )
    ''');
  }

  Future<void> _createLearningSchema(Database db) async {
    await db.execute('''
      CREATE TABLE courses (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        category TEXT NOT NULL
      )
    ''');
    await db.execute('''
      CREATE TABLE batches (
        id TEXT PRIMARY KEY,
        student_id TEXT,
        teacher_id TEXT,
        course_id TEXT NOT NULL,
        name TEXT NOT NULL,
        code TEXT NOT NULL
      )
    ''');
    await db.execute('''
      CREATE TABLE student_sessions (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        subject TEXT NOT NULL,
        teacher TEXT NOT NULL,
        starts_at TEXT NOT NULL,
        ends_at TEXT NOT NULL
      )
    ''');
    await db.execute('''
      CREATE TABLE student_attendance (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        session_id TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('present', 'absent'))
      )
    ''');
    await db.execute('''
      CREATE TABLE fee_records (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        description TEXT NOT NULL,
        amount REAL NOT NULL,
        paid_amount REAL NOT NULL,
        created_at TEXT NOT NULL,
        paid_at TEXT
      )
    ''');
    await db.execute('''
      CREATE TABLE teacher_sessions (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        topic TEXT NOT NULL,
        session_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL
      )
    ''');
    await db.execute('''
      CREATE TABLE teacher_learners (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        display_name TEXT NOT NULL
      )
    ''');
    await db.execute('''
      CREATE TABLE teacher_attendance (
        session_id TEXT NOT NULL,
        learner_id TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('present', 'absent')),
        PRIMARY KEY (session_id, learner_id)
      )
    ''');
  }

  Future<void> _createStudentWorkSchema(Database db) async {
    await db.execute('''
      CREATE TABLE student_assignments (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        title TEXT NOT NULL,
        due_at TEXT
      )
    ''');
    await db.execute('''
      CREATE TABLE student_materials (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        name TEXT NOT NULL,
        format TEXT,
        subject TEXT,
        chapter TEXT,
        topic TEXT,
        size_bytes INTEGER,
        uploaded_at TEXT,
        is_published INTEGER NOT NULL DEFAULT 0
      )
    ''');
  }

  Future<void> _createTeacherRosterSchema(Database db) async {
    await db.execute('''
      CREATE TABLE teacher_roster (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        display_name TEXT NOT NULL
      )
    ''');
  }

  Future<void> _createTeacherAcademicSchema(Database db) async {
    await db.execute('''
      CREATE TABLE teacher_content_modules (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        title TEXT NOT NULL,
        is_published INTEGER NOT NULL DEFAULT 0
      )
    ''');
    await db.execute('''
      CREATE TABLE teacher_content_lessons (
        id TEXT PRIMARY KEY,
        module_id TEXT NOT NULL,
        title TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL CHECK (duration_minutes >= 0),
        resource_count INTEGER NOT NULL CHECK (resource_count >= 0),
        is_published INTEGER NOT NULL DEFAULT 0
      )
    ''');
    await db.execute('''
      CREATE TABLE teacher_academic_materials (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        module_id TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        is_published INTEGER NOT NULL DEFAULT 0
      )
    ''');
  }

  Future<void> _createTeacherLiveClassSchema(Database db) async {
    await db.execute('''
      CREATE TABLE teacher_live_classes (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        title TEXT NOT NULL,
        session_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        join_url TEXT NOT NULL DEFAULT ''
      )
    ''');
  }

  Future<void> _createNotificationSchema(Database db) async {
    await db.execute('''
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        recipient_role TEXT NOT NULL,
        recipient_id TEXT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0
      )
    ''');
  }

  Future<void> _createDemoExtensionSchema(Database db) async {
    await db.execute('''
      CREATE TABLE IF NOT EXISTS student_live_classes (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        title TEXT NOT NULL,
        session_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        join_url TEXT NOT NULL DEFAULT ''
      )
    ''');
    await db.execute('''
      CREATE TABLE IF NOT EXISTS teacher_assignments (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        batch_id TEXT NOT NULL,
        title TEXT NOT NULL,
        due_at TEXT NOT NULL
      )
    ''');
  }

  Future<void> _seedDemoData(Database db) async {
    await _seedPeopleData(db);
    await _seedLearningData(db);
    await _seedTeacherRoster(db);
    await _seedTeacherAcademicData(db);
    await _seedTeacherLiveClasses(db);
    await _seedDemoExtensions(db);
  }

  Future<void> _seedPeopleData(Database db) async {
    const now = '2026-12-16T00:00:00.000';
    await db.insert('students', {
      'id': 'STU-DEMO-001',
      'name': 'Student Demo',
      'email': 'student@gmail.com',
      'course_id': 'MTH-101',
      'batch_id': 'STU-DEMO-BATCH',
      'status': 'active',
      'created_at': now,
      'updated_at': now,
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    await db.insert('teachers', {
      'id': 'TCH-DEMO-001',
      'name': 'Teacher Demo',
      'email': 'teacher@gmail.com',
      'assigned_batch_ids': 'math-morning',
      'status': 'active',
      'created_at': now,
      'updated_at': now,
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
  }

  Future<void> _seedLearningData(Database db) async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    await db.insert('courses', {
      'id': 'MTH-101',
      'name': 'Mathematics',
      'code': 'MTH-101',
      'category': 'Mathematics',
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    await db.insert('batches', {
      'id': 'STU-DEMO-BATCH',
      'student_id': 'STU-DEMO-001',
      'teacher_id': null,
      'course_id': 'MTH-101',
      'name': 'Foundation Batch',
      'code': 'FND-DEMO-001',
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    await db.insert('batches', {
      'id': 'math-morning',
      'student_id': null,
      'teacher_id': 'TCH-DEMO-001',
      'course_id': 'MTH-101',
      'name': 'Morning batch',
      'code': 'math-morning',
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    for (final (index, subject, day, start) in [
      (1, 'Algebra', 1, '10:00'),
      (2, 'Geometry', 2, '11:30'),
    ]) {
      final date = today.add(Duration(days: day));
      final startsAt = DateTime(
        date.year,
        date.month,
        date.day,
        int.parse(start.substring(0, 2)),
        int.parse(start.substring(3)),
      );
      await db.insert('student_sessions', {
        'id': 'student-demo-session-$index',
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'subject': subject,
        'teacher': 'Teacher Demo',
        'starts_at': startsAt.toIso8601String(),
        'ends_at': startsAt.add(const Duration(hours: 1)).toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    for (final (index, subject, day, start) in [
      (3, 'Linear equations', -3, '10:00'),
      (4, 'Number patterns', -1, '11:30'),
    ]) {
      final date = today.add(Duration(days: day));
      final startsAt = DateTime(
        date.year,
        date.month,
        date.day,
        int.parse(start.substring(0, 2)),
        int.parse(start.substring(3)),
      );
      await db.insert('student_sessions', {
        'id': 'student-demo-session-$index',
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'subject': subject,
        'teacher': 'Teacher Demo',
        'starts_at': startsAt.toIso8601String(),
        'ends_at': startsAt.add(const Duration(hours: 1)).toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
      await db.insert('student_attendance', {
        'id': 'student-demo-attendance-$index',
        'student_id': 'STU-DEMO-001',
        'session_id': 'student-demo-session-$index',
        'status': index == 4 ? 'absent' : 'present',
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    await db.insert('fee_records', {
      'id': '1a53b1f8-a31b-4e56-80dc-bd59ed01a6e2',
      'student_id': 'STU-DEMO-001',
      'description': 'Sample fee record — paid',
      'amount': 1000,
      'paid_amount': 1000,
      'created_at': '2026-12-09T00:00:00.000',
      'paid_at': '2026-12-10T00:00:00.000',
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    await db.insert('fee_records', {
      'id': '7c91d4a0-6568-47d7-bb7f-dfdc37768e82',
      'student_id': 'STU-DEMO-001',
      'description': 'Sample fee record — unpaid',
      'amount': 500,
      'paid_amount': 0,
      'created_at': '2026-12-11T00:00:00.000',
      'paid_at': null,
    }, conflictAlgorithm: ConflictAlgorithm.ignore);

    const teacherId = 'TCH-DEMO-001';
    const teacherBatchId = 'math-morning';
    for (final learner in [
      'Math Demo Learner 01',
      'Math Demo Learner 02',
      'Math Demo Learner 03',
      'Math Demo Learner 04',
      'Math Demo Learner 05',
      'Math Demo Learner 06',
    ]) {
      await db.insert('teacher_learners', {
        'id': learner,
        'teacher_id': teacherId,
        'batch_id': teacherBatchId,
        'display_name': learner,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    for (final (id, topic, day) in [
      ('attendance-yesterday', 'Algebra practice', -1),
      ('attendance-today', 'Functions and graphs', 0),
      ('attendance-upcoming', 'Weekly problem-solving', 2),
    ]) {
      final date = today.add(Duration(days: day));
      await db.insert('teacher_sessions', {
        'id': id,
        'teacher_id': teacherId,
        'batch_id': teacherBatchId,
        'topic': topic,
        'session_date': date.toIso8601String(),
        'start_time': '16:00',
        'end_time': '17:30',
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    const previousMarks = {
      'Math Demo Learner 01': 'present',
      'Math Demo Learner 02': 'present',
      'Math Demo Learner 03': 'present',
      'Math Demo Learner 04': 'present',
      'Math Demo Learner 05': 'present',
      'Math Demo Learner 06': 'absent',
    };
    for (final entry in previousMarks.entries) {
      await db.insert('teacher_attendance', {
        'session_id': 'attendance-yesterday',
        'learner_id': entry.key,
        'status': entry.value,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
  }

  Future<void> _seedTeacherRoster(Database db) async {
    for (var index = 1; index <= 5; index++) {
      final label = 'Math Demo Learner ${index.toString().padLeft(2, '0')}';
      await db.insert('teacher_roster', {
        'id': label,
        'teacher_id': 'TCH-DEMO-001',
        'batch_id': 'math-morning',
        'display_name': label,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
  }

  Future<void> _seedTeacherAcademicData(Database db) async {
    const teacherId = 'TCH-DEMO-001';
    const batchId = 'math-morning';
    for (var moduleNumber = 1; moduleNumber <= 2; moduleNumber++) {
      final moduleId = 'demo-content-$batchId-$moduleNumber';
      final moduleTitle = 'Demo Module $moduleNumber';
      await db.insert('teacher_content_modules', {
        'id': moduleId,
        'teacher_id': teacherId,
        'batch_id': batchId,
        'title': moduleTitle,
        'is_published': 1,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
      for (var lessonNumber = 1; lessonNumber <= 2; lessonNumber++) {
        await db.insert('teacher_content_lessons', {
          'id': '$moduleId-lesson-$lessonNumber',
          'module_id': moduleId,
          'title': 'Demo Lesson $lessonNumber',
          'duration_minutes': 30 + lessonNumber * 5,
          'resource_count': 1,
          'is_published': 1,
        }, conflictAlgorithm: ConflictAlgorithm.ignore);
      }
      for (final (suffix, name, type) in [
        ('guide', '$moduleTitle Reference Guide', 'PDF'),
        ('worksheet', '$moduleTitle Practice Sheet', 'Worksheet'),
      ]) {
        await db.insert(
          'teacher_academic_materials',
          {
            'id': '$moduleId-$suffix',
            'teacher_id': teacherId,
            'batch_id': batchId,
            'module_id': moduleId,
            'name': name,
            'type': type,
            'is_published': 1,
          },
          conflictAlgorithm: ConflictAlgorithm.ignore,
        );
      }
    }
  }

  Future<void> _seedTeacherLiveClasses(Database db) async {
    final now = DateTime.now();
    final date = DateTime(now.year, now.month, now.day + 3);
    await db.insert('teacher_live_classes', {
      'id': 'live-demo-class',
      'teacher_id': 'TCH-DEMO-001',
      'batch_id': 'math-morning',
      'title': 'Algebra practice session',
      'session_date': date.toIso8601String(),
      'start_time': '17:00',
      'end_time': '18:00',
      'join_url': '',
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
  }

  Future<void> _seedDemoExtensions(Database db) async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    for (final (id, title, dueInDays) in [
      ('demo-assignment-linear-equations', 'Linear equations practice set', 2),
      (
        'demo-assignment-coordinate-geometry',
        'Coordinate geometry worksheet',
        5,
      ),
    ]) {
      await db.insert('student_assignments', {
        'id': id,
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'title': title,
        'due_at': today
            .add(Duration(days: dueInDays))
            .add(const Duration(hours: 18))
            .toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    for (final (id, name, format, subject, chapter, topic, size, daysAgo) in [
      (
        'demo-material-linear-equations',
        'Linear Equations Formula Guide',
        'PDF',
        'Algebra',
        'Linear equations',
        'Formula recap',
        248000,
        2,
      ),
      (
        'demo-material-coordinate-geometry',
        'Coordinate Geometry Practice Sheet',
        'Worksheet',
        'Geometry',
        'Coordinate geometry',
        'Distance and midpoint',
        176000,
        1,
      ),
    ]) {
      await db.insert('student_materials', {
        'id': id,
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'name': name,
        'format': format,
        'subject': subject,
        'chapter': chapter,
        'topic': topic,
        'size_bytes': size,
        'uploaded_at': today
            .subtract(Duration(days: daysAgo))
            .toIso8601String(),
        'is_published': 1,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    await db.insert('student_live_classes', {
      'id': 'student-live-algebra',
      'student_id': 'STU-DEMO-001',
      'batch_id': 'STU-DEMO-BATCH',
      'course_id': 'MTH-101',
      'title': 'Algebra doubt-clearing session',
      'session_date': today.add(const Duration(days: 3)).toIso8601String(),
      'start_time': '16:00',
      'end_time': '17:00',
      'join_url': '',
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    await db.insert('teacher_assignments', {
      'id': 'teacher-demo-assignment-linear',
      'teacher_id': 'TCH-DEMO-001',
      'batch_id': 'math-morning',
      'title': 'Linear equations practice set',
      'due_at': today.add(const Duration(days: 4)).toIso8601String(),
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    for (final (id, title, message) in [
      (
        'student-demo-notice-1',
        'New practice worksheet',
        'A Linear Equations Formula Guide is available in Notes & Downloads.',
      ),
      (
        'teacher-demo-notice-1',
        'Assigned session reminder',
        'Your next Mathematics session is scheduled for the Morning batch.',
      ),
    ]) {
      await db.insert('notifications', {
        'id': id,
        'recipient_role': id.startsWith('student') ? 'student' : 'teacher',
        'recipient_id': id.startsWith('student')
            ? 'STU-DEMO-001'
            : 'TCH-DEMO-001',
        'title': title,
        'message': message,
        'created_at': today.toIso8601String(),
        'is_read': 0,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
  }
}
