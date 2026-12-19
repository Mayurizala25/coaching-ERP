import 'package:sqflite/sqflite.dart';

DatabaseFactory createDatabaseFactory() {
  // `dart.library.io` includes Android and iOS. Use the platform plugin there;
  // desktop tests inject sqflite_common_ffi explicitly.
  return databaseFactory;
}
