package com.example.college_erp_mobile

import android.content.ContentValues
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.os.CancellationSignal
import android.os.Environment
import android.os.ParcelFileDescriptor
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import android.provider.MediaStore
import android.provider.OpenableColumns
import java.io.FileOutputStream
import java.io.OutputStream
import java.util.Locale
import android.content.Intent
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val channelName = "com.skillora.erp/local_settings"
    private var pendingPdfPicker: io.flutter.plugin.common.MethodChannel.Result? = null

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != PDF_PICKER_REQUEST_CODE) return
        val result = pendingPdfPicker ?: return
        pendingPdfPicker = null
        if (resultCode != RESULT_OK || data?.data == null) {
            result.success(null)
            return
        }
        try {
            val uri = data.data!!
            val name = contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (index >= 0 && cursor.moveToFirst()) cursor.getString(index) else null
            } ?: "document.pdf"
            require(name.endsWith(".pdf", ignoreCase = true)) { "Choose a PDF file." }
            val folder = java.io.File(filesDir, "skillora_uploads").apply { mkdirs() }
            val target = java.io.File(folder, "${System.currentTimeMillis()}-${name.replace(Regex("[^A-Za-z0-9._-]"), "_")}")
            val source = requireNotNull(contentResolver.openInputStream(uri)) {
                "Unable to read the selected PDF."
            }
            source.use { input -> target.outputStream().use { output -> input.copyTo(output) } }
            result.success(mapOf("name" to name, "path" to target.absolutePath, "size" to target.length()))
        } catch (error: Exception) {
            result.error("pdf_pick_error", error.localizedMessage ?: "Unable to import the PDF.", null)
        }
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName)
            .setMethodCallHandler { call, result ->
                val prefs = getSharedPreferences("skillora_local_settings", MODE_PRIVATE)
                when (call.method) {
                    "load" -> result.success(mapOf(
                        "dark" to prefs.getBoolean("dark", false),
                        "role" to prefs.getString("role", null),
                        "email" to prefs.getString("email", null),
                    ))
                    "setTheme" -> {
                        prefs.edit().putBoolean("dark", call.argument<Boolean>("dark") ?: false).commit()
                        result.success(null)
                    }
                    "setSession" -> {
                        val role = call.argument<String>("role")
                        val email = call.argument<String>("email")
                        if (role !in listOf("student", "teacher") || email.isNullOrBlank()) {
                            result.error("invalid_session", "Invalid local session", null)
                        } else {
                            prefs.edit().putString("role", role).putString("email", email).commit()
                            result.success(null)
                        }
                    }
                    "clearSession" -> {
                        prefs.edit().remove("role").remove("email").commit()
                        result.success(null)
                    }
                    else -> result.notImplemented()
                }
            }
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "com.skillora.erp/local_pdf")
            .setMethodCallHandler { call, result ->
                try {
                    val args = call.arguments as? Map<*, *> ?: emptyMap<Any, Any>()
                    if (call.method == "pickPdf") {
                        check(pendingPdfPicker == null) { "A PDF picker is already open." }
                        pendingPdfPicker = result
                        startActivityForResult(
                            Intent(Intent.ACTION_OPEN_DOCUMENT).setType("application/pdf")
                                .addCategory(Intent.CATEGORY_OPENABLE)
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),
                            PDF_PICKER_REQUEST_CODE,
                        )
                        return@setMethodCallHandler
                    }
                    if (call.method == "saveLocalPdf" || call.method == "openLocalPdf") {
                        val path = args["path"] as? String ?: error("Missing local file path")
                        val source = java.io.File(path)
                        require(source.isFile && source.extension.equals("pdf", true)) { "PDF file is unavailable" }
                        val uri = savePdf(source.readBytes(), (args["name"] as? String ?: source.name))
                        if (call.method == "openLocalPdf") {
                            require(uri != null) { "PDF preview requires Android 10 or later" }
                            val intent = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/pdf")
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            startActivity(intent)
                        }
                        result.success(null)
                        return@setMethodCallHandler
                    }
                    val values = listOf(
                        "SKILLORA INSTITUTE ERP", "PAYMENT RECEIPT", "${args["description"] ?: "Fee"}",
                        "Amount received: ${args["amount"] ?: ""}",
                        "Payment confirmed: ${args["paidAt"] ?: ""}",
                        "Receipt reference: ${args["reference"] ?: ""}",
                        "Generated from the saved local fee entry.",
                        "No bank or payment provider reference is recorded."
                    )
                    val bytes = createReceiptPdf(values)
                    when (call.method) {
                        "saveReceipt" -> {
                            savePdf(bytes, "receipt-${args["reference"] ?: "local"}.pdf")
                            result.success(null)
                        }
                        "printReceipt" -> {
                            printPdf(bytes, "Skillora fee receipt")
                            result.success(null)
                        }
                        else -> result.notImplemented()
                    }
                } catch (error: Exception) {
                    result.error("pdf_error", error.localizedMessage ?: "PDF action failed", null)
                }
            }
    }

    companion object { private const val PDF_PICKER_REQUEST_CODE = 4701 }

    private fun createReceiptPdf(lines: List<String>): ByteArray {
        val document = PdfDocument()
        val page = document.startPage(PdfDocument.PageInfo.Builder(595, 842, 1).create())
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.rgb(28, 35, 55) }
        var y = 90f
        lines.forEachIndexed { index, line ->
            paint.textSize = if (index < 2) 20f else 14f
            paint.typeface = if (index < 2) Typeface.create("sans-serif", Typeface.BOLD) else Typeface.create("sans-serif", Typeface.NORMAL)
            page.canvas.drawText(line.take(75), 48f, y, paint)
            y += if (index < 2) 38f else 28f
        }
        document.finishPage(page)
        val stream = java.io.ByteArrayOutputStream()
        document.writeTo(stream)
        document.close()
        return stream.toByteArray()
    }

    private fun savePdf(bytes: ByteArray, filename: String): android.net.Uri? {
        val safeName = filename.replace(Regex("[^A-Za-z0-9._-]"), "_")
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/Skillora")
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: error("Could not create a Downloads file")
            contentResolver.openOutputStream(uri)?.use { it.write(bytes) } ?: error("Could not write the PDF")
            values.clear()
            values.put(MediaStore.Downloads.IS_PENDING, 0)
            contentResolver.update(uri, values, null, null)
            return uri
        } else {
            val directory = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: error("Downloads folder unavailable")
            directory.mkdirs()
            java.io.File(directory, safeName).writeBytes(bytes)
            return null
        }
    }

    private fun printPdf(bytes: ByteArray, title: String) {
        val manager = getSystemService(PRINT_SERVICE) as PrintManager
        manager.print(title, object : PrintDocumentAdapter() {
            override fun onLayout(oldAttributes: PrintAttributes?, newAttributes: PrintAttributes?, cancellationSignal: CancellationSignal?, callback: LayoutResultCallback?, extras: android.os.Bundle?) {
                if (cancellationSignal?.isCanceled == true) return
                callback?.onLayoutFinished(PrintDocumentInfo.Builder("receipt.pdf").setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(1).build(), true)
            }
            override fun onWrite(pages: Array<out android.print.PageRange>?, destination: ParcelFileDescriptor?, cancellationSignal: CancellationSignal?, callback: WriteResultCallback?) {
                if (destination == null) { callback?.onWriteFailed("No print destination"); return }
                try {
                    FileOutputStream(destination.fileDescriptor).use { it.write(bytes) }
                    callback?.onWriteFinished(arrayOf(android.print.PageRange.ALL_PAGES))
                } catch (error: Exception) {
                    callback?.onWriteFailed(error.localizedMessage)
                }
            }
        }, null)
    }
}
