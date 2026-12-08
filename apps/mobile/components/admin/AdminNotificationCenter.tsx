import { useEffect, useState } from "react";
import * as Crypto from "expo-crypto";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  deleteDraftNotificationTemplate,
  getAttendanceAlertCandidates,
  getPendingFeeReminderCandidates,
  listAttendanceAlertDrafts,
  listDraftNotificationTemplates,
  listFeeReminderDrafts,
  NOTIFICATION_TEMPLATE_CATEGORIES,
  previewAttendanceAlertTemplate,
  previewFeeReminderTemplate,
  previewNotificationTemplate,
  saveAttendanceAlertDraft,
  saveDraftNotificationTemplate,
  saveFeeReminderDraft,
  validateNotificationTemplate,
  type AdminDataService,
  type AttendanceAlertDraft,
  type AttendanceAlertCandidate,
  type FeeReminderDraft,
  type NotificationCategory,
  type NotificationTemplate,
  type KeyValueStorage,
} from "@coaching-erp/shared";
import type { AdminTheme } from "../../lib/admin-data";

type TemplateDraft = {
  id: string;
  category: NotificationCategory;
  name: string;
  content: string;
  language: string;
};

type Palette = {
  surface: string;
  surfaceMuted: string;
  text: string;
  textStrong: string;
  textMuted: string;
  border: string;
  primary: string;
  successBackground: string;
  successText: string;
  warningBackground: string;
  warningText: string;
  dangerBackground: string;
  dangerText: string;
};

const emptyDraft = (): TemplateDraft => ({
  id: "",
  category: "fee",
  name: "",
  content: "",
  language: "",
});

