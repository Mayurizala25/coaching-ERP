import 'package:flutter/material.dart';
import 'package:sqflite/sqflite.dart';

import '../app_database.dart';
import '../models/learning_models.dart';

class LearningRepository {
  const LearningRepository(this.database);

  final AppDatabase database;

  Future<List<LocalCourse>> getStudentCourses(String studentId) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT DISTINCT c.* FROM courses c
      JOIN batches b ON b.course_id = c.id
      WHERE b.student_id = ?
      ORDER BY c.name
      ''',
      [studentId],
    );
    return rows.map(LocalCourse.fromMap).toList();
  }

  Future<List<LocalBatch>> getStudentBatches(String studentId) async {
    final db = await database.database;
    final rows = await db.query(
      'batches',
      where: 'student_id = ?',
      whereArgs: [studentId],
      orderBy: 'name',
    );
    return rows.map(LocalBatch.fromMap).toList();
  }

  Future<List<LocalClassSession>> getStudentSessions(String studentId) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT s.*, b.name AS batch_name, c.name AS course_name
      FROM student_sessions s
      JOIN batches b ON b.id = s.batch_id
      JOIN courses c ON c.id = b.course_id
      WHERE s.student_id = ?
      ORDER BY s.starts_at
      ''',
      [studentId],
    );
    return rows.map(LocalClassSession.fromMap).toList();
  }

  Future<List<LocalAttendanceRecord>> getStudentAttendance(
    String studentId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT a.id, a.session_id, a.status, s.subject, c.name AS course_name,
             b.name AS batch_name,
             s.starts_at AS marked_at
      FROM student_attendance a
      JOIN student_sessions s ON s.id = a.session_id
      JOIN batches b ON b.id = s.batch_id
      JOIN courses c ON c.id = b.course_id
      WHERE a.student_id = ?
      ORDER BY s.starts_at DESC
      ''',
      [studentId],
    );
    return rows.map(LocalAttendanceRecord.fromMap).toList();
  }

  Future<List<LocalFeeRecord>> getStudentFees(String studentId) async {
    final db = await database.database;
    final rows = await db.query(
      'fee_records',
      where: 'student_id = ?',
      whereArgs: [studentId],
      orderBy: 'created_at DESC',
    );
    return rows.map(LocalFeeRecord.fromMap).toList();
  }

  Future<List<LocalStudentAssignment>> getStudentAssignments(
    String studentId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT a.*, c.name AS course_name, b.name AS batch_name
             , s.file_path AS submission_path, s.submitted_at
      FROM student_assignments a
      JOIN batches b ON b.id = a.batch_id AND b.student_id = a.student_id
      JOIN courses c ON c.id = b.course_id
      LEFT JOIN student_assignment_submissions s
        ON s.assignment_id = COALESCE(a.teacher_assignment_id, a.id)
        AND s.student_id = a.student_id
      WHERE a.student_id = ?
      ORDER BY a.due_at, a.title
      ''',
      [studentId],
    );
    return rows.map(LocalStudentAssignment.fromMap).toList();
  }

  Future<List<LocalTeacherAssignment>> getTeacherAssignments(
    String teacherId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT a.id, a.title, a.due_at, a.file_path, b.id AS batch_id, b.name AS batch_name,
             c.id AS course_id, c.name AS course_name
      FROM teacher_assignments a
      JOIN batches b ON b.id = a.batch_id AND b.teacher_id = a.teacher_id
      JOIN courses c ON c.id = b.course_id
      WHERE a.teacher_id = ?
      ORDER BY a.due_at, a.title
      ''',
      [teacherId],
    );
    return rows
        .map(
          (row) => LocalTeacherAssignment(
            id: row['id']! as String,
            title: row['title']! as String,
            dueAt: DateTime.parse(row['due_at']! as String),
            filePath: row['file_path'] as String?,
            batchId: row['batch_id']! as String,
            batchName: row['batch_name']! as String,
            courseId: row['course_id']! as String,
            courseName: row['course_name']! as String,
          ),
        )
        .toList();
  }

  Future<void> createTeacherAssignment({
    required String teacherId,
    required String batchId,
    required String title,
    required DateTime dueAt,
    required String filePath,
  }) async {
    final db = await database.database;
    final batch = await db.query(
      'batches',
      columns: ['id', 'course_id'],
      where: 'id = ? AND teacher_id = ?',
      whereArgs: [batchId, teacherId],
      limit: 1,
    );
    if (batch.isEmpty) {
      throw ArgumentError('Choose one of your assigned batches.');
    }
    final nowId = DateTime.now().microsecondsSinceEpoch.toString();
    final assignmentId = 'assignment-$nowId';
    final enrolled = await db.query(
      'batches',
      columns: ['id', 'student_id'],
      where: 'course_id = ? AND student_id IS NOT NULL',
      whereArgs: [batch.first['course_id']],
    );
    await db.transaction((txn) async {
      await txn.insert('teacher_assignments', {
        'id': assignmentId,
        'teacher_id': teacherId,
        'batch_id': batchId,
        'title': title.trim(),
        'due_at': dueAt.toIso8601String(),
        'file_path': filePath,
      });
      for (final row in enrolled) {
        await txn.insert('student_assignments', {
          'id': '$assignmentId:${row['student_id']}',
          'student_id': row['student_id'],
          'batch_id': row['id'],
          'title': title.trim(),
          'due_at': dueAt.toIso8601String(),
          'file_path': filePath,
          'teacher_assignment_id': assignmentId,
        });
      }
    });
  }

  Future<void> submitStudentAssignment({
    required String studentId,
    required String assignmentId,
    required String filePath,
  }) async {
    final db = await database.database;
    final enrollment = await db.query(
      'student_assignments',
      columns: ['id', 'teacher_assignment_id'],
      where: '(id = ? OR teacher_assignment_id = ?) AND student_id = ?',
      whereArgs: [assignmentId, assignmentId, studentId],
      limit: 1,
    );
    if (enrollment.isEmpty) {
      throw ArgumentError('This assignment is not linked to your account.');
    }
    final linkedAssignmentId =
        enrollment.first['teacher_assignment_id'] as String? ?? assignmentId;
    await db.insert(
      'student_assignment_submissions',
      {
        'assignment_id': linkedAssignmentId,
        'student_id': studentId,
        'file_path': filePath,
        'submitted_at': DateTime.now().toIso8601String(),
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<void> publishTeacherNote({
    required String teacherId,
    required String batchId,
    required String name,
    required String filePath,
  }) async {
    final db = await database.database;
    final assigned = await db.query(
      'batches',
      columns: ['course_id'],
      where: 'id = ? AND teacher_id = ?',
      whereArgs: [batchId, teacherId],
    );
    if (assigned.isEmpty) {
      throw ArgumentError('Choose one of your assigned batches.');
    }
    final rows = await db.query(
      'batches',
      columns: ['id', 'student_id'],
      where: 'course_id = ? AND student_id IS NOT NULL',
      whereArgs: [assigned.first['course_id']],
    );
    final id = DateTime.now().microsecondsSinceEpoch.toString();
    final moduleId = 'teacher-note-module-$id';
    await db.transaction((txn) async {
      await txn.insert('teacher_content_modules', {
        'id': moduleId,
        'teacher_id': teacherId,
        'batch_id': batchId,
        'title': 'Notes · $name',
        'is_published': 1,
      });
      await txn.insert('teacher_academic_materials', {
        'id': 'teacher-note-$id',
        'teacher_id': teacherId,
        'batch_id': batchId,
        'module_id': moduleId,
        'name': name,
        'type': 'PDF notes',
        'is_published': 1,
        'file_path': filePath,
      });
      for (final row in rows) {
        final studentId = row['student_id'] as String?;
        if (studentId == null) continue;
        await txn.insert('student_materials', {
          'id': 'student-note-$id:$studentId',
          'student_id': studentId,
          'batch_id': row['id'],
          'name': name,
          'format': 'PDF',
          'uploaded_at': DateTime.now().toIso8601String(),
          'is_published': 1,
          'file_path': filePath,
        });
      }
    });
  }

  Future<List<Map<String, Object?>>> getTeacherSubmissions({
    required String teacherId,
    required String assignmentId,
  }) async {
    final db = await database.database;
    return db.rawQuery('''
      SELECT s.student_id, s.file_path, s.submitted_at
      FROM student_assignment_submissions s
      JOIN teacher_assignments a ON a.id = s.assignment_id
      JOIN batches b ON b.id = a.batch_id AND b.teacher_id = a.teacher_id
      WHERE a.teacher_id = ? AND a.id = ?
      ORDER BY s.submitted_at DESC
    ''', [teacherId, assignmentId]);
  }

  Future<List<LocalStudentMaterial>> getStudentMaterials(
    String studentId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT m.*, c.name AS course_name, b.name AS batch_name
      FROM student_materials m
      JOIN batches b ON b.id = m.batch_id AND b.student_id = m.student_id
      JOIN courses c ON c.id = b.course_id
      WHERE m.student_id = ? AND m.is_published = 1
      ORDER BY m.uploaded_at DESC, m.name
      ''',
      [studentId],
    );
    return rows.map(LocalStudentMaterial.fromMap).toList();
  }

  Future<List<LocalStudentLiveClass>> getStudentLiveClasses(
    String studentId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT l.*, c.name AS course_name, b.name AS batch_name
      FROM student_live_classes l
      JOIN batches b ON b.id = l.batch_id AND b.student_id = l.student_id
      JOIN courses c ON c.id = l.course_id
      WHERE l.student_id = ?
      ORDER BY l.session_date, l.start_time
      ''',
      [studentId],
    );
    return rows.map((row) {
      final date = DateTime.parse(row['session_date'] as String);
      return LocalStudentLiveClass(
        id: row['id'] as String,
        courseId: row['course_id'] as String,
        courseName: row['course_name'] as String,
        batchId: row['batch_id'] as String,
        batchName: row['batch_name'] as String,
        title: row['title'] as String,
        date: DateUtils.dateOnly(date),
        startTime: row['start_time'] as String,
        endTime: row['end_time'] as String,
        joinUrl: row['join_url'] as String? ?? '',
      );
    }).toList();
  }

  Future<List<LocalTeacherRosterLearner>> getTeacherRoster(
    String teacherId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT r.id, r.display_name, c.name AS course_name, b.name AS batch_name
      FROM teacher_roster r
      JOIN batches b ON b.id = r.batch_id AND b.teacher_id = r.teacher_id
      JOIN courses c ON c.id = b.course_id
      WHERE r.teacher_id = ?
      ORDER BY b.name, r.display_name
      ''',
      [teacherId],
    );
    return rows.map(LocalTeacherRosterLearner.fromMap).toList();
  }

  Future<LocalTeacherAcademicData> getTeacherAcademicData(
    String teacherId,
  ) async {
    final db = await database.database;
    final batchRows = await db.rawQuery(
      '''
      SELECT b.id AS batch_id, b.name AS batch_name, b.code AS batch_code,
             c.id AS course_id, c.name AS course_name, c.code AS course_code,
             c.category AS course_category
      FROM batches b
      JOIN courses c ON c.id = b.course_id
      WHERE b.teacher_id = ?
      ORDER BY c.name, b.name
      ''',
      [teacherId],
    );

    final batchesByCourse = <String, List<LocalTeacherAcademicBatch>>{};
    for (final row in batchRows) {
      batchesByCourse
          .putIfAbsent(row['course_id']! as String, () => [])
          .add(
            LocalTeacherAcademicBatch(
              id: row['batch_id']! as String,
              name: row['batch_name']! as String,
              code: row['batch_code']! as String,
            ),
          );
    }
    final courses = <LocalTeacherAcademicCourse>[
      for (final row in batchRows)
        if (batchesByCourse[row['course_id']! as String]!.first.id ==
            row['batch_id'])
          LocalTeacherAcademicCourse(
            id: row['course_id']! as String,
            name: row['course_name']! as String,
            code: row['course_code']! as String,
            category: row['course_category']! as String,
            batches: List.unmodifiable(
              batchesByCourse[row['course_id']! as String]!,
            ),
          ),
    ];

    final moduleRows = await db.rawQuery(
      '''
      SELECT m.id, m.title, m.batch_id, b.name AS batch_name,
             c.name AS course_name
      FROM teacher_content_modules m
      JOIN batches b ON b.id = m.batch_id AND b.teacher_id = m.teacher_id
      JOIN courses c ON c.id = b.course_id
      WHERE m.teacher_id = ? AND m.is_published = 1
      ORDER BY c.name, b.name, m.title
      ''',
      [teacherId],
    );
    final lessonRows = await db.rawQuery(
      '''
      SELECT l.id, l.module_id, l.title, l.duration_minutes, l.resource_count
      FROM teacher_content_lessons l
      JOIN teacher_content_modules m
        ON m.id = l.module_id AND m.teacher_id = ?
      JOIN batches b ON b.id = m.batch_id AND b.teacher_id = m.teacher_id
      WHERE m.teacher_id = ? AND m.is_published = 1 AND l.is_published = 1
      ORDER BY l.title
      ''',
      [teacherId, teacherId],
    );
    final lessonsByModule = <String, List<LocalTeacherContentLesson>>{};
    for (final row in lessonRows) {
      lessonsByModule
          .putIfAbsent(row['module_id']! as String, () => [])
          .add(
            LocalTeacherContentLesson(
              id: row['id']! as String,
              title: row['title']! as String,
              durationMinutes: row['duration_minutes']! as int,
              resourceCount: row['resource_count']! as int,
            ),
          );
    }
    final modules = moduleRows
        .map(
          (row) => LocalTeacherContentModule(
            id: row['id']! as String,
            title: row['title']! as String,
            courseName: row['course_name']! as String,
            batchId: row['batch_id']! as String,
            batchName: row['batch_name']! as String,
            lessons: List.unmodifiable(
              lessonsByModule[row['id']! as String] ?? const [],
            ),
          ),
        )
        .toList();

    final materialRows = await db.rawQuery(
      '''
      SELECT r.id, r.name, r.type, r.batch_id, r.file_path, m.title AS module_title,
             c.name AS course_name, b.name AS batch_name
      FROM teacher_academic_materials r
      JOIN teacher_content_modules m
        ON m.id = r.module_id AND m.teacher_id = r.teacher_id
      JOIN batches b ON b.id = r.batch_id AND b.teacher_id = r.teacher_id
      JOIN courses c ON c.id = b.course_id
      WHERE r.teacher_id = ? AND r.is_published = 1 AND m.is_published = 1
      ORDER BY c.name, b.name, r.name
      ''',
      [teacherId],
    );
    final materials = materialRows
        .map(
          (row) => LocalTeacherAcademicMaterial(
            id: row['id']! as String,
            name: row['name']! as String,
            type: row['type']! as String,
            moduleTitle: row['module_title']! as String,
            courseName: row['course_name']! as String,
            batchId: row['batch_id']! as String,
            batchName: row['batch_name']! as String,
            filePath: row['file_path'] as String?,
          ),
        )
        .toList();

    return LocalTeacherAcademicData(
      courses: List.unmodifiable(courses),
      modules: List.unmodifiable(modules),
      materials: List.unmodifiable(materials),
    );
  }

  Future<Map<String, Map<String, String>>> getTeacherAttendance(
    String teacherId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT a.session_id, a.learner_id, a.status
      FROM teacher_attendance a
      JOIN teacher_sessions s ON s.id = a.session_id
      JOIN batches b ON b.id = s.batch_id AND b.teacher_id = s.teacher_id
      JOIN teacher_learners l
        ON l.id = a.learner_id
        AND l.teacher_id = s.teacher_id
        AND l.batch_id = s.batch_id
      WHERE s.teacher_id = ?
      ''',
      [teacherId],
    );
    final attendance = <String, Map<String, String>>{};
    for (final row in rows) {
      attendance.putIfAbsent(
        row['session_id']! as String,
        () => {},
      )[row['learner_id']! as String] = row['status']! as String;
    }
    return attendance;
  }

  Future<LocalTeacherOperationsData> getTeacherOperationsData(
    String teacherId,
  ) async {
    final db = await database.database;
    final batchRows = await db.rawQuery(
      '''
      SELECT b.id, b.course_id, b.name, b.code, c.name AS course_name
      FROM batches b
      JOIN courses c ON c.id = b.course_id
      WHERE b.teacher_id = ?
      ORDER BY c.name, b.name
      ''',
      [teacherId],
    );
    final sessionRows = await db.rawQuery(
      '''
      SELECT s.id, s.batch_id, s.topic, s.session_date, s.start_time,
             s.end_time, b.course_id, b.name AS batch_name,
             c.name AS course_name
      FROM teacher_sessions s
      JOIN batches b ON b.id = s.batch_id AND b.teacher_id = s.teacher_id
      JOIN courses c ON c.id = b.course_id
      WHERE s.teacher_id = ?
      ORDER BY s.session_date, s.start_time, s.id
      ''',
      [teacherId],
    );
    final learnerRows = await db.rawQuery(
      '''
      SELECT l.id, l.display_name, l.batch_id, b.name AS batch_name,
             c.name AS course_name
      FROM teacher_learners l
      JOIN batches b ON b.id = l.batch_id AND b.teacher_id = l.teacher_id
      JOIN courses c ON c.id = b.course_id
      WHERE l.teacher_id = ?
      ORDER BY b.name, l.display_name
      ''',
      [teacherId],
    );
    final attendance = await getTeacherAttendance(teacherId);
    final liveClasses = await getTeacherLiveClasses(teacherId);

    return LocalTeacherOperationsData(
      batches: List.unmodifiable(
        batchRows.map(
          (row) => LocalTeacherAssignedBatch(
            id: row['id']! as String,
            courseId: row['course_id']! as String,
            courseName: row['course_name']! as String,
            name: row['name']! as String,
            code: row['code']! as String,
          ),
        ),
      ),
      sessions: List.unmodifiable(
        sessionRows.map(
          (row) => LocalTeacherSession(
            id: row['id']! as String,
            batchId: row['batch_id']! as String,
            courseId: row['course_id']! as String,
            courseName: row['course_name']! as String,
            batchName: row['batch_name']! as String,
            topic: row['topic']! as String,
            date: DateTime.parse(row['session_date']! as String),
            startTime: row['start_time']! as String,
            endTime: row['end_time']! as String,
          ),
        ),
      ),
      learners: List.unmodifiable(
        learnerRows.map(
          (row) => LocalTeacherLearner(
            id: row['id']! as String,
            displayName: row['display_name']! as String,
            batchId: row['batch_id']! as String,
            courseName: row['course_name']! as String,
            batchName: row['batch_name']! as String,
          ),
        ),
      ),
      attendance: attendance,
      liveClasses: List.unmodifiable(liveClasses),
    );
  }

  Future<List<LocalTeacherLiveClass>> getTeacherLiveClasses(
    String teacherId,
  ) async {
    final db = await database.database;
    final rows = await db.rawQuery(
      '''
      SELECT l.id, l.batch_id, l.title, l.session_date, l.start_time,
             l.end_time, l.join_url, b.course_id, b.name AS batch_name,
             c.name AS course_name
      FROM teacher_live_classes l
      JOIN batches b ON b.id = l.batch_id AND b.teacher_id = l.teacher_id
      JOIN courses c ON c.id = b.course_id
      WHERE l.teacher_id = ?
      ORDER BY l.session_date, l.start_time, l.id
      ''',
      [teacherId],
    );
    return List.unmodifiable(
      rows.map(
        (row) => LocalTeacherLiveClass(
          id: row['id']! as String,
          batchId: row['batch_id']! as String,
          courseId: row['course_id']! as String,
          courseName: row['course_name']! as String,
          batchName: row['batch_name']! as String,
          title: row['title']! as String,
          date: DateTime.parse(row['session_date']! as String),
          startTime: row['start_time']! as String,
          endTime: row['end_time']! as String,
          joinUrl: row['join_url']! as String,
        ),
      ),
    );
  }

  Future<LocalTeacherLiveClass> createTeacherLiveClass({
    required String teacherId,
    required String batchId,
    required String title,
    required DateTime date,
    required String startTime,
    required String endTime,
    required String joinUrl,
  }) async {
    _validateTeacherLiveClass(
      title: title,
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl,
    );
    final db = await database.database;
    final id = 'live-${DateTime.now().microsecondsSinceEpoch}';
    await db.transaction((transaction) async {
      final assignedBatch = await transaction.query(
        'batches',
        columns: ['id'],
        where: 'id = ? AND teacher_id = ?',
        whereArgs: [batchId, teacherId],
        limit: 1,
      );
      if (assignedBatch.isEmpty) {
        throw ArgumentError('This batch is not assigned to this Teacher.');
      }
      await transaction.insert('teacher_live_classes', {
        'id': id,
        'teacher_id': teacherId,
        'batch_id': batchId,
        'title': title.trim(),
        'session_date': DateTime(
          date.year,
          date.month,
          date.day,
        ).toIso8601String(),
        'start_time': startTime,
        'end_time': endTime,
        'join_url': joinUrl.trim(),
      });
    });
    return (await getTeacherLiveClasses(
      teacherId,
    )).singleWhere((item) => item.id == id);
  }

  Future<LocalTeacherLiveClass> updateTeacherLiveClass({
    required String teacherId,
    required String id,
    required String title,
    required DateTime date,
    required String startTime,
    required String endTime,
    required String joinUrl,
  }) async {
    _validateTeacherLiveClass(
      title: title,
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl,
    );
    final db = await database.database;
    await db.transaction((transaction) async {
      final existing = await transaction.rawQuery(
        '''
        SELECT l.batch_id
        FROM teacher_live_classes l
        JOIN batches b ON b.id = l.batch_id AND b.teacher_id = l.teacher_id
        WHERE l.id = ? AND l.teacher_id = ? AND b.teacher_id = ?
        LIMIT 1
        ''',
        [id, teacherId, teacherId],
      );
      if (existing.isEmpty) {
        throw ArgumentError(
          'This Live Class is outside your assigned batches.',
        );
      }
      await transaction.update(
        'teacher_live_classes',
        {
          'title': title.trim(),
          'session_date': DateTime(
            date.year,
            date.month,
            date.day,
          ).toIso8601String(),
          'start_time': startTime,
          'end_time': endTime,
          'join_url': joinUrl.trim(),
        },
        where: 'id = ? AND teacher_id = ?',
        whereArgs: [id, teacherId],
      );
    });
    return (await getTeacherLiveClasses(
      teacherId,
    )).singleWhere((item) => item.id == id);
  }

  void _validateTeacherLiveClass({
    required String title,
    required String startTime,
    required String endTime,
    required String joinUrl,
  }) {
    final trimmedTitle = title.trim();
    if (trimmedTitle.isEmpty || trimmedTitle.length > 100) {
      throw ArgumentError('Use a session title of 1 to 100 characters.');
    }
    final timePattern = RegExp(r'^([01]\d|2[0-3]):[0-5]\d$');
    if (!timePattern.hasMatch(startTime) ||
        !timePattern.hasMatch(endTime) ||
        endTime.compareTo(startTime) <= 0) {
      throw ArgumentError('The end time must be after the start time.');
    }
    final trimmedUrl = joinUrl.trim();
    if (trimmedUrl.isNotEmpty) {
      final uri = Uri.tryParse(trimmedUrl);
      if (uri == null ||
          uri.scheme != 'https' ||
          !uri.hasAuthority ||
          uri.host.isEmpty ||
          uri.userInfo.isNotEmpty) {
        throw ArgumentError(
          'Joining links must use HTTPS and cannot include embedded credentials.',
        );
      }
    }
  }

  Future<void> saveTeacherAttendance({
    required String teacherId,
    required String sessionId,
    required Map<String, String> marks,
  }) async {
    final db = await database.database;
    await db.transaction((transaction) async {
      final sessions = await transaction.query(
        'teacher_sessions',
        columns: ['batch_id'],
        where:
            'id = ? AND teacher_id = ? AND batch_id IN '
            '(SELECT id FROM batches WHERE teacher_id = ?)',
        whereArgs: [sessionId, teacherId, teacherId],
        limit: 1,
      );
      if (sessions.isEmpty) {
        throw ArgumentError('This session is not assigned to this teacher.');
      }

      final roster = await transaction.rawQuery(
        '''
        SELECT l.id
        FROM teacher_learners l
        JOIN batches b ON b.id = l.batch_id AND b.teacher_id = l.teacher_id
        WHERE l.teacher_id = ? AND l.batch_id = ?
        ''',
        [teacherId, sessions.first['batch_id']],
      );
      final learnerIds = roster.map((row) => row['id'] as String).toSet();
      if (learnerIds.isEmpty ||
          marks.keys.toSet().difference(learnerIds).isNotEmpty ||
          marks.keys.toSet().length != learnerIds.length ||
          !marks.keys.toSet().containsAll(learnerIds) ||
          marks.values.any(
            (status) => status != 'present' && status != 'absent',
          )) {
        throw ArgumentError(
          'Attendance must include valid marks for the assigned roster.',
        );
      }

      for (final mark in marks.entries) {
        await transaction.insert('teacher_attendance', {
          'session_id': sessionId,
          'learner_id': mark.key,
          'status': mark.value,
        }, conflictAlgorithm: ConflictAlgorithm.replace);
      }
    });
  }

  Future<List<LocalTeacherSelfAttendance>> getTeacherSelfAttendance(
    String teacherId,
  ) async {
    final db = await database.database;
    final rows = await db.query(
      'teacher_self_attendance',
      where: 'teacher_id = ?',
      whereArgs: [teacherId],
      orderBy: 'attendance_date DESC',
    );
    return rows
        .map(
          (row) => LocalTeacherSelfAttendance(
            date: row['attendance_date'] as String,
            status: row['status'] as String,
            markedAt: row['marked_at'] as String,
          ),
        )
        .toList();
  }

  Future<LocalTeacherSelfAttendance> saveTeacherSelfAttendance({
    required String teacherId,
    required String date,
    required String status,
  }) async {
    if (status != 'present' && status != 'absent') {
      throw ArgumentError('Choose Present or Absent.');
    }
    final db = await database.database;
    final existing = await db.query(
      'teacher_self_attendance',
      where: 'teacher_id = ? AND attendance_date = ?',
      whereArgs: [teacherId, date],
      limit: 1,
    );
    if (existing.isNotEmpty) {
      return LocalTeacherSelfAttendance(
        date: existing.first['attendance_date'] as String,
        status: existing.first['status'] as String,
        markedAt: existing.first['marked_at'] as String,
      );
    }
    final markedAt = DateTime.now().toIso8601String();
    await db.insert('teacher_self_attendance', {
      'teacher_id': teacherId,
      'attendance_date': date,
      'status': status,
      'marked_at': markedAt,
    }, conflictAlgorithm: ConflictAlgorithm.ignore);
    final rows = await db.query(
      'teacher_self_attendance',
      where: 'teacher_id = ? AND attendance_date = ?',
      whereArgs: [teacherId, date],
      limit: 1,
    );
    final row = rows.single;
    return LocalTeacherSelfAttendance(
      date: row['attendance_date'] as String,
      status: row['status'] as String,
      markedAt: row['marked_at'] as String,
    );
  }
}
