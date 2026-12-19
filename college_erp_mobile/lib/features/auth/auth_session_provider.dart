import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';

import 'local_login_service.dart';

const _settingsChannel = MethodChannel('com.skillora.erp/local_settings');

final authSessionProvider =
    NotifierProvider<AuthSessionController, LocalLoginResult?>(
      AuthSessionController.new,
    );

class AuthSessionController extends Notifier<LocalLoginResult?> {
  @override
  LocalLoginResult? build() => null;

  void signIn(LocalLoginResult session) {
    state = session;
    _settingsChannel
        .invokeMethod<void>('setSession', {
          'role': session.role.name,
          'email': session.email,
        })
        .catchError((Object _) {});
  }

  void signOut() {
    state = null;
    _settingsChannel
        .invokeMethod<void>('clearSession')
        .catchError((Object _) {});
  }
}
