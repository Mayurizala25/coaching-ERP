import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  buildStudentDashboardData,
  buildStudentTimetableData,
  getStudentResultNotifications,
  type StudentTimetableClass,
  type StudentDashboardData,
  type StudentResultNotification,
} from "@coaching-erp/shared";
import StudentPortalCourses from "./StudentPortalCourses";
import StudentPortalBatches from "./StudentPortalBatches";
import StudentPortalTests from "./StudentPortalTests";
import StudentPortalProfile from "./StudentPortalProfile";
import StudentPortalNotesDownloads from "./StudentPortalNotesDownloads";
import StudentPortalResults from "./StudentPortalResults";
import StudentPortalTimetable from "./StudentPortalTimetable";
import StudentPortalAttendance from "./StudentPortalAttendance";
import StudentPortalFees from "./StudentPortalFees";
import StudentPortalAssignments from "./StudentPortalAssignments";
import StudentPortalLiveClasses from "./StudentPortalLiveClasses";
import StudentPortalNavigation, {
  StudentPortalBottomNavigation,
  type StudentPortalPage,
} from "./StudentPortalNavigation";

type SectionId =
  | "courses"
  | "attendance"
  | "classes"
  | "assignments"
  | "exams"
  | "announcements";

type StudentIconName = React.ComponentProps<typeof Ionicons>["name"];

const quickLinks: {
  id: SectionId;
  label: string;
  icon: StudentIconName;
}[] = [
  { id: "courses", label: "Enrolled courses", icon: "book-outline" },
  { id: "attendance", label: "Attendance", icon: "checkmark-done-outline" },
  { id: "classes", label: "Classes", icon: "time-outline" },
  { id: "assignments", label: "Assignments", icon: "clipboard-outline" },
  { id: "exams", label: "Exams", icon: "document-text-outline" },
  { id: "announcements", label: "Announcements", icon: "megaphone-outline" },
];

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(value: string) {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(parsed);
}

function formatShortDate(value: string) {
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
      }).format(parsed);
}

