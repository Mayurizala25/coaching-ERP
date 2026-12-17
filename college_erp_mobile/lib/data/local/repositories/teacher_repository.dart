import 'package:sqflite/sqflite.dart';

import '../app_database.dart';
import '../models/teacher_model.dart';

class TeacherRepository {
  const TeacherRepository(this.database);

  final AppDatabase database;

  Future<List<TeacherModel>> getAll() async {
    final db = await database.database;
    final rows = await db.query('teachers', orderBy: 'name ASC');
    return rows.map(TeacherModel.fromMap).toList();
  }

  Future<TeacherModel?> getById(String id) async {
    final db = await database.database;
    final rows = await db.query(
      'teachers',
      where: 'id = ?',
      whereArgs: [id],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return TeacherModel.fromMap(rows.first);
  }

  Future<TeacherModel> create(TeacherModel teacher) async {
    final db = await database.database;
    final now = DateTime.now().toIso8601String();
    final map = teacher.toMap()
      ..['created_at'] = teacher.createdAt ?? now
      ..['updated_at'] = now;
    await db.insert(
      'teachers',
      map,
      conflictAlgorithm: ConflictAlgorithm.abort,
    );
    return (await getById(teacher.id))!;
  }

  Future<TeacherModel?> update(TeacherModel teacher) async {
    final db = await database.database;
    final count = await db.update(
      'teachers',
      teacher.toMap()..['updated_at'] = DateTime.now().toIso8601String(),
      where: 'id = ?',
      whereArgs: [teacher.id],
    );
    if (count == 0) return null;
    return getById(teacher.id);
  }

  Future<bool> delete(String id) async {
    final db = await database.database;
    final count = await db.delete('teachers', where: 'id = ?', whereArgs: [id]);
    return count > 0;
  }
}
