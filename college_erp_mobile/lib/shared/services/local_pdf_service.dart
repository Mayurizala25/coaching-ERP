import 'package:flutter/services.dart';

class LocalPdfService {
  static const _channel = MethodChannel('com.skillora.erp/local_pdf');

  static Future<Map<String, Object?>?> pickPdf() async {
    final result = await _channel.invokeMapMethod<String, Object?>('pickPdf');
    return result;
  }

  static Future<void> openLocalPdf(String path) =>
      _channel.invokeMethod<void>('openLocalPdf', {'path': path});

  static Future<void> saveLocalPdf(String path, String name) =>
      _channel.invokeMethod<void>('saveLocalPdf', {'path': path, 'name': name});

  static Future<void> saveReceipt({
    required String description,
    required String amount,
    required String paidAt,
    required String reference,
    String? studentName,
    String? enrollmentId,
    String? batchName,
    String? totalAmount,
    String? balanceDue,
    String? status,
  }) => _channel.invokeMethod<void>('saveReceipt', {
    'description': description,
    'amount': amount,
    'paidAt': paidAt,
    'reference': reference,
    'studentName': studentName,
    'enrollmentId': enrollmentId,
    'batchName': batchName,
    'totalAmount': totalAmount,
    'balanceDue': balanceDue,
    'status': status,
  });

  static Future<void> printReceipt({
    required String description,
    required String amount,
    required String paidAt,
    required String reference,
    String? studentName,
    String? enrollmentId,
    String? batchName,
    String? totalAmount,
    String? balanceDue,
    String? status,
  }) => _channel.invokeMethod<void>('printReceipt', {
    'description': description,
    'amount': amount,
    'paidAt': paidAt,
    'reference': reference,
    'studentName': studentName,
    'enrollmentId': enrollmentId,
    'batchName': batchName,
    'totalAmount': totalAmount,
    'balanceDue': balanceDue,
    'status': status,
  });
}
