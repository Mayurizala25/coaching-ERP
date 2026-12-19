import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

enum TeacherAttendanceStatus { present, absent }

class TeacherDemoBatch {
  const TeacherDemoBatch({
    required this.id,
    required this.courseId,
    required this.courseName,
    required this.name,
  });

  final String id;
  final String courseId;
  final String courseName;
  final String name;
}

class TeacherDemoSession {
  const TeacherDemoSession({
    required this.id,
    required this.batchId,
    required this.topic,
    required this.date,
    required this.startTime,
    required this.endTime,
  });

  final String id;
  final String batchId;
  final String topic;
  final DateTime date;
  final TimeOfDay startTime;
  final TimeOfDay endTime;
}

class TeacherDemoLiveClass {
  const TeacherDemoLiveClass({
    required this.id,
    required this.batchId,
    required this.title,
    required this.date,
    required this.startTime,
    required this.endTime,
    required this.joinUrl,
  });

  final String id;
  final String batchId;
  final String title;
  final DateTime date;
  final TimeOfDay startTime;
  final TimeOfDay endTime;
  final String joinUrl;

  TeacherDemoLiveClass copyWith({
    String? title,
    DateTime? date,
    TimeOfDay? startTime,
    TimeOfDay? endTime,
    String? joinUrl,
  }) {
    return TeacherDemoLiveClass(
      id: id,
      batchId: batchId,
      title: title ?? this.title,
      date: date ?? this.date,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      joinUrl: joinUrl ?? this.joinUrl,
    );
  }
}

class TeacherDemoAssignment {
  const TeacherDemoAssignment({
    required this.id,
    required this.title,
    required this.dueDate,
    required this.batchId,
  });

  final String id;
  final String title;
  final DateTime dueDate;
  final String batchId;
}

class TeacherDemoContentLesson {
  const TeacherDemoContentLesson({
    required this.id,
    required this.title,
    required this.durationMinutes,
    required this.resourceCount,
  });

  final String id;
  final String title;
  final int durationMinutes;
  final int resourceCount;
  String get publicationState => 'Published';
}

class TeacherDemoContentModule {
  const TeacherDemoContentModule({
    required this.id,
    required this.title,
    required this.batchId,
    required this.lessons,
  });

  final String id;
  final String title;
  final String batchId;
  final List<TeacherDemoContentLesson> lessons;

  int get resourceCount =>
      lessons.fold(0, (total, lesson) => total + lesson.resourceCount);
}

class TeacherDemoContentResource {
  const TeacherDemoContentResource({
    required this.id,
    required this.moduleId,
    required this.name,
    required this.type,
    required this.batchId,
  });

  final String id;
  final String moduleId;
  final String name;
  final String type;
  final String batchId;
}

class TeacherDemoState {
  const TeacherDemoState({
    required this.sessions,
    required this.learners,
    required this.attendance,
    required this.liveClasses,
    required this.assignments,
    required this.contentModules,
    required this.contentResources,
  });

  final List<TeacherDemoSession> sessions;
  final List<String> learners;
  final Map<String, Map<String, TeacherAttendanceStatus>> attendance;
  final List<TeacherDemoLiveClass> liveClasses;
  final List<TeacherDemoAssignment> assignments;
  final List<TeacherDemoContentModule> contentModules;
  final List<TeacherDemoContentResource> contentResources;

  TeacherDemoState copyWith({
    Map<String, Map<String, TeacherAttendanceStatus>>? attendance,
    List<TeacherDemoLiveClass>? liveClasses,
  }) {
    return TeacherDemoState(
      sessions: sessions,
      learners: learners,
      attendance: attendance ?? this.attendance,
      liveClasses: liveClasses ?? this.liveClasses,
      assignments: assignments,
      contentModules: contentModules,
      contentResources: contentResources,
    );
  }
}

const teacherDemoBatches = <TeacherDemoBatch>[
  TeacherDemoBatch(
    id: 'math-morning',
    courseId: 'mathematics',
    courseName: 'Mathematics',
    name: 'Morning batch',
  ),
  TeacherDemoBatch(id: 'science-afternoon', courseId: 'science', courseName: 'Applied Sciences', name: 'Afternoon batch'),
  TeacherDemoBatch(id: 'english-evening', courseId: 'english', courseName: 'English Foundations', name: 'Evening batch'),
  TeacherDemoBatch(id: 'computer-weekend', courseId: 'computer', courseName: 'Computer Fundamentals', name: 'Weekend batch'),
  TeacherDemoBatch(id: 'history-saturday', courseId: 'history', courseName: 'World History', name: 'Saturday batch'),
];

const teacherDemoCourses = <(String, String)>[
  ('mathematics', 'Mathematics'),
  ('science', 'Applied Sciences'),
  ('english', 'English Foundations'),
  ('computer', 'Computer Fundamentals'),
  ('history', 'World History'),
];

