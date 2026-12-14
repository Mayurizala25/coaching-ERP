import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { studentColors } from "./student-colors";

export type StudentPortalPage =
  | "dashboard"
  | "courses"
  | "batches"
  | "attendance"
  | "timetable"
  | "assignments"
  | "liveClasses"
  | "notes"
  | "fees"
  | "profile";

type StudentIconName = React.ComponentProps<typeof Ionicons>["name"];

const navigationItems: {
  page: StudentPortalPage;
  label: string;
  icon: StudentIconName;
}[] = [
  { page: "dashboard", label: "Dashboard", icon: "home-outline" },
  { page: "courses", label: "My Courses", icon: "book-outline" },
  { page: "batches", label: "My Batches", icon: "albums-outline" },
  { page: "attendance", label: "Attendance", icon: "checkmark-done-outline" },
  { page: "timetable", label: "My Timetable", icon: "calendar-outline" },
  { page: "assignments", label: "Assignments", icon: "document-text-outline" },
  { page: "liveClasses", label: "Live Classes", icon: "videocam-outline" },
  { page: "notes", label: "Notes & Downloads", icon: "download-outline" },
  { page: "fees", label: "Fees & Receipts", icon: "wallet-outline" },
  { page: "profile", label: "My Profile", icon: "person-outline" },
];

const bottomNavigationItems: {
  page: StudentPortalPage;
  label: string;
  icon: StudentIconName;
}[] = [
  { page: "dashboard", label: "Dashboard", icon: "home-outline" },
  { page: "courses", label: "My Courses", icon: "book-outline" },
  { page: "attendance", label: "Attendance", icon: "checkmark-done-outline" },
  { page: "timetable", label: "My Timetable", icon: "calendar-outline" },
  { page: "profile", label: "My Profile", icon: "person-outline" },
];

export default function StudentPortalNavigation({
  activePage,
  onNavigate,
}: {
  activePage: StudentPortalPage;
  onNavigate: (page: StudentPortalPage) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityLabel="Open Student navigation"
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={styles.menuButton}
      >
        <Ionicons color={studentColors.textSecondary} name="menu-outline" size={22} />
      </Pressable>
      <Modal
        animationType="slide"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
        transparent
        visible={open}
      >
        <View style={styles.drawerRoot}>
          <Pressable
            accessibilityLabel="Close navigation"
            onPress={() => setOpen(false)}
            style={styles.drawerDismiss}
          />
          <SafeAreaView edges={["top", "right", "bottom", "left"]} style={styles.drawer}>
            <View style={styles.drawerBrand}>
              <View style={styles.brandMark}>
                <Ionicons color={studentColors.white} name="school-outline" size={21} />
              </View>
              <View>
                <Text style={styles.brandTitle}>Skillora</Text>
                <Text style={styles.brandSubtitle}>Institute ERP</Text>
              </View>
            </View>
            <View style={styles.identity}>
              <View style={styles.identityMark}>
                <Ionicons color={studentColors.sidebarSelectedText} name="person-outline" size={18} />
              </View>
              <View>
                <Text style={styles.identityTitle}>Student Portal</Text>
                <Text style={styles.identitySubtitle}>Learner access</Text>
              </View>
            </View>
            <Text style={styles.sectionTitle}>MAIN MENU</Text>
            <ScrollView contentContainerStyle={styles.navigationList}>
              {navigationItems.map((item) => {
                const selected = activePage === item.page;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={item.page}
                    onPress={() => {
                      setOpen(false);
                      onNavigate(item.page);
                    }}
                    style={[styles.navigationItem, selected && styles.navigationItemSelected]}
                  >
                    <View style={[styles.navigationMark, selected && styles.navigationMarkSelected]}>
                      <Ionicons
                        color={selected ? studentColors.white : studentColors.sidebarSelectedText}
                        name={item.icon}
                        size={17}
                      />
                    </View>
                    <Text style={[styles.navigationText, selected && styles.navigationTextSelected]}>
                      {item.label}
                    </Text>
                    {selected ? <View style={styles.activeDot} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.drawerFooter}>
              <Text style={styles.footerTitle}>Personal learning space</Text>
              <Text style={styles.footerDetail}>Only your own enrolled Student records are shown.</Text>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </>
  );
}

export function StudentPortalBottomNavigation({
  activePage,
  onNavigate,
}: {
  activePage: StudentPortalPage;
  onNavigate: (page: StudentPortalPage) => void;
}) {
  return (
    <View style={styles.bottomBar}>
      {bottomNavigationItems.map((item) => {
        const selected = activePage === item.page;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={item.page}
            onPress={() => onNavigate(item.page)}
            style={styles.bottomItem}
          >
            <Ionicons
              color={selected ? studentColors.sidebarPrimary : studentColors.muted}
              name={item.icon}
              size={19}
            />
            <Text
              numberOfLines={1}
              style={[styles.bottomText, selected && styles.bottomTextSelected]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  menuButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 10,
    backgroundColor: studentColors.white,
  },
  drawerRoot: { flex: 1, flexDirection: "row" },
  drawerDismiss: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.48)",
  },
  drawer: {
    width: "84%",
    maxWidth: 340,
    flex: 1,
    paddingHorizontal: 14,
    paddingBottom: studentColors.spacing.md,
    backgroundColor: studentColors.sidebar,
  },
  drawerBrand: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: studentColors.spacing.md,
  },
  brandMark: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: studentColors.sidebarPrimary,
  },
  brandTitle: { color: studentColors.sidebarText, fontSize: 14, fontWeight: "700" },
  brandSubtitle: { marginTop: 2, color: studentColors.sidebarMuted, fontSize: 11 },
  identity: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: studentColors.sidebarBorder,
    borderRadius: 10,
    backgroundColor: studentColors.sidebarSurface,
  },
  identityMark: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: studentColors.sidebarAccent,
  },
  identityTitle: { color: studentColors.sidebarText, fontSize: 12, fontWeight: "700" },
  identitySubtitle: { marginTop: 3, color: studentColors.sidebarMuted, fontSize: 10 },
  sectionTitle: {
    marginTop: 20,
    marginBottom: studentColors.spacing.sm,
    color: studentColors.sidebarMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  navigationList: { gap: studentColors.spacing.xs, paddingBottom: 10 },
  navigationItem: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 9,
    borderRadius: 9,
  },
  navigationItemSelected: { backgroundColor: studentColors.sidebarAccent },
  navigationMark: {
    width: 27,
    height: 27,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: studentColors.sidebarHover,
  },
  navigationMarkSelected: { backgroundColor: studentColors.sidebarPrimary },
  navigationText: { flex: 1, color: studentColors.sidebarTextSecondary, fontSize: 12, fontWeight: "600" },
  navigationTextSelected: { color: studentColors.sidebarSelectedText, fontWeight: "700" },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: studentColors.sidebarFocus },
  drawerFooter: {
    gap: 5,
    marginTop: "auto",
    paddingTop: studentColors.spacing.md,
    borderTopWidth: 1,
    borderTopColor: studentColors.sidebarBorder,
  },
  footerTitle: { color: studentColors.sidebarText, fontSize: 12, fontWeight: "700" },
  footerDetail: { color: studentColors.sidebarMuted, fontSize: 10, lineHeight: 15 },
  bottomBar: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: studentColors.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: studentColors.border,
    backgroundColor: studentColors.white,
  },
  bottomItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: 2,
  },
  bottomText: { color: studentColors.muted, fontSize: 8, fontWeight: "600" },
  bottomTextSelected: { color: studentColors.sidebarPrimary, fontWeight: "700" },
});