export default function AdminNotificationCenter({
  service,
  storage,
  theme,
}: {
  service: AdminDataService;
  storage: KeyValueStorage;
  theme: AdminTheme;
}) {
  const palette: Palette = theme === "dark"
    ? {
        surface: "#1e293b",
        surfaceMuted: "#172235",
        text: "#e2e8f0",
        textStrong: "#f8fafc",
        textMuted: "#94a3b8",
        border: "#2b394e",
        primary: "#818cf8",
        successBackground: "#173c34",
        successText: "#a7f3d0",
        warningBackground: "#3b321d",
        warningText: "#fde68a",
        dangerBackground: "#3b202b",
        dangerText: "#fda4af",
      }
    : {
        surface: "#ffffff",
        surfaceMuted: "#f8fafc",
        text: "#334155",
        textStrong: "#172033",
        textMuted: "#667085",
        border: "#e5eaf1",
        primary: "#4f46e5",
        successBackground: "#ecfdf3",
        successText: "#027a48",
        warningBackground: "#fffaeb",
        warningText: "#b54708",
        dangerBackground: "#fef3f2",
        dangerText: "#b42318",
      };
  const styles = createStyles(palette);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [feeCandidates, setFeeCandidates] = useState<
    ReturnType<typeof getPendingFeeReminderCandidates>
  >([]);
  const [attendanceCandidates, setAttendanceCandidates] = useState<
    AttendanceAlertCandidate[]
  >([]);
  const [feeDrafts, setFeeDrafts] = useState<FeeReminderDraft[]>([]);
  const [attendanceDrafts, setAttendanceDrafts] = useState<
    AttendanceAlertDraft[]
  >([]);
  const [feeTemplateId, setFeeTemplateId] = useState("");
  const [attendanceTemplateId, setAttendanceTemplateId] = useState("");
  const [draft, setDraft] = useState<TemplateDraft>(emptyDraft);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function reload() {
    try {
      const students = service.students.list();
      const fees = service.fees.list();
      const records = service.attendanceRecords.list();
      const sessions = service.attendanceSessions.list();
      const batches = service.batches.list();
      setTemplates(listDraftNotificationTemplates(storage));
      setFeeDrafts(listFeeReminderDrafts(storage));
      setAttendanceDrafts(listAttendanceAlertDrafts(storage));
      setFeeCandidates(getPendingFeeReminderCandidates(fees, students));
      setAttendanceCandidates(
        getAttendanceAlertCandidates(records, sessions, batches, students),
      );
      setError("");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Local notification drafts could not be loaded.",
      );
    }
  }

  useEffect(() => {
    reload();
  }, [service, storage]);

  const feeTemplates = templates.filter(({ category }) => category === "fee");
  const attendanceTemplates = templates.filter(
    ({ category }) => category === "attendance",
  );
  const selectedFeeTemplate =
    feeTemplates.find(({ id }) => id === feeTemplateId) ?? feeTemplates[0];
  const selectedAttendanceTemplate =
    attendanceTemplates.find(({ id }) => id === attendanceTemplateId) ??
    attendanceTemplates[0];
  const templatePreview = previewNotificationTemplate(draft.content);
  const templateValidation = validateNotificationTemplate(draft);

  function saveTemplate() {
    if (templateValidation) {
      setError(templateValidation);
      setNotice("");
      return;
    }
    try {
      saveDraftNotificationTemplate(storage, {
        ...draft,
        id: draft.id || Crypto.randomUUID(),
      });
      setDraft(emptyDraft());
      setNotice("DEMO template draft saved on this device. Nothing was sent.");
      setError("");
      reload();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The DEMO template draft could not be saved.",
      );
      setNotice("");
    }
  }

  function removeTemplate(template: NotificationTemplate) {
    Alert.alert(
      "Delete DEMO draft?",
      "This deletes only the selected local draft template.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            try {
              deleteDraftNotificationTemplate(storage, template.id);
              if (draft.id === template.id) setDraft(emptyDraft());
              setNotice("DEMO template draft deleted from this device.");
              setError("");
              reload();
            } catch (caught) {
              setError(
                caught instanceof Error
                  ? caught.message
                  : "The DEMO template draft could not be deleted.",
              );
              setNotice("");
            }
          },
        },
      ],
    );
  }

  function saveFeeDraft(candidate: (typeof feeCandidates)[number]) {
    if (!selectedFeeTemplate) return;
    try {
      saveFeeReminderDraft(
        storage,
        candidate.fee,
        candidate.student,
        selectedFeeTemplate,
      );
      setNotice("DEMO fee reminder draft saved locally. Nothing was sent.");
      setError("");
      reload();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The DEMO fee reminder draft could not be saved.",
      );
      setNotice("");
    }
  }

  function saveAttendanceDraft(candidate: AttendanceAlertCandidate) {
    if (!selectedAttendanceTemplate) return;
    try {
      saveAttendanceAlertDraft(
        storage,
        candidate,
        selectedAttendanceTemplate,
      );
      setNotice("DEMO attendance alert draft saved locally. Nothing was sent.");
      setError("");
      reload();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The DEMO attendance alert draft could not be saved.",
      );
      setNotice("");
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      style={styles.scroll}
    >
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>DEMO · Local only</Text>
        <Text style={styles.bannerText}>
          Drafts and previews are saved on this device. No message is sent.
        </Text>
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {notice ? <Text accessibilityRole="status" style={styles.notice}>{notice}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Message template drafts</Text>
        <Text style={styles.helper}>
          Add only wording approved by the institute. Templates remain drafts.
        </Text>
        {templates.length ? templates.map((template) => (
          <View key={template.id} style={styles.templateRow}>
            <View style={styles.grow}>
              <Text style={styles.itemTitle}>{template.name}</Text>
              <Text style={styles.itemMeta}>
                {template.category} · {template.language} · DEMO Draft
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setDraft({
                  id: template.id,
                  category: template.category,
                  name: template.name,
                  content: template.content,
                  language: template.language,
                });
                setError("");
                setNotice("");
              }}
              style={styles.smallButton}
            >
              <Text style={styles.smallButtonText}>Edit</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => removeTemplate(template)}
              style={[styles.smallButton, styles.deleteButton]}
            >
              <Text style={[styles.smallButtonText, styles.deleteText]}>
                Delete
              </Text>
            </Pressable>
          </View>
        )) : (
          <Text style={styles.helper}>No DEMO draft templates are saved.</Text>
        )}

        <Text style={styles.fieldLabel}>
          {draft.id ? "Edit draft template" : "Create draft template"}
        </Text>
        <TextInput
          accessibilityLabel="Template name"
          onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
          placeholder="Template name"
          placeholderTextColor={palette.textMuted}
          style={styles.input}
          value={draft.name}
        />
        <View style={styles.chipRow}>
          {NOTIFICATION_TEMPLATE_CATEGORIES.map(({ category, label }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: draft.category === category }}
              key={category}
              onPress={() => setDraft((current) => ({ ...current, category }))}
              style={[
                styles.chip,
                draft.category === category && styles.selectedChip,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  draft.category === category && styles.selectedChipText,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          accessibilityLabel="Template language"
          onChangeText={(language) =>
            setDraft((current) => ({ ...current, language }))
          }
          placeholder="Language"
          placeholderTextColor={palette.textMuted}
          style={styles.input}
          value={draft.language}
        />
        <TextInput
          accessibilityLabel="Message content"
          multiline
          onChangeText={(content) =>
            setDraft((current) => ({ ...current, content }))
          }
          placeholder="Enter institute-approved wording"
          placeholderTextColor={palette.textMuted}
          style={[styles.input, styles.multiline]}
          value={draft.content}
        />
        <View style={styles.preview}>
          <Text style={styles.itemTitle}>DEMO preview · Draft only</Text>
          <Text style={styles.itemText}>
            {templatePreview.message || "Your draft preview will appear here."}
          </Text>
          <Text style={styles.itemMeta}>
            {templatePreview.placeholders.length
              ? `Unresolved placeholders: ${templatePreview.placeholders
                  .map((item) => `{{${item}}}`)
                  .join(", ")}`
              : "Nothing will be sent."}
          </Text>
        </View>
        {templateValidation ? (
          <Text style={styles.helper}>{templateValidation}</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={Boolean(templateValidation)}
          onPress={saveTemplate}
          style={[
            styles.primaryButton,
            Boolean(templateValidation) && styles.disabledButton,
          ]}
        >
          <Text style={styles.primaryButtonText}>Save DEMO draft</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Fee reminder drafts</Text>
        <Text style={styles.helper}>
          DEMO candidates use existing unpaid fees only. No due-date rule or
          partial balance is inferred.
        </Text>
        {feeCandidates.length ? feeCandidates.map((candidate) => {
          const preview = selectedFeeTemplate
            ? previewFeeReminderTemplate(selectedFeeTemplate, candidate)
            : null;
          return (
            <View key={candidate.fee.id} style={styles.eventRow}>
              <Text style={styles.itemTitle}>
                {candidate.student.displayName} · {candidate.fee.description}
              </Text>
              <Text style={styles.itemMeta}>
                Unpaid amount ₹{candidate.balanceAmount}
              </Text>
              {feeTemplates.map((template) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: selectedFeeTemplate?.id === template.id,
                  }}
                  key={template.id}
                  onPress={() => setFeeTemplateId(template.id)}
                  style={[
                    styles.chip,
                    selectedFeeTemplate?.id === template.id && styles.selectedChip,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedFeeTemplate?.id === template.id &&
                        styles.selectedChipText,
                    ]}
                  >
                    {template.name} · {template.language}
                  </Text>
                </Pressable>
              ))}
              {preview ? (
                <View style={styles.preview}>
                  <Text style={styles.itemTitle}>DEMO preview · Not sent</Text>
                  <Text style={styles.itemText}>{preview.message}</Text>
                  {preview.unresolvedPlaceholders.length ? (
                    <Text style={styles.itemMeta}>
                      Unresolved: {preview.unresolvedPlaceholders.join(", ")}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Text style={styles.helper}>
                  Create a Fee Reminder template draft to preview this item.
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={!selectedFeeTemplate}
                onPress={() => saveFeeDraft(candidate)}
                style={[
                  styles.primaryButton,
                  !selectedFeeTemplate && styles.disabledButton,
                ]}
              >
                <Text style={styles.primaryButtonText}>
                  Save DEMO reminder draft
                </Text>
              </Pressable>
            </View>
          );
        }) : (
          <Text style={styles.helper}>No eligible unpaid fee records.</Text>
        )}
        <Text style={styles.fieldLabel}>Saved local DEMO drafts</Text>
        {feeDrafts.length ? feeDrafts.map((item) => (
          <Text key={item.id} style={styles.itemMeta}>
            Draft · Fee reference saved locally
          </Text>
        )) : <Text style={styles.helper}>No reminder drafts saved.</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Attendance alert drafts</Text>
        <Text style={styles.helper}>
          DEMO review of existing linked marks only. Trigger rules and
          recipients are not inferred; saving does not notify anyone.
        </Text>
        {attendanceCandidates.length ? attendanceCandidates.map((candidate) => {
          const preview = selectedAttendanceTemplate
            ? previewAttendanceAlertTemplate(
                selectedAttendanceTemplate,
                candidate,
              )
            : null;
          return (
            <View key={candidate.attendance.id} style={styles.eventRow}>
              <Text style={styles.itemTitle}>
                {candidate.attendance.status === "present" ? "Present" : "Absent"} ·{" "}
                {candidate.session.date}
              </Text>
              <Text style={styles.itemMeta}>
                {candidate.batch.name} · {candidate.session.topic || "Session"}
              </Text>
              {attendanceTemplates.map((template) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: selectedAttendanceTemplate?.id === template.id,
                  }}
                  key={template.id}
                  onPress={() => setAttendanceTemplateId(template.id)}
                  style={[
                    styles.chip,
                    selectedAttendanceTemplate?.id === template.id &&
                      styles.selectedChip,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedAttendanceTemplate?.id === template.id &&
                        styles.selectedChipText,
                    ]}
                  >
                    {template.name} · {template.language}
                  </Text>
                </Pressable>
              ))}
              {preview ? (
                <View style={styles.preview}>
                  <Text style={styles.itemTitle}>DEMO preview · Not sent</Text>
                  <Text style={styles.itemText}>{preview.message}</Text>
                  {preview.unresolvedPlaceholders.length ? (
                    <Text style={styles.itemMeta}>
                      Unresolved: {preview.unresolvedPlaceholders.join(", ")}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Text style={styles.helper}>
                  Create an Attendance Alert template draft to preview this item.
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={!selectedAttendanceTemplate}
                onPress={() => saveAttendanceDraft(candidate)}
                style={[
                  styles.primaryButton,
                  !selectedAttendanceTemplate && styles.disabledButton,
                ]}
              >
                <Text style={styles.primaryButtonText}>
                  Save DEMO alert draft
                </Text>
              </Pressable>
            </View>
          );
        }) : (
          <Text style={styles.helper}>
            No linked attendance marks are available for review.
          </Text>
        )}
        <Text style={styles.fieldLabel}>Saved local DEMO drafts</Text>
        {attendanceDrafts.length ? attendanceDrafts.map((item) => (
          <Text key={item.id} style={styles.itemMeta}>
            Draft · Attendance reference saved locally
          </Text>
        )) : <Text style={styles.helper}>No alert drafts saved.</Text>}
      </View>
    </ScrollView>
  );
}

function createStyles(palette: Palette) {
  return StyleSheet.create({
    scroll: { flexShrink: 1, maxHeight: 640 },
    content: { gap: 12, paddingBottom: 8 },
    banner: {
      backgroundColor: palette.warningBackground,
      borderColor: palette.border,
      borderRadius: 10,
      borderWidth: 1,
      gap: 4,
      padding: 12,
    },
    bannerTitle: { color: palette.warningText, fontSize: 13, fontWeight: "800" },
    bannerText: { color: palette.text, fontSize: 12, lineHeight: 18 },
    card: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 12,
      borderWidth: 1,
      gap: 10,
      padding: 12,
    },
    sectionTitle: { color: palette.textStrong, fontSize: 15, fontWeight: "800" },
    fieldLabel: {
      color: palette.textStrong,
      fontSize: 12,
      fontWeight: "700",
      marginTop: 4,
    },
    helper: { color: palette.textMuted, fontSize: 11, lineHeight: 17 },
    itemTitle: { color: palette.textStrong, fontSize: 12, fontWeight: "700" },
    itemText: { color: palette.text, fontSize: 12, lineHeight: 18 },
    itemMeta: { color: palette.textMuted, fontSize: 10, lineHeight: 15 },
    templateRow: {
      alignItems: "center",
      borderBottomColor: palette.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      paddingVertical: 8,
    },
    grow: { flex: 1, minWidth: 120 },
    eventRow: {
      borderTopColor: palette.border,
      borderTopWidth: 1,
      gap: 8,
      paddingTop: 10,
    },
    input: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      color: palette.text,
      fontSize: 12,
      minHeight: 40,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    multiline: { minHeight: 88, textAlignVertical: "top" },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 18,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    selectedChip: { backgroundColor: palette.primary, borderColor: palette.primary },
    chipText: { color: palette.text, fontSize: 10, fontWeight: "600" },
    selectedChipText: { color: "#ffffff" },
    preview: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      gap: 5,
      padding: 10,
    },
    primaryButton: {
      alignItems: "center",
      backgroundColor: palette.primary,
      borderRadius: 8,
      justifyContent: "center",
      minHeight: 40,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    primaryButtonText: { color: "#ffffff", fontSize: 11, fontWeight: "800" },
    disabledButton: { opacity: 0.45 },
    smallButton: {
      alignItems: "center",
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 7,
      borderWidth: 1,
      minHeight: 32,
      justifyContent: "center",
      paddingHorizontal: 9,
      paddingVertical: 5,
    },
    smallButtonText: { color: palette.text, fontSize: 10, fontWeight: "700" },
    deleteButton: { backgroundColor: palette.dangerBackground },
    deleteText: { color: palette.dangerText },
    error: {
      backgroundColor: palette.dangerBackground,
      borderRadius: 8,
      color: palette.dangerText,
      fontSize: 11,
      padding: 10,
    },
    notice: {
      backgroundColor: palette.successBackground,
      borderRadius: 8,
      color: palette.successText,
      fontSize: 11,
      padding: 10,
    },
  });
}
