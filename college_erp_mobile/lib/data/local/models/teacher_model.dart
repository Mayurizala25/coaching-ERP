class TeacherModel {
  const TeacherModel({
    required this.id,
    required this.name,
    required this.email,
    required this.assignedBatchIds,
    this.status = 'active',
    this.createdAt,
    this.updatedAt,
    this.phone,
    this.employeeId,
    this.employmentType,
    this.joiningDate,
    this.specialization,
    this.biography,
  });

  final String id;
  final String name;
  final String email;
  final List<String> assignedBatchIds;
  final String status;
  final String? createdAt;
  final String? updatedAt;
  final String? phone;
  final String? employeeId;
  final String? employmentType;
  final String? joiningDate;
  final String? specialization;
  final String? biography;

  TeacherModel copyWith({
    String? name,
    String? email,
    List<String>? assignedBatchIds,
    String? status,
    String? updatedAt,
    String? phone,
    String? employeeId,
    String? employmentType,
    String? joiningDate,
    String? specialization,
    String? biography,
  }) {
    return TeacherModel(
      id: id,
      name: name ?? this.name,
      email: email ?? this.email,
      assignedBatchIds: assignedBatchIds ?? this.assignedBatchIds,
      status: status ?? this.status,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      phone: phone ?? this.phone,
      employeeId: employeeId ?? this.employeeId,
      employmentType: employmentType ?? this.employmentType,
      joiningDate: joiningDate ?? this.joiningDate,
      specialization: specialization ?? this.specialization,
      biography: biography ?? this.biography,
    );
  }

  Map<String, Object?> toMap() => {
    'id': id,
    'name': name,
    'email': email,
    'assigned_batch_ids': assignedBatchIds.join(','),
    'status': status,
    'created_at': createdAt,
    'updated_at': updatedAt,
    'phone': phone,
    'employee_id': employeeId,
    'employment_type': employmentType,
    'joining_date': joiningDate,
    'specialization': specialization,
    'biography': biography,
  };

  factory TeacherModel.fromMap(Map<String, Object?> map) {
    final assigned = map['assigned_batch_ids'] as String? ?? '';
    return TeacherModel(
      id: map['id'] as String,
      name: map['name'] as String,
      email: map['email'] as String,
      assignedBatchIds: assigned.isEmpty
          ? const []
          : assigned.split(',').where((value) => value.isNotEmpty).toList(),
      status: map['status'] as String,
      createdAt: map['created_at'] as String?,
      updatedAt: map['updated_at'] as String?,
      phone: map['phone'] as String?,
      employeeId: map['employee_id'] as String?,
      employmentType: map['employment_type'] as String?,
      joiningDate: map['joining_date'] as String?,
      specialization: map['specialization'] as String?,
      biography: map['biography'] as String?,
    );
  }
}
