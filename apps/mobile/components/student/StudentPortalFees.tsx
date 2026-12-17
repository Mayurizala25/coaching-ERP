import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  buildFeeReceiptHtml,
  buildStudentFees,
  type PersonRecord,
  type StudentFeeView,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";
import { studentColors } from "./student-colors";

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function formatDate(value: string) {
  const parsed = new Date(
    value.length === 10 ? `${value}T12:00:00` : value,
  );
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
}

export default function StudentPortalFees({
  studentId,
  onBack,
  onLogout,
  onNavigate,
}: {
  studentId: string;
  onBack: () => void;
  onLogout: () => void;
  onNavigate: (page: StudentPortalPage) => void;
}) {
  const [student, setStudent] = useState<PersonRecord | null>(null);
  const [fees, setFees] = useState<StudentFeeView[] | null>(null);
  const [error, setError] = useState("");
  const [printingId, setPrintingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadFees() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const profile = service.students.get(studentId);
        const records = buildStudentFees(service, studentId);
        if (active) {
          setStudent(profile);
          setFees(records);
        }
      } catch (caught) {
        if (active) {
          setError(
            getErrorMessage(caught, "Unable to load your fee records."),
          );
        }
      }
    }

    void loadFees();
    return () => {
      active = false;
    };
  }, [studentId]);

  async function printReceipt(fee: StudentFeeView) {
    if (!student || !fee.receiptReference || !fee.paidAt) {
      setError("A receipt is available only after payment is confirmed.");
      return;
    }

    setPrintingId(fee.id);
    setError("");
    try {
      const Print = await import("expo-print");
      await Print.printAsync({
        html: buildFeeReceiptHtml({
          studentName: student.displayName,
          description: fee.description,
          amount: fee.paidAmount.toFixed(2),
          paidAt: fee.paidAt,
          receiptReference: fee.receiptReference,
        }),
      });
    } catch (caught) {
      setError(
        `Unable to print receipt: ${getErrorMessage(caught, "Please try again.")}`,
      );
    } finally {
      setPrintingId(null);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="fees" onNavigate={onNavigate} />
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={styles.topbarButton}
        >
          <Text style={styles.topbarButtonText}>‹  Dashboard</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onLogout}
          style={styles.topbarButton}
        >
          <Text style={styles.topbarButtonText}>Sign out</Text>
        </Pressable>
      </View>

      <View style={styles.heading}>
        <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Fees & Receipts
        </Text>
        <Text style={styles.description}>
          View your fee records and confirmed payment receipts.
        </Text>
      </View>

      {error ? (
        <View accessibilityRole="alert" style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {fees ? (
        <View style={styles.panel}>
          <View>
            <Text style={styles.panelTitle}>Your fee records</Text>
            <Text style={styles.panelSubtitle}>
              Only fees linked to your Student account are shown.
            </Text>
          </View>
          {fees.length ? (
            fees.map((fee) => (
              <View key={fee.id} style={styles.feeCard}>
                <View style={styles.feeHeader}>
                  <View style={styles.feeCopy}>
                    <Text style={styles.feeDescription}>{fee.description}</Text>
                    <Text style={styles.feeDate}>
                      Recorded {formatDate(fee.createdAt)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      fee.status === "paid"
                        ? styles.paidBadge
                        : styles.unpaidBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        fee.status === "paid"
                          ? styles.paidText
                          : styles.unpaidText,
                      ]}
                    >
                      {fee.outstandingAmount === 0 && fee.paidAmount > 0 ? "Paid" : fee.paidAmount > 0 ? "Partially paid" : "Outstanding"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.amount}>₹{fee.netAmount.toFixed(2)}</Text>
                <Text style={styles.receiptDetail}>Paid ₹{fee.paidAmount.toFixed(2)} · Outstanding ₹{fee.outstandingAmount.toFixed(2)}</Text>
                {fee.receiptReference && fee.paidAt ? (
                  <View style={styles.receipt}>
                    <Text style={styles.receiptTitle}>Payment receipt</Text>
                    <Text style={styles.receiptDetail}>
                      Confirmed {formatDate(fee.paidAt)}
                    </Text>
                    <Text style={styles.receiptDetail}>
                      Reference: {fee.receiptReference}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      disabled={printingId === fee.id}
                      onPress={() => void printReceipt(fee)}
                      style={styles.printButton}
                    >
                      <Text style={styles.printButtonText}>
                        {printingId === fee.id ? "Preparing…" : "Print receipt"}
                      </Text>
                    </Pressable>
                  </View>
                ) : fee.status === "paid" ? (
                  <Text style={styles.receiptPending}>
                    Receipt details are unavailable for this confirmed payment.
                  </Text>
                ) : (
                  <Text style={styles.receiptPending}>
                    A receipt is available after payment is confirmed.
                  </Text>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyMark}>···</Text>
              <Text style={styles.emptyText}>
                No fee records are available for your account yet.
              </Text>
            </View>
          )}
        </View>
      ) : error ? null : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <ActivityIndicator color={studentColors.primary} />
          <Text style={styles.description}>Loading your fee records…</Text>
        </View>
      )}

      <Text style={styles.footer}>
        Fee records are read-only. Contact the institute if you have a question
        about a payment.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: 13,
    padding: studentColors.spacing.lg,
    paddingBottom: 30,
    backgroundColor: studentColors.background,
  },
  topbar: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topbarButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 9,
    backgroundColor: studentColors.white,
  },
  topbarButtonText: { color: studentColors.textSecondary, fontSize: 10, fontWeight: "600" },
  heading: { gap: 5, paddingVertical: 5 },
  eyebrow: {
    color: studentColors.primary,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  title: { color: studentColors.text, fontSize: studentColors.pageTitle, fontWeight: "700" },
  description: { color: studentColors.muted, fontSize: 11, lineHeight: 17 },
  panel: {
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  panelTitle: { color: studentColors.text, fontSize: 13, fontWeight: "700" },
  panelSubtitle: { color: studentColors.muted, fontSize: 8, lineHeight: 13 },
  feeCard: {
    gap: 9,
    padding: 11,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  feeHeader: { flexDirection: "row", justifyContent: "space-between", gap: studentColors.spacing.sm },
  feeCopy: { flex: 1, minWidth: 0, gap: studentColors.spacing.xs },
  feeDescription: { color: studentColors.text, fontSize: 10, fontWeight: "700" },
  feeDate: { color: studentColors.muted, fontSize: 8 },
  amount: { color: studentColors.text, fontSize: 16, fontWeight: "700" },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: studentColors.spacing.sm,
    paddingVertical: 5,
    borderRadius: 12,
  },
  paidBadge: { backgroundColor: "#e9f8ef" },
  unpaidBadge: { backgroundColor: "#fff4e5" },
  statusText: { fontSize: 8, fontWeight: "700" },
  paidText: { color: "#147a45" },
  unpaidText: { color: "#9a5b00" },
  receipt: {
    gap: 5,
    padding: 9,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 8,
    backgroundColor: studentColors.white,
  },
  receiptTitle: { color: studentColors.textSecondary, fontSize: 9, fontWeight: "700" },
  receiptDetail: { color: studentColors.muted, fontSize: 8, lineHeight: 13 },
  printButton: {
    alignSelf: "flex-start",
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: "#c9c8fb",
    borderRadius: 8,
    backgroundColor: "#f7f6ff",
  },
  printButtonText: { color: studentColors.primaryStrong, fontSize: 9, fontWeight: "700" },
  receiptPending: { color: studentColors.muted, fontSize: 8, lineHeight: 13 },
  emptyState: {
    minHeight: 108,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    padding: studentColors.spacing.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: studentColors.borderSubtle,
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  emptyMark: { color: "#7774db", fontSize: 16, fontWeight: "700" },
  emptyText: {
    color: studentColors.muted,
    fontSize: 9,
    lineHeight: 14,
    textAlign: "center",
  },
  statusCard: {
    minHeight: 140,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  errorCard: {
    padding: 11,
    borderWidth: 1,
    borderColor: "#f3c7c3",
    borderRadius: 9,
    backgroundColor: "#fff7f6",
  },
  errorText: { color: "#a83232", fontSize: 10, lineHeight: 15 },
  footer: { paddingVertical: studentColors.spacing.sm, color: studentColors.muted, fontSize: 8, lineHeight: 13 },
});
