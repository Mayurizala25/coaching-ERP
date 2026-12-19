class LocalCourse {
  const LocalCourse({
    required this.id,
    required this.name,
    required this.code,
    required this.category,
  });

  final String id;
  final String name;
  final String code;
  final String category;

  factory LocalCourse.fromMap(Map<String, Object?> map) => LocalCourse(
    id: map['id'] as String,
    name: map['name'] as String,
    code: map['code'] as String,
    category: map['category'] as String,
  );
}

class LocalBatch {
  const LocalBatch({
    required this.id,
    required this.courseId,
    required this.name,
    required this.code,
  });

  final String id;
  final String courseId;
  final String name;
  final String code;

  factory LocalBatch.fromMap(Map<String, Object?> map) => LocalBatch(
    id: map['id'] as String,
    courseId: map['course_id'] as String,
    name: map['name'] as String,
    code: map['code'] as String,
  );
}

class LocalClassSession {
  const LocalClassSession({
    required this.id,
    required this.batchId,
    required this.subject,
    required this.teacher,
    required this.courseName,
    required this.batchName,
    required this.startsAt,
    required this.endsAt,
  });

  final String id;
  final String batchId;
  final String subject;
  final String teacher;
  final String courseName;
  final String batchName;
  final DateTime startsAt;
  final DateTime endsAt;

  factory LocalClassSession.fromMap(Map<String, Object?> map) =>
      LocalClassSession(
        id: map['id'] as String,
        batchId: map['batch_id'] as String,
        subject: map['subject'] as String,
        teacher: map['teacher'] as String,
        courseName: map['course_name'] as String,
        batchName: map['batch_name'] as String,
        startsAt: DateTime.parse(map['starts_at'] as String),
        endsAt: DateTime.parse(map['ends_at'] as String),
      );
}

class LocalAttendanceRecord {
  const LocalAttendanceRecord({
    required this.id,
    required this.sessionId,
    required this.status,
    required this.subject,
    required this.courseName,
    required this.batchName,
    required this.markedAt,
  });

  final String id;
  final String sessionId;
  final String status;
  final String subject;
  final String courseName;
  final String batchName;
  final DateTime markedAt;

  factory LocalAttendanceRecord.fromMap(Map<String, Object?> map) =>
      LocalAttendanceRecord(
        id: map['id'] as String,
        sessionId: map['session_id'] as String,
        status: map['status'] as String,
        subject: map['subject'] as String,
        courseName: map['course_name'] as String,
        batchName: map['batch_name'] as String,
        markedAt: DateTime.parse(map['marked_at'] as String),
      );
}

class LocalFeeRecord {
  const LocalFeeRecord({
    required this.id,
    required this.description,
    required this.amount,
    required this.paidAmount,
    required this.createdAt,
    this.paidAt,
  });

  final String id;
  final String description;
  final double amount;
  final double paidAmount;
  final DateTime createdAt;
  final DateTime? paidAt;

  double get outstanding => amount - paidAmount;
  bool get isPaid => outstanding == 0 && paidAmount > 0;

  factory LocalFeeRecord.fromMap(Map<String, Object?> map) => LocalFeeRecord(
    id: map['id'] as String,
    description: map['description'] as String,
    amount: (map['amount'] as num).toDouble(),
    paidAmount: (map['paid_amount'] as num).toDouble(),
    createdAt: DateTime.parse(map['created_at'] as String),
    paidAt: map['paid_at'] == null
        ? null
        : DateTime.parse(map['paid_at'] as String),
  );
}

class LocalStudentAssignment {
  const LocalStudentAssignment({
    required this.id,
    required this.title,
    required this.courseName,
    required this.batchName,
    this.dueAt,
    this.filePath,
    this.submissionPath,
    this.submittedAt,
    this.teacherAssignmentId,
  });

  final String id;
  final String title;
  final String courseName;
  final String batchName;
  final DateTime? dueAt;
  final String? filePath;
  final String? submissionPath;
  final DateTime? submittedAt;
  final String? teacherAssignmentId;

  factory LocalStudentAssignment.fromMap(Map<String, Object?> map) =>
      LocalStudentAssignment(
        id: map['id'] as String,
        title: map['title'] as String,
        courseName: map['course_name'] as String,
        batchName: map['batch_name'] as String,
        dueAt: map['due_at'] == null
            ? null
            : DateTime.parse(map['due_at'] as String),
        filePath: map['file_path'] as String?,
        submissionPath: map['submission_path'] as String?,
        submittedAt: map['submitted_at'] == null
            ? null
            : DateTime.parse(map['submitted_at'] as String),
        teacherAssignmentId: map['teacher_assignment_id'] as String?,
      );
}

class LocalTeacherAssignment {
  const LocalTeacherAssignment({
    required this.id,
    required this.title,
    required this.courseId,
    required this.courseName,
    required this.batchId,
    required this.batchName,
    required this.dueAt,
    this.filePath,
  });

  final String id;
  final String title;
  final String courseId;
  final String courseName;
  final String batchId;
  final String batchName;
  final DateTime dueAt;
  final String? filePath;
}

class LocalStudentMaterial {
  const LocalStudentMaterial({
    required this.id,
    required this.name,
    required this.courseName,
    required this.batchName,
    this.format,
    this.subject,
    this.chapter,
    this.topic,
    this.sizeBytes,
    this.uploadedAt,
    this.filePath,
  });

  final String id;
  final String name;
  final String courseName;
  final String batchName;
  final String? format;
  final String? subject;
  final String? chapter;
  final String? topic;
  final int? sizeBytes;
  final DateTime? uploadedAt;
  final String? filePath;

