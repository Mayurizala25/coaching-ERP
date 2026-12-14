import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  buildStudentProfileData,
  type StudentProfileData,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";
import { studentColors } from "./student-colors";

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(value: string) {
  if (!value) return "Not provided";
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(parsed);
}

function displayValue(value: string) {
  return value.trim() || "Not provided";
}

export default function StudentPortalProfile({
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
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const result = buildStudentProfileData(service, studentId);
        if (active) setProfile(result);
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unable to load the Student profile.",
          );
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [studentId]);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="profile" onNavigate={onNavigate} />
        <Pressable
          accessibilityLabel="Back to Student Dashboard"
          accessibilityRole="button"
          onPress={onBack}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>‹  Dashboard</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onLogout}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>Sign out</Text>
        </Pressable>
      </View>

      <View style={styles.pageHeading}>
        <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
        <Text accessibilityRole="header" style={styles.title}>My Profile</Text>
        <Text style={styles.description}>
          Your personal, admission, and course information.
        </Text>
      </View>

      {profile ? (
        <>
          <View style={styles.hero}>
            {profile.student.photoDataUrl ? (
              <Image
                accessibilityLabel={`${profile.student.displayName} profile photo`}
                source={{ uri: profile.student.photoDataUrl }}
                style={styles.avatar}
              />
            ) : (
              <View
                accessibilityLabel="No profile photo on file"
                accessibilityRole="image"
                style={styles.avatar}
              >
                <Text style={styles.avatarText}>
                  {getInitials(profile.student.displayName)}
                </Text>
              </View>
            )}
            <View style={styles.heroCopy}>
              <View style={styles.statusTag}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>
                  {profile.student.accountState === "active"
                    ? "Active account"
                    : profile.student.accountState}
                </Text>
              </View>
              <Text style={styles.name}>{profile.student.displayName}</Text>
              <Text style={styles.heroMeta}>
                {profile.student.admissionNumber || "Admission number not provided"}
              </Text>
            </View>
          </View>

          <View style={styles.readOnlyNotice}>
            <Text style={styles.noticeTitle}>Profile editing is not enabled</Text>
            <Text style={styles.noticeText}>
              The Student-editable field list is awaiting approval. Admission,
              enrollment, account, and security details cannot be changed here.
            </Text>
          </View>

          <ProfilePanel mark="P" title="Personal information">
            <ProfileRow label="Full name" value={profile.student.displayName} />
            <ProfileRow
              label="Date of birth"
              value={formatDate(profile.student.dateOfBirth)}
            />
            <ProfileRow label="Gender" value={displayValue(profile.student.gender)} />
            <ProfileRow
              label="Blood group"
              value={displayValue(profile.student.bloodGroup)}
            />
            <ProfileRow label="Address" value={displayValue(profile.student.address)} />
            <ProfileRow label="City" value={displayValue(profile.student.city)} />
            <ProfileRow label="State" value={displayValue(profile.student.state)} />
            <ProfileRow label="Postal code" value={displayValue(profile.student.pincode)} />
            <ProfileRow
              label="School / institute"
              value={displayValue(profile.student.currentSchool)}
            />
            <ProfileRow
              label="Class / grade"
              value={displayValue(profile.student.currentClass)}
            />
            <ProfileRow
              label="Education board"
              value={displayValue(profile.student.educationBoard)}
            />
          </ProfilePanel>

          <ProfilePanel mark="C" title="Contact details">
            <ProfileRow label="Email address" value={displayValue(profile.student.email)} />
            <ProfileRow label="Phone number" value={displayValue(profile.student.phone)} />
            <Text style={styles.panelNote}>
              Guardian contact details and login credentials are not displayed.
            </Text>
          </ProfilePanel>

          <ProfilePanel mark="A" title="Admission information">
            <ProfileRow
              label="Admission number"
              value={displayValue(profile.student.admissionNumber)}
            />
            <ProfileRow label="Student since" value={formatDate(profile.student.joinDate)} />
          </ProfilePanel>

          <ProfilePanel mark="S" title="Account information">
            <ProfileRow
              label="Account status"
              value={
                profile.student.accountState === "active"
                  ? "Active"
                  : profile.student.accountState
              }
            />
            <ProfileRow label="Portal access" value="Student" />
            <ProfileRow
              label="Account created"
              value={formatDate(profile.student.createdAt)}
            />
            <ProfileRow label="Password and sessions" value="Protected" />
          </ProfilePanel>

          <ProfilePanel mark="E" title="Courses and batches">
            {profile.enrollments.length ? (
              profile.enrollments.map(({ batch, course }) => (
                <View key={batch.id} style={styles.enrollment}>
                  <View style={styles.courseMark}>
                    <Text style={styles.courseMarkText}>
                      {course.name.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.enrollmentCopy}>
                    <Text style={styles.enrollmentTitle}>{course.name}</Text>
                    <Text style={styles.enrollmentMeta}>{batch.name}</Text>
                    <Text style={styles.enrollmentMeta}>
                      {batch.code || course.code || "Enrolled"}
                    </Text>
                    {(batch.startDate || batch.endDate) && (
                      <Text style={styles.enrollmentMeta}>
                        {batch.startDate
                          ? `Starts ${formatDate(batch.startDate)}`
                          : ""}
                        {batch.startDate && batch.endDate ? " · " : ""}
                        {batch.endDate
                          ? `Ends ${formatDate(batch.endDate)}`
                          : ""}
                      </Text>
                    )}
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>
                No course or batch enrollments are linked to your profile.
              </Text>
            )}
          </ProfilePanel>
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.statusTitle}>Profile unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <ActivityIndicator color={studentColors.primary} />
          <Text style={styles.description}>Loading your profile…</Text>
        </View>
      )}
    </ScrollView>
  );
}