final teacherDemoStoreProvider =
    NotifierProvider<TeacherDemoStore, TeacherDemoState>(TeacherDemoStore.new);

class TeacherDemoStore extends Notifier<TeacherDemoState> {
  static const _learners = [
    'Math Demo Learner 01',
    'Math Demo Learner 02',
    'Math Demo Learner 03',
    'Math Demo Learner 04',
    'Math Demo Learner 05',
    'Math Demo Learner 06',
  ];

  @override
  TeacherDemoState build() {
    final today = DateUtils.dateOnly(DateTime.now());
    final batch = teacherDemoBatches.first;
    final sessions = [
      TeacherDemoSession(
        id: 'attendance-yesterday',
        batchId: batch.id,
        topic: 'Algebra practice',
        date: today.subtract(const Duration(days: 1)),
        startTime: const TimeOfDay(hour: 16, minute: 0),
        endTime: const TimeOfDay(hour: 17, minute: 30),
      ),
      TeacherDemoSession(
        id: 'attendance-today',
        batchId: batch.id,
        topic: 'Functions and graphs',
        date: today,
        startTime: const TimeOfDay(hour: 16, minute: 0),
        endTime: const TimeOfDay(hour: 17, minute: 30),
      ),
      TeacherDemoSession(
        id: 'attendance-upcoming',
        batchId: batch.id,
        topic: 'Weekly problem-solving',
        date: today.add(const Duration(days: 2)),
        startTime: const TimeOfDay(hour: 16, minute: 0),
        endTime: const TimeOfDay(hour: 17, minute: 30),
      ),
      TeacherDemoSession(id: 'attendance-review', batchId: batch.id, topic: 'Chapter review', date: today.add(const Duration(days: 4)), startTime: const TimeOfDay(hour: 10, minute: 0), endTime: const TimeOfDay(hour: 11, minute: 30)),
      TeacherDemoSession(id: 'attendance-workshop', batchId: batch.id, topic: 'Problem-solving workshop', date: today.add(const Duration(days: 6)), startTime: const TimeOfDay(hour: 14, minute: 0), endTime: const TimeOfDay(hour: 15, minute: 30)),
    ];
    final previousMarks = <String, TeacherAttendanceStatus>{
      _learners[0]: TeacherAttendanceStatus.present,
      _learners[1]: TeacherAttendanceStatus.present,
      _learners[2]: TeacherAttendanceStatus.present,
      _learners[3]: TeacherAttendanceStatus.present,
      _learners[4]: TeacherAttendanceStatus.present,
      _learners[5]: TeacherAttendanceStatus.absent,
    };
    final contentModules = [
      for (var moduleNumber = 1; moduleNumber <= 5; moduleNumber++)
        TeacherDemoContentModule(
          id: 'demo-content-${batch.id}-$moduleNumber',
          title: 'Demo Module $moduleNumber',
          batchId: batch.id,
          lessons: [
            for (var lessonNumber = 1; lessonNumber <= 2; lessonNumber++)
              TeacherDemoContentLesson(
                id: 'demo-content-${batch.id}-$moduleNumber-lesson-$lessonNumber',
                title: 'Demo Lesson $lessonNumber',
                durationMinutes: 30 + lessonNumber * 5,
                resourceCount: 1,
              ),
          ],
        ),
    ];
    final contentResources = [
      for (final module in contentModules) ...[
        TeacherDemoContentResource(
          id: '${module.id}-guide',
          moduleId: module.id,
          name: '${module.title} Reference Guide',
          type: 'PDF',
          batchId: batch.id,
        ),
        TeacherDemoContentResource(
          id: '${module.id}-worksheet',
          moduleId: module.id,
          name: '${module.title} Practice Sheet',
          type: 'Worksheet',
          batchId: batch.id,
        ),
      ],
    ];
    return TeacherDemoState(
      sessions: sessions,
      learners: _learners,
      attendance: {sessions.first.id: previousMarks},
      assignments: [
        TeacherDemoAssignment(
          id: '${batch.id}:assignment:Learning experience map',
          title: 'Learning experience map',
          dueDate: DateTime(2026, 12, 10),
          batchId: batch.id,
        ),
        TeacherDemoAssignment(
          id: '${batch.id}:assignment:Interface critique',
          title: 'Interface critique',
          dueDate: DateTime(2026, 12, 15),
          batchId: batch.id,
        ),
        TeacherDemoAssignment(id: '${batch.id}:assignment:Practice worksheet', title: 'Practice worksheet', dueDate: DateTime(2026, 12, 20), batchId: batch.id),
        TeacherDemoAssignment(id: '${batch.id}:assignment:Concept revision', title: 'Concept revision', dueDate: DateTime(2026, 12, 22), batchId: batch.id),
        TeacherDemoAssignment(id: '${batch.id}:assignment:Mock assessment', title: 'Mock assessment', dueDate: DateTime(2026, 12, 28), batchId: batch.id),
      ],
      contentModules: contentModules,
      contentResources: contentResources,
      liveClasses: [
        TeacherDemoLiveClass(
          id: 'live-demo-class',
          batchId: batch.id,
          title: 'Algebra practice session',
          date: today.add(const Duration(days: 3)),
          startTime: const TimeOfDay(hour: 17, minute: 0),
          endTime: const TimeOfDay(hour: 18, minute: 0),
          joinUrl: '',
        ),
        TeacherDemoLiveClass(id: 'live-geometry', batchId: batch.id, title: 'Geometry doubt clearing', date: today.add(const Duration(days: 5)), startTime: const TimeOfDay(hour: 16, minute: 0), endTime: const TimeOfDay(hour: 17, minute: 0), joinUrl: ''),
        TeacherDemoLiveClass(id: 'live-functions', batchId: batch.id, title: 'Functions and graphs', date: today.add(const Duration(days: 7)), startTime: const TimeOfDay(hour: 17, minute: 0), endTime: const TimeOfDay(hour: 18, minute: 0), joinUrl: ''),
        TeacherDemoLiveClass(id: 'live-revision', batchId: batch.id, title: 'Exam revision session', date: today.add(const Duration(days: 9)), startTime: const TimeOfDay(hour: 15, minute: 0), endTime: const TimeOfDay(hour: 16, minute: 30), joinUrl: ''),
        TeacherDemoLiveClass(id: 'live-practice', batchId: batch.id, title: 'Weekly practice workshop', date: today.add(const Duration(days: 11)), startTime: const TimeOfDay(hour: 14, minute: 0), endTime: const TimeOfDay(hour: 15, minute: 0), joinUrl: ''),
      ],
    );
  }