  factory LocalStudentMaterial.fromMap(Map<String, Object?> map) =>
      LocalStudentMaterial(
        id: map['id'] as String,
        name: map['name'] as String,
        courseName: map['course_name'] as String,
        batchName: map['batch_name'] as String,
        format: map['format'] as String?,
        subject: map['subject'] as String?,
        chapter: map['chapter'] as String?,
        topic: map['topic'] as String?,
        sizeBytes: map['size_bytes'] as int?,
        uploadedAt: map['uploaded_at'] == null
            ? null
            : DateTime.parse(map['uploaded_at'] as String),
        filePath: map['file_path'] as String?,
      );
}

class LocalTeacherRosterLearner {
  const LocalTeacherRosterLearner({
    required this.id,
    required this.displayName,
    required this.courseName,
    required this.batchName,
  });

  final String id;
  final String displayName;
  final String courseName;
  final String batchName;

  factory LocalTeacherRosterLearner.fromMap(Map<String, Object?> map) =>
      LocalTeacherRosterLearner(
        id: map['id'] as String,
        displayName: map['display_name'] as String,
        courseName: map['course_name'] as String,
        batchName: map['batch_name'] as String,
      );
}

class LocalTeacherAcademicBatch {
  const LocalTeacherAcademicBatch({
    required this.id,
    required this.name,
    required this.code,
  });

  final String id;
  final String name;
  final String code;
}

class LocalTeacherAcademicCourse {
  const LocalTeacherAcademicCourse({
    required this.id,
    required this.name,
    required this.code,
    required this.category,
    required this.batches,
  });

  final String id;
  final String name;
  final String code;
  final String category;
  final List<LocalTeacherAcademicBatch> batches;
}

class LocalTeacherContentLesson {
  const LocalTeacherContentLesson({
    required this.id,
    required this.title,
    required this.durationMinutes,
    required this.resourceCount,
  });

  final String id;
  final String title;
  final int durationMinutes;
  final int resourceCount;
}

class LocalTeacherContentModule {
  const LocalTeacherContentModule({
    required this.id,
    required this.title,
    required this.courseName,
    required this.batchId,
    required this.batchName,
    required this.lessons,
  });

  final String id;
  final String title;
  final String courseName;
  final String batchId;
  final String batchName;
  final List<LocalTeacherContentLesson> lessons;

  int get resourceCount =>
      lessons.fold(0, (total, lesson) => total + lesson.resourceCount);
}

class LocalTeacherAcademicMaterial {
  const LocalTeacherAcademicMaterial({
    required this.id,
    required this.name,
    required this.type,
    required this.moduleTitle,
    required this.courseName,
    required this.batchId,
    required this.batchName,
    this.filePath,
  });

  final String id;
  final String name;
  final String type;
  final String moduleTitle;
  final String courseName;
  final String batchId;
  final String batchName;
  final String? filePath;
}

class LocalTeacherAcademicData {
  const LocalTeacherAcademicData({
    required this.courses,
    required this.modules,
    required this.materials,
  });

  final List<LocalTeacherAcademicCourse> courses;
  final List<LocalTeacherContentModule> modules;
  final List<LocalTeacherAcademicMaterial> materials;
}

class LocalTeacherAssignedBatch {
  const LocalTeacherAssignedBatch({
    required this.id,
    required this.courseId,
    required this.courseName,
    required this.name,
    required this.code,
  });

  final String id;
  final String courseId;
  final String courseName;
  final String name;
  final String code;
}

class LocalTeacherSession {
  const LocalTeacherSession({
    required this.id,
    required this.batchId,
    required this.courseId,
    required this.courseName,
    required this.batchName,
    required this.topic,
    required this.date,
    required this.startTime,
    required this.endTime,
  });

  final String id;
  final String batchId;
  final String courseId;
  final String courseName;
  final String batchName;
  final String topic;
  final DateTime date;
  final String startTime;
  final String endTime;
}

class LocalTeacherLearner {
  const LocalTeacherLearner({
    required this.id,
    required this.displayName,
    required this.batchId,
    required this.courseName,
    required this.batchName,
  });

  final String id;
  final String displayName;
  final String batchId;
  final String courseName;
  final String batchName;
}

class LocalTeacherLiveClass {
  const LocalTeacherLiveClass({
    required this.id,
    required this.batchId,
    required this.courseId,
    required this.courseName,
    required this.batchName,
    required this.title,
    required this.date,
    required this.startTime,
    required this.endTime,
    required this.joinUrl,
  });

  final String id;
  final String batchId;
  final String courseId;
  final String courseName;
  final String batchName;
  final String title;
  final DateTime date;
  final String startTime;
  final String endTime;
  final String joinUrl;
}

class LocalStudentLiveClass {
  const LocalStudentLiveClass({
    required this.id,
    required this.courseId,
    required this.courseName,
    required this.batchId,
    required this.batchName,
    required this.title,
    required this.date,
    required this.startTime,
    required this.endTime,
    this.joinUrl = '',
  });

  final String id;
  final String courseId;
  final String courseName;
  final String batchId;
  final String batchName;
  final String title;
  final DateTime date;
  final String startTime;
  final String endTime;
  final String joinUrl;
}

class LocalTeacherSelfAttendance {
  const LocalTeacherSelfAttendance({
    required this.date,
    required this.status,
    required this.markedAt,
  });

  final String date;
  final String status;
  final String markedAt;
}

class LocalTeacherOperationsData {
  const LocalTeacherOperationsData({
    required this.batches,
    required this.sessions,
    required this.learners,
    required this.attendance,
    required this.liveClasses,
  });

  final List<LocalTeacherAssignedBatch> batches;
  final List<LocalTeacherSession> sessions;
  final List<LocalTeacherLearner> learners;
  final Map<String, Map<String, String>> attendance;
  final List<LocalTeacherLiveClass> liveClasses;
}
