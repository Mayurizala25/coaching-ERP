class TeacherModel {
  const TeacherModel({
    required this.id,
    required this.name,
    required this.email,
    required this.assignedBatchIds,
    this.status = 'active',
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String name;
  final String email;
  final List<String> assignedBatchIds;
  final String status;
  final String? createdAt;
  final String? updatedAt;

  TeacherModel copyWith({
    String? name,
    String? email,
    List<String>? assignedBatchIds,
    String? status,
    String? updatedAt,
  }) {
    return TeacherModel(
      id: id,
      name: name ?? this.name,
      email: email ?? this.email,
      assignedBatchIds: assignedBatchIds ?? this.assignedBatchIds,
      status: status ?? this.status,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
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
    );
  }
}
