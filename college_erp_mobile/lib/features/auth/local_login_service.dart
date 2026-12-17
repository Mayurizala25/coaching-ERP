enum LocalUserRole { student, teacher }

class LocalLoginResult {
  const LocalLoginResult({required this.role, required this.email});

  final LocalUserRole role;
  final String email;
}

class LocalLoginService {
  const LocalLoginService();

  static const studentEmail = 'student@gmail.com';
  static const studentPassword = '12345678';
  static const teacherEmail = 'teacher@gmail.com';
  static const teacherPassword = '12345678';

  String? validateEmail(String value) {
    final email = value.trim();
    if (email.isEmpty) return 'Enter your email.';
    if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email)) {
      return 'Enter a valid email address.';
    }
    return null;
  }

  LocalLoginResult? signIn(String email, String password) {
    final normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail == studentEmail && password == studentPassword) {
      return const LocalLoginResult(
        role: LocalUserRole.student,
        email: studentEmail,
      );
    }
    if (normalizedEmail == teacherEmail && password == teacherPassword) {
      return const LocalLoginResult(
        role: LocalUserRole.teacher,
        email: teacherEmail,
      );
    }
    return null;
  }
}
