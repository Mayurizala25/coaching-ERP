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
                    val bytes = createOfficialReceiptPdf(
                        description = "${args["description"] ?: "Fee"}",
                        amount = "${args["amount"] ?: ""}",
                        paidAt = "${args["paidAt"] ?: ""}",
                        reference = "${args["reference"] ?: ""}",
                        studentName = "${args["studentName"] ?: "Student"}",
                        enrollmentId = "${args["enrollmentId"] ?: "—"}",
                        batchName = "${args["batchName"] ?: "—"}",
                        totalAmount = "${args["totalAmount"] ?: args["amount"] ?: ""}",
                        balanceDue = "${args["balanceDue"] ?: "₹0.00"}",
                        status = "${args["status"] ?: "PAID"}",
                    )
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

    private fun createOfficialReceiptPdf(
        description: String,
        amount: String,
        paidAt: String,
        reference: String,
        studentName: String,
        enrollmentId: String,
        batchName: String,
        totalAmount: String,
        balanceDue: String,
        status: String,
    ): ByteArray {
        val document = PdfDocument()
        val page = document.startPage(PdfDocument.PageInfo.Builder(595, 842, 1).create())
        val canvas = page.canvas

        val navy = android.graphics.Color.rgb(6, 27, 74)
        val royalBlue = android.graphics.Color.rgb(10, 77, 166)
        val gold = android.graphics.Color.rgb(255, 196, 61)
        val slate = android.graphics.Color.rgb(71, 85, 105)
        val lightBg = android.graphics.Color.rgb(248, 250, 252)
        val borderGray = android.graphics.Color.rgb(203, 213, 225)
        val greenBg = android.graphics.Color.rgb(220, 252, 231)
        val greenText = android.graphics.Color.rgb(22, 101, 52)

        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = borderGray
            style = Paint.Style.STROKE
            strokeWidth = 1f
        }
        val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
        val textPaint = Paint(Paint.ANTI_ALIAS_FLAG)

        // Outer A4 frame
        fillPaint.color = android.graphics.Color.WHITE
        canvas.drawRect(0f, 0f, 595f, 842f, fillPaint)
        borderPaint.color = navy
        borderPaint.strokeWidth = 2f
        canvas.drawRect(28f, 28f, 567f, 814f, borderPaint)

        // Top gold trim bar
        fillPaint.color = gold
        canvas.drawRect(28f, 28f, 567f, 38f, fillPaint)

        // Header block with navy emblem tile
        fillPaint.color = navy
        canvas.drawRoundRect(48f, 58f, 104f, 114f, 12f, 12f, fillPaint)
        textPaint.color = gold
        textPaint.textSize = 26f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.BOLD)
        textPaint.textAlign = Paint.Align.CENTER
        canvas.drawText("S", 76f, 95f, textPaint)

        textPaint.textAlign = Paint.Align.LEFT
        textPaint.color = navy
        textPaint.textSize = 24f
        canvas.drawText("SKILLORA ACADEMY", 122f, 82f, textPaint)
        textPaint.color = slate
        textPaint.textSize = 11.5f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
        canvas.drawText("Academic ERP · Recognized Academic Institution", 122f, 100f, textPaint)
        textPaint.textSize = 10f
        canvas.drawText("Generated locally from Skillora Academic ERP mobile portal", 122f, 114f, textPaint)

        // Divider
        borderPaint.color = gold
        borderPaint.strokeWidth = 1.5f
        canvas.drawLine(48f, 132f, 547f, 132f, borderPaint)

        // Title
        textPaint.color = navy
        textPaint.textSize = 18f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.BOLD)
        textPaint.textAlign = Paint.Align.CENTER
        canvas.drawText("OFFICIAL FEE RECEIPT", 297.5f, 162f, textPaint)
        textPaint.textAlign = Paint.Align.LEFT

        // Receipt metadata boxes
        borderPaint.color = borderGray
        borderPaint.strokeWidth = 1f
        fillPaint.color = lightBg
        canvas.drawRoundRect(48f, 180f, 547f, 232f, 6f, 6f, fillPaint)
        canvas.drawRoundRect(48f, 180f, 547f, 232f, 6f, 6f, borderPaint)

        textPaint.color = slate
        textPaint.textSize = 9.5f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
        canvas.drawText("Receipt Reference", 62f, 198f, textPaint)
        canvas.drawText("Payment Confirmed", 330f, 198f, textPaint)
        textPaint.color = navy
        textPaint.textSize = 11f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.BOLD)
        canvas.drawText(reference.take(36), 62f, 217f, textPaint)
        canvas.drawText(paidAt.take(28), 330f, 217f, textPaint)

        // Student details box
        canvas.drawRoundRect(48f, 246f, 547f, 326f, 6f, 6f, fillPaint)
        canvas.drawRoundRect(48f, 246f, 547f, 326f, 6f, 6f, borderPaint)
        canvas.drawLine(48f, 286f, 547f, 286f, borderPaint)
        canvas.drawLine(315f, 246f, 315f, 326f, borderPaint)

        textPaint.color = slate
        textPaint.textSize = 9.5f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
        canvas.drawText("Student Name", 62f, 263f, textPaint)
        canvas.drawText("Enrollment No", 330f, 263f, textPaint)
        canvas.drawText("Batch / Group", 62f, 303f, textPaint)
        canvas.drawText("Status", 330f, 303f, textPaint)

        textPaint.color = navy
        textPaint.textSize = 12f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.BOLD)
        canvas.drawText(studentName.take(32), 62f, 279f, textPaint)
        canvas.drawText(enrollmentId.take(24), 330f, 279f, textPaint)
        canvas.drawText(batchName.take(34), 62f, 319f, textPaint)

        fillPaint.color = greenBg
        canvas.drawRoundRect(330f, 307f, 412f, 322f, 8f, 8f, fillPaint)
        textPaint.color = greenText
        textPaint.textSize = 9.5f
        canvas.drawText(status.take(12), 342f, 318f, textPaint)

        // Fee breakdown table
        val tableTop = 352f
        fillPaint.color = navy
        canvas.drawRect(48f, tableTop, 547f, tableTop + 28f, fillPaint)
        textPaint.color = android.graphics.Color.WHITE
        textPaint.textSize = 10f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.BOLD)
        canvas.drawText("S.No", 58f, tableTop + 18f, textPaint)
        canvas.drawText("Fee Description", 104f, tableTop + 18f, textPaint)
        canvas.drawText("Due", 315f, tableTop + 18f, textPaint)
        canvas.drawText("Paid", 398f, tableTop + 18f, textPaint)
        canvas.drawText("Balance", 480f, tableTop + 18f, textPaint)

        val rowTop = tableTop + 28f
        fillPaint.color = android.graphics.Color.WHITE
        canvas.drawRect(48f, rowTop, 547f, rowTop + 34f, fillPaint)
        canvas.drawRect(48f, rowTop, 547f, rowTop + 34f, borderPaint)
        textPaint.color = navy
        textPaint.textSize = 10.5f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
        canvas.drawText("1.", 62f, rowTop + 21f, textPaint)
        canvas.drawText(description.take(30), 104f, rowTop + 21f, textPaint)
        canvas.drawText(totalAmount.take(12), 315f, rowTop + 21f, textPaint)
        canvas.drawText(amount.take(12), 398f, rowTop + 21f, textPaint)
        canvas.drawText(balanceDue.take(12), 480f, rowTop + 21f, textPaint)

        val totalTop = rowTop + 34f
        fillPaint.color = lightBg
        canvas.drawRect(48f, totalTop, 547f, totalTop + 32f, fillPaint)
        canvas.drawRect(48f, totalTop, 547f, totalTop + 32f, borderPaint)
        textPaint.color = royalBlue
        textPaint.typeface = Typeface.create("sans-serif", Typeface.BOLD)
        canvas.drawText("Total", 104f, totalTop + 20f, textPaint)
        canvas.drawText(totalAmount.take(12), 315f, totalTop + 20f, textPaint)
        canvas.drawText(amount.take(12), 398f, totalTop + 20f, textPaint)
        canvas.drawText(balanceDue.take(12), 480f, totalTop + 20f, textPaint)

        // Notes box
        fillPaint.color = lightBg
        canvas.drawRoundRect(48f, 476f, 547f, 526f, 6f, 6f, fillPaint)
        canvas.drawRoundRect(48f, 476f, 547f, 526f, 6f, 6f, borderPaint)
        textPaint.color = slate
        textPaint.textSize = 9.5f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
        canvas.drawText("Note: Generated from the saved local fee entry on this device.", 62f, 497f, textPaint)
        canvas.drawText("No external bank or payment provider reference is recorded.", 62f, 513f, textPaint)

        // Signature lines
        borderPaint.color = navy
        borderPaint.strokeWidth = 1f
        canvas.drawLine(68f, 700f, 210f, 700f, borderPaint)
        canvas.drawLine(385f, 700f, 527f, 700f, borderPaint)
        textPaint.color = navy
        textPaint.textSize = 10f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.BOLD)
        canvas.drawText("Authorized Signatory", 88f, 718f, textPaint)
        canvas.drawText("Student Signature", 412f, 718f, textPaint)

        // Footer
        textPaint.color = slate
        textPaint.textSize = 9f
        textPaint.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
        textPaint.textAlign = Paint.Align.CENTER
        canvas.drawText("This is a computer-generated fee receipt from Skillora Academic ERP.", 297.5f, 790f, textPaint)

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
