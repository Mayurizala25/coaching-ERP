class StudentModel {
  const StudentModel({
    required this.id,
    required this.name,
    required this.email,
    required this.courseId,
    required this.batchId,
    this.status = 'active',
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String name;
  final String email;
  final String courseId;
  final String batchId;
  final String status;
  final String? createdAt;
  final String? updatedAt;

  StudentModel copyWith({
    String? name,
    String? email,
    String? courseId,
    String? batchId,
    String? status,
    String? updatedAt,
  }) {
    return StudentModel(
      id: id,
      name: name ?? this.name,
      email: email ?? this.email,
      courseId: courseId ?? this.courseId,
      batchId: batchId ?? this.batchId,
      status: status ?? this.status,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  Map<String, Object?> toMap() => {
    'id': id,
    'name': name,
    'email': email,
    'course_id': courseId,
    'batch_id': batchId,
    'status': status,
    'created_at': createdAt,
    'updated_at': updatedAt,
  };

  factory StudentModel.fromMap(Map<String, Object?> map) {
    return StudentModel(
      id: map['id'] as String,
      name: map['name'] as String,
      email: map['email'] as String,
      courseId: map['course_id'] as String,
      batchId: map['batch_id'] as String,
      status: map['status'] as String,
      createdAt: map['created_at'] as String?,
      updatedAt: map['updated_at'] as String?,
    );
  }
}
