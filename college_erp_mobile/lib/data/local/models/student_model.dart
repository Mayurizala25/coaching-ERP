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
    this.phone,
    this.guardianName,
    this.dateOfBirth,
    this.address,
  });

  final String id;
  final String name;
  final String email;
  final String courseId;
  final String batchId;
  final String status;
  final String? createdAt;
  final String? updatedAt;
  final String? phone;
  final String? guardianName;
  final String? dateOfBirth;
  final String? address;

  StudentModel copyWith({
    String? name,
    String? email,
    String? courseId,
    String? batchId,
    String? status,
    String? updatedAt,
    String? phone,
    String? guardianName,
    String? dateOfBirth,
    String? address,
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
      phone: phone ?? this.phone,
      guardianName: guardianName ?? this.guardianName,
      dateOfBirth: dateOfBirth ?? this.dateOfBirth,
      address: address ?? this.address,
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
    'phone': phone,
    'guardian_name': guardianName,
    'date_of_birth': dateOfBirth,
    'address': address,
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
      phone: map['phone'] as String?,
      guardianName: map['guardian_name'] as String?,
      dateOfBirth: map['date_of_birth'] as String?,
      address: map['address'] as String?,
    );
  }
}