  void saveAttendance(
    String sessionId,
    Map<String, TeacherAttendanceStatus> marks,
  ) {
    final session = state.sessions.where((item) => item.id == sessionId);
    if (session.isEmpty ||
        !teacherDemoBatches.any((batch) => batch.id == session.first.batchId)) {
      throw ArgumentError('Select an existing session from an assigned batch.');
    }
    if (marks.length != state.learners.length ||
        !state.learners.every(marks.containsKey)) {
      throw ArgumentError(
        'Choose Present or Absent for every learner before saving.',
      );
    }
    state = state.copyWith(
      attendance: {
        ...state.attendance,
        sessionId: Map<String, TeacherAttendanceStatus>.unmodifiable(marks),
      },
    );
  }

  TeacherDemoLiveClass createLiveClass({
    required String batchId,
    required String title,
    required DateTime date,
    required TimeOfDay startTime,
    required TimeOfDay endTime,
    required String joinUrl,
  }) {
    _validateLiveClass(
      batchId: batchId,
      title: title,
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl,
    );
    final record = TeacherDemoLiveClass(
      id: 'live-${DateTime.now().microsecondsSinceEpoch}',
      batchId: batchId,
      title: title.trim(),
      date: DateUtils.dateOnly(date),
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl.trim(),
    );
    state = state.copyWith(liveClasses: [...state.liveClasses, record]);
    return record;
  }

  TeacherDemoLiveClass updateLiveClass({
    required String id,
    required String title,
    required DateTime date,
    required TimeOfDay startTime,
    required TimeOfDay endTime,
    required String joinUrl,
  }) {
    final current = state.liveClasses.where((item) => item.id == id);
    if (current.isEmpty ||
        !teacherDemoBatches.any((batch) => batch.id == current.first.batchId)) {
      throw ArgumentError('This Live Class is outside your assigned batches.');
    }
    final existing = current.first;
    _validateLiveClass(
      batchId: existing.batchId,
      title: title,
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl,
    );
    final updated = existing.copyWith(
      title: title.trim(),
      date: DateUtils.dateOnly(date),
      startTime: startTime,
      endTime: endTime,
      joinUrl: joinUrl.trim(),
    );
    state = state.copyWith(
      liveClasses: state.liveClasses
          .map((item) => item.id == id ? updated : item)
          .toList(),
    );
    return updated;
  }

  void _validateLiveClass({
    required String batchId,
    required String title,
    required TimeOfDay startTime,
    required TimeOfDay endTime,
    required String joinUrl,
  }) {
    if (!teacherDemoBatches.any((batch) => batch.id == batchId)) {
      throw ArgumentError('Choose a batch assigned to this Teacher.');
    }
    if (title.trim().isEmpty || title.trim().length > 100) {
      throw ArgumentError('Enter a session title of 1–100 characters.');
    }
    if (_minutes(endTime) <= _minutes(startTime)) {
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

  int _minutes(TimeOfDay value) => value.hour * 60 + value.minute;
}
