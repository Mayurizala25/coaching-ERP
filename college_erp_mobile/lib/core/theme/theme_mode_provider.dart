import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';

const _settingsChannel = MethodChannel('com.skillora.erp/local_settings');

final themeModeProvider = NotifierProvider<ThemeModeController, ThemeMode>(
  ThemeModeController.new,
);

class ThemeModeController extends Notifier<ThemeMode> {
  @override
  ThemeMode build() => ThemeMode.light;

  void toggle() {
    state = state == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    _settingsChannel
        .invokeMethod<void>('setTheme', {'dark': state == ThemeMode.dark})
        .catchError((Object _) {});
  }
}
