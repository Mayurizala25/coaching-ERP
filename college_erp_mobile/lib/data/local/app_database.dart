import 'package:sqflite/sqflite.dart';

class AppDatabase {
  AppDatabase({DatabaseFactory? factory, String? databasePath})
    : _factory = factory ?? databaseFactory,
      _databasePath = databasePath;

  static const databaseName = 'coaching_erp_mobile.db';
  static const databaseVersion = 13;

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
    await _createTeacherSelfAttendanceSchema(db);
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
    if (oldVersion >= 3 && oldVersion < 9) {
      await _addColumnIfMissing(db, 'student_materials', 'file_path');
    }
    if (oldVersion >= 5 && oldVersion < 9) {
      await _addColumnIfMissing(db, 'teacher_academic_materials', 'file_path');
    }
    if (oldVersion < 10) {
      for (final (table, column) in [
        ('students', 'phone'),
        ('students', 'guardian_name'),
        ('students', 'date_of_birth'),
        ('students', 'address'),
        ('teachers', 'phone'),
        ('teachers', 'employee_id'),
        ('teachers', 'employment_type'),
        ('teachers', 'joining_date'),
        ('teachers', 'specialization'),
        ('teachers', 'biography'),
      ]) {
        await _addColumnIfMissing(db, table, column);
      }
    }
    if (oldVersion < 11) {
      await _createTeacherSelfAttendanceSchema(db);
    }
    if (oldVersion < 12) {
      await _seedDemoData(db);
    }
    if (oldVersion < 13) {
      await _addColumnIfMissing(db, 'teacher_assignments', 'file_path');
      await _addColumnIfMissing(db, 'student_assignments', 'file_path');
      await _addColumnIfMissing(
        db,
        'student_assignments',
        'teacher_assignment_id',
      );
      await db.execute('''
        CREATE TABLE IF NOT EXISTS student_assignment_submissions (
          assignment_id TEXT NOT NULL,
          student_id TEXT NOT NULL,
          file_path TEXT NOT NULL,
          submitted_at TEXT NOT NULL,
          PRIMARY KEY (assignment_id, student_id)
        )
      ''');
    }
  }

  Future<void> _createTeacherSelfAttendanceSchema(Database db) async {
    await db.execute('''
      CREATE TABLE IF NOT EXISTS teacher_self_attendance (
        teacher_id TEXT NOT NULL,
        attendance_date TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('present', 'absent')),
        marked_at TEXT NOT NULL,
        PRIMARY KEY (teacher_id, attendance_date)
      )
    ''');
  }

  Future<void> _addColumnIfMissing(
    Database db,
    String table,
    String column,
  ) async {
    final columns = await db.rawQuery('PRAGMA table_info($table)');
    if (!columns.any((item) => item['name'] == column)) {
      await db.execute('ALTER TABLE $table ADD COLUMN $column TEXT');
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
        phone TEXT,
        guardian_name TEXT,
        date_of_birth TEXT,
        address TEXT,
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
        phone TEXT,
        employee_id TEXT,
        employment_type TEXT,
        joining_date TEXT,
        specialization TEXT,
        biography TEXT,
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
        due_at TEXT,
        file_path TEXT,
        teacher_assignment_id TEXT
      )
    ''');
    await db.execute('''
      CREATE TABLE student_assignment_submissions (
        assignment_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        file_path TEXT NOT NULL,
        submitted_at TEXT NOT NULL,
        PRIMARY KEY (assignment_id, student_id)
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
        is_published INTEGER NOT NULL DEFAULT 0,
        file_path TEXT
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
        is_published INTEGER NOT NULL DEFAULT 0,
        file_path TEXT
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
        due_at TEXT NOT NULL,
        file_path TEXT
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
    await _seedTeacherSelfAttendance(db);
  }

  Future<void> _seedPeopleData(Database db) async {
    const now = '2026-12-16T00:00:00.000';
    await db.insert('students', {
      'id': 'STU-DEMO-001',
      'name': 'Aarav Sharma',
      'email': 'student@gmail.com',
      'course_id': 'MTH-101',
      'batch_id': 'STU-DEMO-BATCH',
      'status': 'active',
      'phone': '+91 98765 43210',
      'guardian_name': 'Neha Sharma',
      'date_of_birth': '2008-09-18',
      'address': '18, Green Park, Pune, Maharashtra 411001',
      'created_at': now,
      'updated_at': now,
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    await db.insert('teachers', {
      'id': 'TCH-DEMO-001',
      'name': 'Teacher Demo',
      'email': 'teacher@gmail.com',
      'assigned_batch_ids': 'math-morning',
      'status': 'active',
      'phone': '+91 98765 43211',
      'employee_id': 'EMP-TCH-001',
      'employment_type': 'Full-time',
      'joining_date': '2024-06-03',
      'specialization': 'Mathematics',
      'biography':
          'Mathematics educator for foundation and senior secondary learners.',
      'created_at': now,
      'updated_at': now,
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    await db.rawUpdate(
      "UPDATE students SET name = ?, phone = ?, guardian_name = ?, date_of_birth = ?, address = ?, course_id = ?, batch_id = ? WHERE id = ?",
      [
        'Aarav Sharma',
        '+91 98765 43210',
        'Neha Sharma',
        '2008-09-18',
        '18, Green Park, Pune, Maharashtra 411001',
        'MTH-101',
        'STU-DEMO-BATCH',
        'STU-DEMO-001',
      ],
    );
    await db.rawUpdate(
      "UPDATE teachers SET phone = COALESCE(phone, ?), employee_id = COALESCE(employee_id, ?), employment_type = COALESCE(employment_type, ?), joining_date = COALESCE(joining_date, ?), specialization = COALESCE(specialization, ?), biography = COALESCE(biography, ?) WHERE id = ?",
      [
        '+91 98765 43211',
        'EMP-TCH-001',
        'Full-time',
        '2024-06-03',
        'Mathematics',
        'Mathematics educator for foundation and senior secondary learners.',
        'TCH-DEMO-001',
      ],
    );
  }

  Future<void> _seedLearningData(Database db) async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    const courses = [
      ('MTH-101', 'Mathematics', 'CBSE Class 12 Science'),
      ('PHY-101', 'Physics', 'CBSE Class 12 Science'),
      ('CHM-101', 'Chemistry', 'CBSE Class 12 Science'),
      ('BIO-101', 'Biology', 'CBSE Class 12 Science'),
      ('ENG-101', 'English Core', 'CBSE Class 12 Science'),
    ];
    for (final course in courses) {
      await db.insert('courses', {
        'id': course.$1,
        'name': course.$2,
        'code': course.$1,
        'category': course.$3,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
      await db.rawUpdate(
        'UPDATE courses SET name = ?, code = ?, category = ? WHERE id = ?',
        [course.$2, course.$1, course.$3, course.$1],
      );
    }
    for (var index = 0; index < courses.length; index++) {
      await db.insert('batches', {
        'id': index == 0 ? 'STU-DEMO-BATCH' : 'STU-DEMO-BATCH-${index + 1}',
        'student_id': 'STU-DEMO-001',
        'teacher_id': null,
        'course_id': courses[index].$1,
        'name': index == 0
            ? 'Science Batch — S12A'
            : 'Science Subject ${index + 1}',
        'code': 'CBSE12-S12A-${(index + 1).toString().padLeft(3, '0')}',
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
      await db.insert('batches', {
        'id': index == 0 ? 'math-morning' : 'teacher-batch-${index + 1}',
        'student_id': null,
        'teacher_id': 'TCH-DEMO-001',
        'course_id': courses[index].$1,
        'name': index == 0 ? 'Morning batch' : 'Teacher Batch ${index + 1}',
        'code': 'TCH-DEMO-${(index + 1).toString().padLeft(3, '0')}',
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
      await db.rawUpdate(
        'UPDATE batches SET course_id = ?, name = ?, code = ? WHERE id = ?',
        [
          courses[index].$1,
          index == 0 ? 'Science Batch — S12A' : 'Science Subject ${index + 1}',
          'CBSE12-S12A-${(index + 1).toString().padLeft(3, '0')}',
          index == 0 ? 'STU-DEMO-BATCH' : 'STU-DEMO-BATCH-${index + 1}',
        ],
      );
    }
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
      (5, 'Fractions and decimals', -6, '09:30'),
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
    for (var index = 6; index <= 8; index++) {
      final date = today.add(Duration(days: index - 4));
      final startsAt = DateTime(
        date.year,
        date.month,
        date.day,
        10 + (index - 6),
        0,
      );
      await db.insert('student_sessions', {
        'id': 'student-demo-session-$index',
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'subject': [
          'Coordinate geometry',
          'Statistics',
          'Trigonometry',
        ][index - 6],
        'teacher': 'Teacher Demo',
        'starts_at': startsAt.toIso8601String(),
        'ends_at': startsAt.add(const Duration(hours: 1)).toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    for (final (index, subject, daysAgo, status) in [
      (9, 'Ratios and proportions', 8, 'present'),
      (10, 'Multi-step word problems', 10, 'absent'),
    ]) {
      final date = today.subtract(Duration(days: daysAgo));
      final startsAt = DateTime(date.year, date.month, date.day, 10, 0);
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
        'status': status,
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    for (final (id, subject, teacher) in [
      (
        'student-demo-session-1',
        'Electrostatics — Gauss’s law',
        'Dr. Rohan Mehta',
      ),
      (
        'student-demo-session-2',
        'Organic chemistry — hydrocarbons',
        'Ms. Kavita Rao',
      ),
      (
        'student-demo-session-3',
        'Calculus — definite integrals',
        'Mr. Vikram Singh',
      ),
      ('student-demo-session-4', 'Cell biology — genetics', 'Dr. Priya Nair'),
      (
        'student-demo-session-5',
        'English — reading comprehension',
        'Ms. Anjali Deshmukh',
      ),
      (
        'student-demo-session-6',
        'Physics numericals — current electricity',
        'Dr. Rohan Mehta',
      ),
      ('student-demo-session-7', 'Chemical bonding', 'Ms. Kavita Rao'),
      (
        'student-demo-session-8',
        'Mathematics — probability',
        'Mr. Vikram Singh',
      ),
      (
        'student-demo-session-9',
        'Biology — human reproduction',
        'Dr. Priya Nair',
      ),
      (
        'student-demo-session-10',
        'English — writing skills',
        'Ms. Anjali Deshmukh',
      ),
    ]) {
      await db.rawUpdate(
        'UPDATE student_sessions SET subject = ?, teacher = ?, batch_id = ? WHERE id = ?',
        [subject, teacher, 'STU-DEMO-BATCH', id],
      );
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
    for (var index = 3; index <= 5; index++) {
      await db.insert('fee_records', {
        'id': 'student-fee-demo-$index',
        'student_id': 'STU-DEMO-001',
        'description': 'Term ${index - 1} fee installment',
        'amount': 1200,
        'paid_amount': index == 5 ? 0 : 1200,
        'created_at': today
            .subtract(Duration(days: 20 - index * 2))
            .toIso8601String(),
        'paid_at': index == 5
            ? null
            : today.subtract(Duration(days: 18 - index * 2)).toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    await db.rawUpdate(
      "UPDATE fee_records SET description = 'Admission & registration (Demo)', amount = 12000, paid_amount = 12000, paid_at = '2026-04-05T00:00:00.000' WHERE id = '1a53b1f8-a31b-4e56-80dc-bd59ed01a6e2'",
    );
    await db.rawUpdate(
      "UPDATE fee_records SET description = 'Term II tuition (Demo)', amount = 12000, paid_amount = 12000, paid_at = '2026-07-12T00:00:00.000' WHERE id = '7c91d4a0-6568-47d7-bb7f-dfdc37768e82'",
    );
    for (final (id, description, paid) in [
      ('student-fee-demo-3', 'Term III tuition (Demo)', 12000),
      ('student-fee-demo-4', 'Term IV tuition (Demo)', 12000),
      ('student-fee-demo-5', 'Final term tuition (Demo)', 0),
    ]) {
      await db.rawUpdate(
        'UPDATE fee_records SET description = ?, amount = 12000, paid_amount = ? WHERE id = ?',
        [description, paid, id],
      );
    }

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
      ('attendance-review', 'Chapter review', 4),
      ('attendance-workshop', 'Problem-solving workshop', 6),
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
    for (var moduleNumber = 1; moduleNumber <= 5; moduleNumber++) {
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
    for (var index = 0; index < 5; index++) {
      final date = DateTime(now.year, now.month, now.day + 3 + index * 2);
      await db.insert('teacher_live_classes', {
        'id': index == 0 ? 'live-demo-class' : 'live-demo-class-${index + 1}',
        'teacher_id': 'TCH-DEMO-001',
        'batch_id': 'math-morning',
        'title': [
          'Algebra practice session',
          'Geometry doubt clearing',
          'Functions and graphs',
          'Exam revision session',
          'Weekly practice workshop',
        ][index],
        'session_date': date.toIso8601String(),
        'start_time': '17:00',
        'end_time': '18:00',
        'join_url': '',
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
  }

  Future<void> _seedTeacherSelfAttendance(Database db) async {
    final today = DateTime.now();
    for (var daysAgo = 1; daysAgo <= 5; daysAgo++) {
      final date = DateTime(today.year, today.month, today.day - daysAgo);
      final dateKey =
          '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
      await db.insert('teacher_self_attendance', {
        'teacher_id': 'TCH-DEMO-001',
        'attendance_date': dateKey,
        'status': daysAgo == 3 ? 'absent' : 'present',
        'marked_at': DateTime(
          date.year,
          date.month,
          date.day,
          8,
          30,
        ).toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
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
      ('demo-assignment-fractions', 'Fractions and decimals revision', 7),
      ('demo-assignment-statistics', 'Statistics data task', 9),
      ('demo-assignment-trigonometry', 'Trigonometry basics quiz', 12),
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
    for (final (id, title) in [
      (
        'demo-assignment-linear-equations',
        'Physics — Electrostatics problem set',
      ),
      (
        'demo-assignment-coordinate-geometry',
        'Chemistry — Hydrocarbon worksheet',
      ),
      (
        'demo-assignment-fractions',
        'Mathematics — Integral practice set',
      ),
      ('demo-assignment-statistics', 'Biology — Genetics data task'),
      ('demo-assignment-trigonometry', 'English — comprehension quiz'),
    ]) {
      await db.rawUpdate(
        'UPDATE student_assignments SET title = ?, file_path = ? WHERE id = ?',
        [
          title,
          switch (id) {
            'demo-assignment-linear-equations' =>
              'assets/resources/algebra-basics-notes.pdf',
            'demo-assignment-coordinate-geometry' =>
              'assets/resources/quadratic-equations-dpp.pdf',
            'demo-assignment-fractions' =>
              'assets/resources/fractions-decimals-worksheet.pdf',
            _ => 'assets/resources/algebra-basics-notes.pdf',
          },
          id,
        ],
      );
    }
    for (final (id, name, format, subject, chapter, topic, size, daysAgo) in [
      (
        'demo-material-linear-equations',
        'Electrostatics Formula Guide',
        'PDF',
        'Physics',
        'Electrostatics',
        'Gauss’s law recap',
        248000,
        2,
      ),
      (
        'demo-material-coordinate-geometry',
        'Hydrocarbon Reaction Worksheet',
        'Worksheet',
        'Chemistry',
        'Hydrocarbons',
        'Substitution reactions',
        176000,
        1,
      ),
      (
        'demo-material-statistics',
        'Genetics Summary Notes',
        'PDF',
        'Biology',
        'Principles of inheritance',
        'Mendelian genetics',
        210000,
        3,
      ),
      (
        'demo-material-trigonometry',
        'Calculus Formula Sheet',
        'PDF',
        'Mathematics',
        'Integrals',
        'Standard integrals',
        195000,
        4,
      ),
      (
        'demo-material-fractions',
        'English Comprehension Worksheet',
        'Worksheet',
        'English Core',
        'Reading comprehension',
        'Inference practice',
        160000,
        5,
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
        'file_path': switch (id) {
          'demo-material-linear-equations' =>
            'assets/resources/algebra-basics-notes.pdf',
          'demo-material-coordinate-geometry' =>
            'assets/resources/quadratic-equations-dpp.pdf',
          'demo-material-fractions' =>
            'assets/resources/fractions-decimals-worksheet.pdf',
          _ => null,
        },
      }, conflictAlgorithm: ConflictAlgorithm.replace);
    }
    await db.insert('student_materials', {
      'id': 'demo-material-prototyping-video',
      'student_id': 'STU-DEMO-001',
      'batch_id': 'STU-DEMO-BATCH',
      'name': 'Figma Advanced Prototyping',
      'format': 'YouTube',
      'subject': 'UI/UX Design',
      'chapter': 'Advanced prototyping',
      'topic': 'Micro-interactions',
      'size_bytes': 11800000,
      'uploaded_at': today.toIso8601String(),
      'is_published': 1,
      'file_path':
          'https://www.youtube.com/watch?v=FTFaQWZBqQ8',
    }, conflictAlgorithm: ConflictAlgorithm.replace);
    await db.insert('student_materials', {
      'id': 'demo-material-ncert-physics',
      'student_id': 'STU-DEMO-001',
      'batch_id': 'STU-DEMO-BATCH',
      'name': 'NCERT Physics Class 12 Textbook',
      'format': 'External Link',
      'subject': 'Physics',
      'chapter': 'Current electricity',
      'topic': 'Official textbook',
      'size_bytes': null,
      'uploaded_at': today.subtract(const Duration(days: 1)).toIso8601String(),
      'is_published': 1,
      'file_path': 'https://ncert.nic.in/textbook.php?leph1=0-8',
    }, conflictAlgorithm: ConflictAlgorithm.replace);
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
    await db.rawUpdate(
      "UPDATE student_live_classes SET title = 'Physics — Electrostatics doubt clearing (Demo)', course_id = 'PHY-101' WHERE id = 'student-live-algebra'",
    );
    for (var index = 2; index <= 5; index++) {
      await db.insert('student_live_classes', {
        'id': 'student-live-demo-$index',
        'student_id': 'STU-DEMO-001',
        'batch_id': 'STU-DEMO-BATCH',
        'course_id': 'MTH-101',
        'title': [
          'Geometry revision',
          'Statistics workshop',
          'Trigonometry doubt clearing',
          'Weekly problem-solving',
        ][index - 2],
        'session_date': today.add(Duration(days: index + 2)).toIso8601String(),
        'start_time': '${15 + index}:00',
        'end_time': '${16 + index}:00',
        'join_url': '',
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
    for (final (id, title, course) in [
      ('student-live-demo-2', 'Chemistry — Organic revision (Demo)', 'CHM-101'),
      (
        'student-live-demo-3',
        'Mathematics — Calculus workshop (Demo)',
        'MTH-101',
      ),
      (
        'student-live-demo-4',
        'Biology — Genetics doubt clearing (Demo)',
        'BIO-101',
      ),
      (
        'student-live-demo-5',
        'English — Writing skills clinic (Demo)',
        'ENG-101',
      ),
    ]) {
      await db.rawUpdate(
        'UPDATE student_live_classes SET title = ?, course_id = ? WHERE id = ?',
        [title, course, id],
      );
    }
    await db.insert('teacher_assignments', {
      'id': 'teacher-demo-assignment-linear',
      'teacher_id': 'TCH-DEMO-001',
      'batch_id': 'math-morning',
      'title': 'Linear equations practice set',
      'due_at': today.add(const Duration(days: 4)).toIso8601String(),
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    for (var index = 2; index <= 5; index++) {
      await db.insert('teacher_assignments', {
        'id': 'teacher-demo-assignment-$index',
        'teacher_id': 'TCH-DEMO-001',
        'batch_id': 'math-morning',
        'title': [
          'Practice worksheet',
          'Concept revision',
          'Mock assessment',
          'Chapter recap',
        ][index - 2],
        'due_at': today.add(Duration(days: 4 + index * 2)).toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.ignore);
    }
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
      (
        'student-demo-notice-2',
        'Upcoming live class',
        'A Geometry revision session is scheduled this week.',
      ),
      (
        'student-demo-notice-3',
        'Assignment due soon',
        'Submit the fractions revision task before the deadline.',
      ),
      (
        'student-demo-notice-4',
        'Attendance updated',
        'A recent attendance record is available.',
      ),
      (
        'student-demo-notice-5',
        'New study material',
        'Statistics summary notes are ready to review.',
      ),
      (
        'teacher-demo-notice-2',
        'Course content published',
        'New reference modules are available.',
      ),
      (
        'teacher-demo-notice-3',
        'Attendance pending',
        'Review pending session attendance.',
      ),
      (
        'teacher-demo-notice-4',
        'Assignment due',
        'One assigned-batch task is due soon.',
      ),
      (
        'teacher-demo-notice-5',
        'Live class reminder',
        'A scheduled live class starts this week.',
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
