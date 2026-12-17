import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'local_login_service.dart';

final authSessionProvider =
    NotifierProvider<AuthSessionController, LocalLoginResult?>(
      AuthSessionController.new,
    );

class AuthSessionController extends Notifier<LocalLoginResult?> {
  @override
  LocalLoginResult? build() => null;

  void signIn(LocalLoginResult session) {
    state = session;
  }

  void signOut() {
    state = null;
  }
}