function ProfilePanel({
  mark,
  title,
  children,
}: {
  mark: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.panel}>
      <View style={styles.panelHeader}>
        <View style={styles.panelMark}>
          <Text style={styles.panelMarkText}>{mark}</Text>
        </View>
        <Text accessibilityRole="header" style={styles.panelTitle}>{title}</Text>
      </View>
      <View style={styles.rows}>{children}</View>
    </View>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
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
  secondaryButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 9,
    backgroundColor: studentColors.white,
  },
  secondaryButtonText: { color: studentColors.textSecondary, fontSize: 10, fontWeight: "600" },
  pageHeading: { gap: 5, paddingVertical: 5 },
  eyebrow: {
    color: studentColors.primary,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  title: { color: studentColors.text, fontSize: studentColors.pageTitle, fontWeight: "700" },
  description: { color: studentColors.muted, fontSize: 11, lineHeight: 17 },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 15,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  avatar: {
    width: 62,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#eeedff",
    borderRadius: 32,
    backgroundColor: "#e7e7ff",
  },
  avatarText: { color: studentColors.primaryStrong, fontSize: 17, fontWeight: "800" },
  heroCopy: { flex: 1, minWidth: 0, gap: studentColors.spacing.xs },
  statusTag: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: studentColors.spacing.sm,
    paddingVertical: studentColors.spacing.xs,
    borderRadius: 12,
    backgroundColor: "#e8f7ed",
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#187347" },
  statusText: { color: "#187347", fontSize: 9, fontWeight: "700" },
  name: { color: studentColors.text, fontSize: 15, fontWeight: "700" },
  heroMeta: { color: studentColors.muted, fontSize: 9, lineHeight: 14 },
  readOnlyNotice: {
    gap: 5,
    padding: studentColors.spacing.md,
    borderWidth: 1,
    borderColor: "#deddff",
    borderRadius: 10,
    backgroundColor: "#f5f4ff",
  },
  noticeTitle: { color: studentColors.primaryDeep, fontSize: 10, fontWeight: "700" },
  noticeText: { color: studentColors.primaryDeep, fontSize: 9, lineHeight: 14 },
  panel: {
    gap: studentColors.spacing.md,
    padding: 14,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  panelHeader: { flexDirection: "row", alignItems: "center", gap: 9 },
  panelMark: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#eeedff",
  },
  panelMarkText: { color: "#5553bf", fontSize: 10, fontWeight: "800" },
  panelTitle: { color: studentColors.text, fontSize: 12, fontWeight: "700" },
  rows: { gap: 11 },
  row: {
    gap: 3,
    paddingBottom: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: studentColors.border,
  },
  rowLabel: { color: studentColors.muted, fontSize: 9, fontWeight: "600" },
  rowValue: { color: studentColors.text, fontSize: 10, lineHeight: 15 },
  panelNote: { color: studentColors.muted, fontSize: 9, lineHeight: 14 },
  enrollment: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 10,
    backgroundColor: studentColors.surfaceSubtle,
  },
  courseMark: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#e9e9ff",
  },
  courseMarkText: { color: studentColors.primaryStrong, fontSize: 12, fontWeight: "700" },
  enrollmentCopy: { flex: 1, minWidth: 0, gap: 3 },
  enrollmentTitle: { color: studentColors.text, fontSize: 10, fontWeight: "700" },
  enrollmentMeta: { color: studentColors.muted, fontSize: 8, lineHeight: 13 },
  emptyText: { color: studentColors.muted, fontSize: 10, lineHeight: 15 },
  statusCard: {
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    padding: studentColors.spacing.lg,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  statusTitle: { color: studentColors.text, fontSize: 15, fontWeight: "700" },
  error: { color: studentColors.danger, fontSize: 10, lineHeight: 15, textAlign: "center" },
});