function formatTime(value: string) {
  if (!value) return "Time to be announced";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

export default function StudentPortalDashboard({
  studentId,
  onLogout,
  onReady,
}: {
  studentId: string;
  onLogout: () => void;
  onReady: () => void;
}) {
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [classSchedule, setClassSchedule] = useState<StudentTimetableClass[]>([]);
  const [classScheduleError, setClassScheduleError] = useState("");
  const [error, setError] = useState("");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCoursesOpen, setIsCoursesOpen] = useState(false);
  const [isBatchesOpen, setIsBatchesOpen] = useState(false);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [isTimetableOpen, setIsTimetableOpen] = useState(false);
  const [isAssignmentsOpen, setIsAssignmentsOpen] = useState(false);
  const [isLiveClassesOpen, setIsLiveClassesOpen] = useState(false);
  const [isTestsOpen, setIsTestsOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const [isFeesOpen, setIsFeesOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [resultNotifications, setResultNotifications] = useState<StudentResultNotification[]>([]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionOffsets = useRef<Partial<Record<SectionId, number>>>({});

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const storage = mobileData.createMobileKeyValueStorage();
        const result = buildStudentDashboardData(
          service,
          studentId,
          new Date(),
          storage,
        );
        if (!active) return;
        setDashboard(result);
        setResultNotifications(
          getStudentResultNotifications(
            service.examResults.listPublishedForStudent(studentId),
          ),
        );
        try {
          const timetable = buildStudentTimetableData(
            service,
            studentId,
            storage,
          );
          setClassSchedule(timetable.classes);
        } catch (caught) {
          if (active) {
            setClassScheduleError(
              caught instanceof Error
                ? caught.message
                : "Unable to load your timetable.",
            );
          }
        }
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unable to load the Student dashboard.",
          );
        }
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [studentId]);

  useEffect(() => {
    if (dashboard) onReady();
  }, [dashboard, onReady]);

  function rememberSection(id: SectionId, event: LayoutChangeEvent) {
    sectionOffsets.current[id] = event.nativeEvent.layout.y;
  }

  function scrollToSection(id: SectionId) {
    const offset = sectionOffsets.current[id];
    if (offset !== undefined) {
      scrollRef.current?.scrollTo({ y: Math.max(0, offset - 12), animated: true });
    }
  }

  const upcomingClasses = classSchedule.filter(
    ({ status }) => status === "Scheduled" || status === "In progress",
  );
  const verifiedUpcomingClassCount = upcomingClasses.filter(
    ({ isDemo }) => !isDemo,
  ).length;
  const verifiedUpcomingExamCount =
    dashboard?.upcomingExams.filter(({ isDemo }) => !isDemo).length ?? 0;

  function navigateTo(page: StudentPortalPage) {
    setIsProfileOpen(page === "profile");
    setIsCoursesOpen(page === "courses");
    setIsBatchesOpen(page === "batches");
    setIsAttendanceOpen(page === "attendance");
    setIsTimetableOpen(page === "timetable");
    setIsAssignmentsOpen(page === "assignments");
    setIsLiveClassesOpen(page === "liveClasses");
    setIsTestsOpen(page === "tests");
    setIsNotesOpen(page === "notes");
    setIsResultsOpen(page === "results");
    setIsFeesOpen(page === "fees");
    setIsNotificationsOpen(page === "notifications");
  }

  if (isCoursesOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalCourses
          onNavigate={navigateTo}
          onBack={() => setIsCoursesOpen(false)}
          onLogout={onLogout}
          onOpenProfile={() => {
            setIsCoursesOpen(false);
            setIsProfileOpen(true);
          }}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="courses" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isBatchesOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalBatches
          onBack={() => setIsBatchesOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="batches" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isAttendanceOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalAttendance
          onBack={() => setIsAttendanceOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="attendance" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isTimetableOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalTimetable
          onBack={() => setIsTimetableOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="timetable" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isAssignmentsOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalAssignments
          onBack={() => setIsAssignmentsOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="assignments" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isLiveClassesOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalLiveClasses
          onBack={() => setIsLiveClassesOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="liveClasses" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isTestsOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalTests
          onBack={() => setIsTestsOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="tests" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isNotesOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalNotesDownloads
          onBack={() => setIsNotesOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="notes" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isResultsOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalResults
          onBack={() => setIsResultsOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="results" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isFeesOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalFees
          onBack={() => setIsFeesOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="fees" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  if (isProfileOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StudentPortalProfile
          onBack={() => setIsProfileOpen(false)}
          onLogout={onLogout}
          onNavigate={navigateTo}
          studentId={studentId}
        />
        <StudentPortalBottomNavigation activePage="profile" onNavigate={navigateTo} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topbar}>
          <StudentPortalNavigation activePage="dashboard" onNavigate={navigateTo} />
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Ionicons color="#fff" name="school-outline" size={21} />
            </View>
            <View>
              <Text style={styles.brandTitle}>Skillora</Text>
              <Text style={styles.brandSubtitle}>Student portal</Text>
            </View>
          </View>
          <View style={styles.topbarActions}>
            <Pressable
              accessibilityLabel="Open notifications"
              accessibilityRole="button"
              onPress={() => setIsNotificationsOpen(true)}
              style={styles.topbarIconButton}
            >
              <Ionicons color="#4b5565" name="notifications-outline" size={19} />
            </Pressable>
            <Pressable
              accessibilityHint="Opens your Student profile"
              accessibilityLabel="My Profile"
              accessibilityRole="button"
              onPress={() => navigateTo("profile")}
              style={styles.profileButton}
            >
              {dashboard?.student.photoDataUrl ? (
                <Image
                  accessibilityLabel={`${dashboard.student.displayName} profile`}
                  source={{ uri: dashboard.student.photoDataUrl }}
                  style={styles.profileButtonImage}
                />
              ) : (
                <Ionicons color="#4b49bf" name="person-outline" size={18} />
              )}
            </Pressable>
            <Pressable
              accessibilityLabel="Sign out"
              accessibilityRole="button"
              onPress={onLogout}
              style={styles.topbarIconButton}
            >
              <Ionicons color="#4b5565" name="log-out-outline" size={19} />
            </Pressable>
          </View>
        </View>

        {dashboard ? (
          <>
            <View style={styles.pageHeading}>
              <Text style={styles.eyebrow}>YOUR LEARNING OVERVIEW</Text>
              <Text style={styles.title}>Student Dashboard</Text>
              <Text style={styles.description}>
                Your courses, progress, and upcoming learning activity.
              </Text>
            </View>

            <View style={styles.profileCard}>
              <View style={styles.profileAvatar}>
                {dashboard.student.photoDataUrl ? (
                  <Image
                    accessibilityLabel={`${dashboard.student.displayName} profile`}
                    source={{ uri: dashboard.student.photoDataUrl }}
                    style={styles.profileAvatarImage}
                  />
                ) : (
                  <Text style={styles.profileAvatarText}>
                    {getInitials(dashboard.student.displayName)}
                  </Text>
                )}
              </View>
              <View style={styles.profileCopy}>
                <Text style={styles.profileLabel}>PROFILE SUMMARY</Text>
                <Text style={styles.profileName}>
                  {dashboard.student.displayName}
                </Text>
                <Text style={styles.profileMeta}>
                  {dashboard.student.currentClass || "Student"}
                  {dashboard.student.currentSchool
                    ? ` · ${dashboard.student.currentSchool}`
                    : ""}
                </Text>
              </View>
              <View style={styles.admissionBox}>
                <Text style={styles.detailLabel}>Admission number</Text>
                <Text style={styles.detailValue}>
                  {dashboard.student.admissionNumber}
                </Text>
              </View>
            </View>

            <View style={styles.metrics}>
              <MetricCard
                icon="checkmark-done-outline"
                label="Attendance"
                value={
                  dashboard.attendance.presentPercentage === null
                    ? "—"
                    : `${dashboard.attendance.presentPercentage}%`
                }
                detail={
                  dashboard.attendance.markedCount
                    ? dashboard.attendance.isDemo
                      ? `${dashboard.attendance.presentCount} of ${dashboard.attendance.markedCount} local demo records`
                      : `${dashboard.attendance.presentCount} of ${dashboard.attendance.markedCount} marked`
                    : "No marks recorded"
                }
                tone="purple"
              />
              <MetricCard
                icon="book-outline"
                label="Courses"
                value={String(dashboard.courses.length)}
                detail={`${dashboard.courses.reduce((count, item) => count + item.batches.length, 0)} batches`}
                tone="blue"
              />
              <MetricCard
                icon="time-outline"
                label="Upcoming classes"
                value={String(verifiedUpcomingClassCount)}
                detail="Recorded sessions only"
                tone="green"
              />
              <MetricCard
                icon="document-text-outline"
                label="Upcoming exams"
                value={String(verifiedUpcomingExamCount)}
                detail="Recorded exams only"
                tone="amber"
              />
            </View>

            <ScrollView
              contentContainerStyle={styles.quickLinks}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {quickLinks.map((item) => (
                <Pressable
                  accessibilityRole="button"
                  key={item.id}
                  onPress={() => {
                    if (item.id === "attendance") {
                      navigateTo("attendance");
                      return;
                    }
                    if (item.id === "assignments") {
                      navigateTo("assignments");
                      return;
                    }
                    scrollToSection(item.id);
                  }}
                  style={styles.quickLink}
                >
                  <Ionicons color="#4b49bf" name={item.icon} size={15} />
                  <Text style={styles.quickLinkText}>{item.label}</Text>
                </Pressable>
              ))}
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsTimetableOpen(true)}
                style={styles.quickLink}
              >
                <Ionicons color="#4b49bf" name="calendar-outline" size={15} />
                <Text style={styles.quickLinkText}>My Timetable</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsCoursesOpen(true)}
                style={styles.quickLink}
              >
                <Ionicons color="#4b49bf" name="book-outline" size={15} />
                <Text style={styles.quickLinkText}>My Courses</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsNotesOpen(true)}
                style={styles.quickLink}
              >
                <Ionicons color="#4b49bf" name="download-outline" size={15} />
                <Text style={styles.quickLinkText}>Notes &amp; Downloads</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsResultsOpen(true)}
                style={styles.quickLink}
              >
                <Ionicons color="#4b49bf" name="document-text-outline" size={15} />
                <Text style={styles.quickLinkText}>Test Results</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsProfileOpen(true)}
                style={styles.quickLink}
              >
                <Ionicons color="#4b49bf" name="person-outline" size={15} />
                <Text style={styles.quickLinkText}>My Profile</Text>
              </Pressable>
            </ScrollView>

            <DashboardPanel
              id="courses"
              title="Enrolled courses"
              subtitle="Courses and batches linked to your Student account"
              onLayout={rememberSection}
            >
              {dashboard.courses.length ? (
                dashboard.courses.map(({ course, batches }) => (
                  <View key={course.id} style={styles.courseCard}>
                    <View style={styles.courseMark}>
                      <Text style={styles.courseMarkText}>
                        {course.name.slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.courseCopy}>
                      <Text style={styles.itemTitle}>{course.name}</Text>
                      <Text style={styles.itemMeta}>
                        {course.code || course.category || "Enrolled course"}
                      </Text>
                      {batches.map((batch) => (
                        <Text key={batch.id} style={styles.batchTag}>
                          {batch.name}
                        </Text>
                      ))}
                    </View>
                  </View>
                ))
              ) : (
                <EmptyState>
                  No courses are linked to your Student account yet.
                </EmptyState>
              )}
            </DashboardPanel>

            <DashboardPanel
              id="attendance"
              title="Attendance"
              subtitle="Your attendance summary"
              onLayout={rememberSection}
            >
              {dashboard.attendance.markedCount ? (
                <View style={styles.attendanceSummary}>
                  <Text style={styles.attendancePercent}>
                    {dashboard.attendance.presentPercentage}%
                  </Text>
                  <Text style={styles.itemMeta}>
                    {dashboard.attendance.presentCount} present ·{" "}
                    {dashboard.attendance.absentCount} absent
                  </Text>
                  <View
                    accessibilityLabel={`${dashboard.attendance.presentPercentage}% attendance`}
                    accessibilityRole="progressbar"
                    accessibilityValue={{
                      min: 0,
                      max: 100,
                      now: dashboard.attendance.presentPercentage ?? 0,
                    }}
                    style={styles.progressTrack}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${dashboard.attendance.presentPercentage}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.caption}>
                    {dashboard.attendance.isDemo
                      ? "Sample figures from local demo data; not actual attendance."
                      : `Based on ${dashboard.attendance.markedCount} recorded sessions.`}
                  </Text>
                </View>
              ) : (
                <EmptyState>
                  Attendance will appear here after a session is recorded for
                  your enrolled batch.
                </EmptyState>
              )}
            </DashboardPanel>

            <DashboardPanel
              id="classes"
              title="Upcoming classes"
              subtitle="Scheduled sessions for your enrolled batches"
              onLayout={rememberSection}
            >
              {classScheduleError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  Timetable unavailable: {classScheduleError}
                </Text>
              ) : upcomingClasses.length ? (
                upcomingClasses.map((classItem) => (
                  <View key={classItem.id} style={styles.activityItem}>
                    <View style={styles.activityDate}>
                      <Text style={styles.activityDateDay}>
                        {classItem.date.slice(8, 10)}
                      </Text>
                      <Text style={styles.activityDateMonth}>
                        {formatDate(classItem.date).split(" ")[1] ?? ""}
                      </Text>
                    </View>
                    <View style={styles.activityCopy}>
                      <Text style={styles.itemTitle}>
                        {classItem.subject || classItem.courseName}
                      </Text>
                      <Text style={styles.itemMeta}>
                        {classItem.courseName} · {classItem.batchName}
                        {classItem.isDemo ? " · Local demo data" : ""}
                      </Text>
                      <Text style={styles.itemMeta}>
                        {formatDate(classItem.date)} · {formatTime(classItem.startTime)}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <EmptyState>
                  No upcoming classes are scheduled for your enrolled batches.
                </EmptyState>
              )}
            </DashboardPanel>

            <DashboardPanel
              id="assignments"
              title="Assignments"
              subtitle="Assignments for your enrolled batches"
              onLayout={rememberSection}
            >
              {dashboard.assignments.length ? (
                dashboard.assignments.map((assignment) => (
                  <View key={assignment.id} style={styles.activityItem}>
                    <View style={styles.activityDate}>
                      <Text style={styles.activityDateDay}>
                        {assignment.dueDate.slice(8, 10)}
                      </Text>
                      <Text style={styles.activityDateMonth}>
                        {formatDate(assignment.dueDate).split(" ")[1] ?? ""}
                      </Text>
                    </View>
                    <View style={styles.activityCopy}>
                      <Text style={styles.itemTitle}>{assignment.title}</Text>
                      <Text style={styles.itemMeta}>
                        {assignment.courseName} · {assignment.batchName}
                        {assignment.isDemo ? " · Local demo data" : ""}
                      </Text>
                      <Text style={styles.itemMeta}>
                        Due {formatShortDate(assignment.dueDate)}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <EmptyState>
                  No assignments are available for your enrolled batches.
                </EmptyState>
              )}
            </DashboardPanel>

            <DashboardPanel
              id="exams"
              title="Upcoming exams"
              subtitle="Scheduled for your enrolled courses or batches"
              onLayout={rememberSection}
            >
              {dashboard.upcomingExams.length ? (
                dashboard.upcomingExams.map(({ exam, courseName, batchName, isDemo }) => (
                  <View key={exam.id} style={styles.activityItem}>
                    <View style={[styles.activityDate, styles.examDate]}>
                      <Text style={styles.activityDateDay}>
                        {exam.examDate.slice(8, 10)}
                      </Text>
                      <Text style={styles.activityDateMonth}>
                        {formatDate(exam.examDate).split(" ")[1] ?? ""}
                      </Text>
                    </View>
                    <View style={styles.activityCopy}>
                      <Text style={styles.itemTitle}>{exam.name}</Text>
                      <Text style={styles.itemMeta}>
                        {courseName}
                        {batchName ? ` · ${batchName}` : ""}
                        {isDemo ? " · Local demo data" : ""}
                      </Text>
                      <Text style={styles.itemMeta}>
                        {formatDate(exam.examDate)} · {formatTime(exam.startTime)}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <EmptyState>
                  No upcoming exams are scheduled for your enrolled courses.
                </EmptyState>
              )}
            </DashboardPanel>

            <DashboardPanel
              id="announcements"
              title="Announcements"
              subtitle="Updates for your learning community"
              onLayout={rememberSection}
            >
              {dashboard.announcements.length ? (
                dashboard.announcements.map((announcement) => (
                  <View key={announcement.id} style={styles.activityItem}>
                    <View style={styles.activityDate}>
                      <Text style={styles.activityDateDay}>
                        {announcement.publishedAt.slice(8, 10)}
                      </Text>
                      <Text style={styles.activityDateMonth}>
                        {formatDate(announcement.publishedAt).split(" ")[1] ?? ""}
                      </Text>
                    </View>
                    <View style={styles.activityCopy}>
                      <Text style={styles.itemTitle}>{announcement.title}</Text>
                      <Text style={styles.itemMeta}>{announcement.message}</Text>
                      <Text style={styles.itemMeta}>
                        {announcement.courseName} · {announcement.batchName}
                        {announcement.isDemo ? " · Local demo data" : ""}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <EmptyState>
                  No announcements are available for your enrolled batches.
                </EmptyState>
              )}
            </DashboardPanel>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Student records are scoped to your account; local demo records are labelled.
              </Text>
            </View>
          </>
        ) : error ? (
          <View accessibilityRole="alert" style={styles.statusCard}>
            <Text style={styles.eyebrow}>STUDENT DASHBOARD</Text>
            <Text style={styles.title}>Dashboard unavailable</Text>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : (
          <View accessibilityRole="progressbar" style={styles.loading}>
            <ActivityIndicator color="#5b5bd6" />
            <Text style={styles.description}>Loading your Student dashboard…</Text>
          </View>
        )}
      </ScrollView>
      <StudentPortalBottomNavigation activePage="dashboard" onNavigate={navigateTo} />
      <Modal
        animationType="fade"
        onRequestClose={() => setIsNotificationsOpen(false)}
        transparent
        visible={isNotificationsOpen}
      >
        <View style={styles.notificationOverlay}>
          <Pressable
            accessibilityLabel="Close notifications"
            onPress={() => setIsNotificationsOpen(false)}
            style={styles.notificationBackdrop}
          />
          <View style={styles.notificationCard}>
            <View style={styles.notificationHeader}>
              <View style={styles.notificationHeading}>
                <Ionicons color="#5756c8" name="notifications-outline" size={19} />
                <Text accessibilityRole="header" style={styles.notificationTitle}>
                  Notifications
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Close notifications"
                accessibilityRole="button"
                onPress={() => setIsNotificationsOpen(false)}
                style={styles.notificationClose}
              >
                <Ionicons color="#748096" name="close-outline" size={20} />
              </Pressable>
            </View>
            {resultNotifications.length ? (
              resultNotifications.map((notification) => (
                <View key={notification.id} style={{ gap: 3 }}>
                  <Text style={styles.notificationTitle}>{notification.title}</Text>
                  <Text style={styles.notificationMessage}>{notification.message}</Text>
                  <Text style={styles.notificationMessage}>In-app update · Available</Text>
                </View>
              ))
            ) : (
              <Text style={styles.notificationMessage}>
                No published result updates are available.
              </Text>
            )}
            <Text style={styles.notificationMessage}>
              Fee reminders, attendance alerts, Parent result notices, and WhatsApp delivery remain blocked until approved rules, consent, templates, and provider configuration are available.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setIsNotificationsOpen(false)}
              style={styles.notificationDone}
            >
              <Text style={styles.notificationDoneText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: StudentIconName;
  label: string;
  value: string;
  detail: string;
  tone: "purple" | "blue" | "green" | "amber";
}) {
  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, styles[`${tone}Icon`]]}>
        <Ionicons color="#5b5bd6" name={icon} size={17} />
      </View>
      <View style={styles.metricCopy}>
        <Text style={styles.metricLabel}>{label}</Text>
        <Text style={styles.metricValue}>{value}</Text>
        <Text numberOfLines={1} style={styles.metricDetail}>{detail}</Text>
      </View>
    </View>
  );
}

function DashboardPanel({
  id,
  title,
  subtitle,
  children,
  onLayout,
}: {
  id: SectionId;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  onLayout: (id: SectionId, event: LayoutChangeEvent) => void;
}) {
  return (
    <View onLayout={(event) => onLayout(id, event)} style={styles.panel}>
      <View style={styles.panelHeader}>
        <Text style={styles.panelTitle}>{title}</Text>
        <Text style={styles.panelSubtitle}>{subtitle}</Text>
      </View>
      {children}
    </View>
  );
}

function EmptyState({ children }: { children: string }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyMark}>
        <Ionicons color="#7774db" name="information-circle-outline" size={18} />
      </View>
      <Text style={styles.emptyText}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f5f7fb" },
  content: {
    flexGrow: 1,
    gap: 14,
    padding: 16,
    paddingBottom: 28,
    backgroundColor: "#f5f7fb",
  },
  topbar: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  topbarActions: { flexDirection: "row", alignItems: "center", gap: 7 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#5b5bd6",
  },
  brandTitle: { color: "#172033", fontSize: 14, fontWeight: "700" },
  brandSubtitle: { marginTop: 2, color: "#748096", fontSize: 10 },
  signOut: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#fff",
  },
  signOutText: { color: "#344054", fontSize: 11, fontWeight: "600" },
  topbarIconButton: {
    width: 36,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#fff",
  },
  profileButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#deddff",
    borderRadius: 18,
    backgroundColor: "#eeedff",
  },
  profileButtonImage: { width: "100%", height: "100%" },
  pageHeading: { gap: 5, paddingVertical: 8 },
  eyebrow: {
    color: "#5b5bd6",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: { color: "#172033", fontSize: 25, fontWeight: "700" },
  description: {
    color: "#748096",
    fontSize: 12,
    lineHeight: 18,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  profileAvatar: {
    width: 43,
    height: 43,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 24,
    backgroundColor: "#e7e7ff",
  },
  profileAvatarText: { color: "#4b49bf", fontSize: 12, fontWeight: "800" },
  profileAvatarImage: { width: "100%", height: "100%" },
  profileCopy: { flex: 1, minWidth: 0 },
  profileLabel: {
    color: "#5b5bd6",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  profileName: {
    marginTop: 3,
    color: "#172033",
    fontSize: 13,
    fontWeight: "700",
  },
  profileMeta: { marginTop: 3, color: "#748096", fontSize: 10 },
  admissionBox: {
    maxWidth: 112,
    alignItems: "flex-end",
    gap: 4,
  },
  detailLabel: { color: "#748096", fontSize: 8, textAlign: "right" },
  detailValue: {
    color: "#172033",
    fontSize: 9,
    fontWeight: "700",
    textAlign: "right",
  },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 9,
  },
  metricCard: {
    width: "48%",
    minHeight: 93,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  metricIcon: {
    width: 29,
    height: 29,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  purpleIcon: { backgroundColor: "#eeeefe" },
  blueIcon: { backgroundColor: "#e4f7fa" },
  greenIcon: { backgroundColor: "#e8f7ed" },
  amberIcon: { backgroundColor: "#fff5df" },
  metricCopy: { flex: 1, minWidth: 0, gap: 3 },
  metricLabel: { color: "#748096", fontSize: 9 },
  metricValue: { color: "#172033", fontSize: 19, fontWeight: "700" },
  metricDetail: { color: "#748096", fontSize: 8 },
  quickLinks: { gap: 8, paddingRight: 4 },
  quickLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#deddff",
    borderRadius: 18,
    backgroundColor: "#f0efff",
  },
  quickLinkText: { color: "#4b49bf", fontSize: 10, fontWeight: "600" },
  panel: {
    gap: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  panelHeader: { gap: 4 },
  panelTitle: { color: "#172033", fontSize: 14, fontWeight: "700" },
  panelSubtitle: { color: "#748096", fontSize: 9, lineHeight: 14 },
  courseCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 10,
    backgroundColor: "#f8f9fd",
  },
  courseMark: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: "#e9e9ff",
  },
  courseMarkText: { color: "#4b49bf", fontSize: 13, fontWeight: "700" },
  courseCopy: { flex: 1, minWidth: 0, gap: 4 },
  itemTitle: { color: "#172033", fontSize: 11, fontWeight: "600" },
  itemMeta: { color: "#748096", fontSize: 9, lineHeight: 14 },
  batchTag: {
    alignSelf: "flex-start",
    marginTop: 2,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    color: "#4b49bf",
    backgroundColor: "#eeedff",
    fontSize: 8,
    fontWeight: "600",
  },
  attendanceSummary: { gap: 8, paddingVertical: 2 },
  attendancePercent: {
    color: "#172033",
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  progressTrack: {
    height: 7,
    overflow: "hidden",
    borderRadius: 5,
    backgroundColor: "#eceef5",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
    backgroundColor: "#6b67df",
  },
  caption: { color: "#748096", fontSize: 9, lineHeight: 14 },
  activityItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 10,
    backgroundColor: "#f8f9fd",
  },
  activityDate: {
    width: 40,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: "#eeedff",
  },
  examDate: { backgroundColor: "#fff3da" },
  activityDateDay: { color: "#4b49bf", fontSize: 13, fontWeight: "700" },
  activityDateMonth: {
    color: "#4b49bf",
    fontSize: 8,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  activityCopy: { flex: 1, minWidth: 0, gap: 3 },
  emptyState: {
    minHeight: 94,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#dce1eb",
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  emptyMark: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#eeeeff",
  },
  emptyText: {
    color: "#748096",
    fontSize: 9,
    lineHeight: 14,
    textAlign: "center",
  },
  footer: { paddingTop: 4, paddingBottom: 10 },
  footerText: { color: "#748096", fontSize: 9, lineHeight: 14 },
  notificationOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  notificationBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.48)",
  },
  notificationCard: {
    width: "100%",
    maxWidth: 360,
    gap: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 14,
    backgroundColor: "#fff",
  },
  notificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  notificationHeading: { flexDirection: "row", alignItems: "center", gap: 8 },
  notificationTitle: { color: "#172033", fontSize: 15, fontWeight: "700" },
  notificationClose: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#f5f7fb",
  },
  notificationMessage: { color: "#748096", fontSize: 12, lineHeight: 18 },
  notificationDone: {
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: "#5756c8",
  },
  notificationDoneText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  statusCard: {
    minHeight: 200,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  error: { color: "#b42318", fontSize: 11, lineHeight: 17, textAlign: "center" },
  loading: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
});
