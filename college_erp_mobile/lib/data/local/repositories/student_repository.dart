import 'package:sqflite/sqflite.dart';

import '../app_database.dart';
import '../models/student_model.dart';

class StudentRepository {
  const StudentRepository(this.database);

  final AppDatabase database;

  Future<List<StudentModel>> getAll() async {
    final db = await database.database;
    final rows = await db.query('students', orderBy: 'name ASC');
    return rows.map(StudentModel.fromMap).toList();
  }

  Future<StudentModel?> getById(String id) async {
    final db = await database.database;
    final rows = await db.query(
      'students',
      where: 'id = ?',
      whereArgs: [id],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return StudentModel.fromMap(rows.first);
  }

  Future<StudentModel> create(StudentModel student) async {
    final db = await database.database;
    final now = DateTime.now().toIso8601String();
    final record = student.copyWith(updatedAt: now);
    final map = record.toMap()..['created_at'] = record.createdAt ?? now;
    await db.insert(
      'students',
      map,
      conflictAlgorithm: ConflictAlgorithm.abort,
    );
    return (await getById(student.id))!;
  }

  Future<StudentModel?> update(StudentModel student) async {
    final db = await database.database;
    final count = await db.update(
      'students',
      student.toMap()..['updated_at'] = DateTime.now().toIso8601String(),
      where: 'id = ?',
      whereArgs: [student.id],
    );
    if (count == 0) return null;
    return getById(student.id);
  }

  Future<bool> delete(String id) async {
    final db = await database.database;
    final count = await db.delete('students', where: 'id = ?', whereArgs: [id]);
    return count > 0;
  }
}
