import 'package:flutter/material.dart';

EdgeInsets responsivePagePadding(BuildContext context) {
  final width = MediaQuery.sizeOf(context).width;
  final horizontal = width >= 900
      ? 28.0
      : width >= 600
      ? 20.0
      : 14.0;
  final vertical = width >= 600 ? 18.0 : 14.0;
  return EdgeInsets.symmetric(horizontal: horizontal, vertical: vertical);
}

const compactCardPadding = EdgeInsets.all(12);
