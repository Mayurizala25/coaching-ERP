import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import type { AdminTheme } from "../lib/admin-data";
import type { MobilePortalSession } from "../lib/portal-auth";
import {
  finishLoginTiming,
  loginTimingNow,
} from "../lib/login-timing";
import {
  getCurrentPortalSession,
  signInPortalUser,
  signOutPortalUser,
} from "../lib/portal-auth";
import LocalLoginScreen from "../components/auth/LocalLoginScreen";

const AdminPortal = lazy(() => import("../components/admin/AdminPortal"));
const TeacherPortal = lazy(() => import("../components/teacher/TeacherPortal"));
const StudentPortalFoundation = lazy(
  () => import("../components/student/StudentPortalFoundation"),
);

type AuthInitialization = {
  session: MobilePortalSession | null;
  error: string;
  theme: AdminTheme | null;
};

type AuthRuntime = {
  mobileData: typeof import("../lib/admin-data");
  service: ReturnType<
    typeof import("../lib/admin-data").createMobileAdminDataService
  >;
};

let portalRuntimePromise: Promise<AuthRuntime> | null = null;

function loadPortalRuntime(): Promise<AuthRuntime> {
  const startedAt = loginTimingNow();
  return (portalRuntimePromise ??= import("../lib/admin-data").then((mobileData) => {
    const serviceStartedAt = loginTimingNow();
    const service = mobileData.createMobileAdminDataService();
    finishLoginTiming("sqlite_admin_service_initialize", serviceStartedAt);
    if (__DEV__) {
      const studentSeedStartedAt = loginTimingNow();
      mobileData.ensureDemoStudentData(service);
      finishLoginTiming("demo_student_seed", studentSeedStartedAt);
    }
    finishLoginTiming("auth_runtime_initialize", startedAt);
    return { mobileData, service };
  }));
}

async function initializeAuth(): Promise<AuthInitialization> {
  try {
    const session = await getCurrentPortalSession();
    if (session) {
      if (session.authSource === "supabase") {
        return {
          session,
          error: "",
          theme: "dark",
        };
      }

      const { mobileData } = await loadPortalRuntime();
      let theme: AdminTheme | null = null;
      let error = "";
      try {
        theme =
          session.role === "admin"
            ? mobileData.readMobileAdminTheme()
            : session.role === "teacher"
              ? mobileData.readMobileTeacherTheme()
              : "dark";
      } catch (caught) {
        error =
          caught instanceof Error
            ? caught.message
            : "Unable to load the saved theme preference.";
      }
      return {
        session,
        error,
        theme,
      };
    }
    return {
      session: null,
      error: "",
      theme: null,
    };
  } catch (caught) {
    return {
      session: null,
      error:
        caught instanceof Error
          ? caught.message
          : "Unable to restore your local demo session.",
      theme: null,
    };
  }
}

export default function HomeScreen() {
  const [session, setSession] = useState<MobilePortalSession | null>(null);
  const [authError, setAuthError] = useState("");
  const [statusBarTheme, setStatusBarTheme] = useState<AdminTheme>("dark");
  const initializationRef = useRef<Promise<AuthInitialization> | null>(null);
  const signInStartedAtRef = useRef<number | null>(null);
  const dashboardRedirectStartedAtRef = useRef<number | null>(null);
  const dashboardRoleRef = useRef<MobilePortalSession["role"] | null>(null);

  const onDashboardReady = useCallback(() => {
    const redirectStartedAt = dashboardRedirectStartedAtRef.current;
    if (redirectStartedAt === null) return;
    finishLoginTiming(
      `dashboard_ready_${dashboardRoleRef.current ?? "unknown"}`,
      redirectStartedAt,
    );
    const signInStartedAt = signInStartedAtRef.current;
    if (signInStartedAt !== null) {
      finishLoginTiming("login_to_dashboard_ready", signInStartedAt);
    }
    dashboardRedirectStartedAtRef.current = null;
    signInStartedAtRef.current = null;
  }, []);

  useEffect(() => {
    let active = true;
    const initialization =
      (initializationRef.current ??= initializeAuth());
    void initialization.then((result) => {
      if (!active) return;
      setAuthError(result.error);
      if (result.session) {
        setSession(result.session);
        setStatusBarTheme(result.theme ?? "dark");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function signIn(email: string, password: string) {
    signInStartedAtRef.current = loginTimingNow();
    const authenticationStartedAt = loginTimingNow();
    const nextSession = await signInPortalUser(email, password);
    finishLoginTiming("portal_authentication_and_role_check", authenticationStartedAt);
    setSession(nextSession);
    setAuthError("");
    if (nextSession.authSource === "local-demo") {
      const { mobileData } = await loadPortalRuntime();
      dashboardRoleRef.current = nextSession.role;
      dashboardRedirectStartedAtRef.current = loginTimingNow();
      setStatusBarTheme(
        nextSession.role === "admin"
          ? mobileData.readMobileAdminTheme()
          : nextSession.role === "teacher"
            ? mobileData.readMobileTeacherTheme()
            : "dark",
      );
      return;
    }

    setStatusBarTheme("dark");
  }

  async function signOut() {
    try {
      await signOutPortalUser();
      initializationRef.current = Promise.resolve({
        session: null,
        error: "",
        theme: null,
      });
      setSession(null);
      setAuthError("");
    } catch (caught) {
      Alert.alert(
        "Sign out failed",
        caught instanceof Error ? caught.message : "Unable to clear the local session.",
      );
    }
  }

  return (
    <View style={{ flex: 1 }}>
      {session?.authSource === "supabase" ? (
        <SupabasePortalPending onSignOut={signOut} />
      ) : session?.role === "admin" ? (
        <Suspense fallback={<PortalLoading />}>
          <AdminPortal
            onReady={onDashboardReady}
            onLogout={signOut}
            onThemeChange={setStatusBarTheme}
            userId={session.email}
          />
        </Suspense>
      ) : session?.role === "teacher" && session.teacherId ? (
        <Suspense fallback={<PortalLoading />}>
          <TeacherPortal
            onReady={onDashboardReady}
            onLogout={signOut}
            onThemeChange={setStatusBarTheme}
            teacherId={session.teacherId}
          />
        </Suspense>
      ) : session?.role === "student" && session.studentId ? (
        <Suspense fallback={<PortalLoading />}>
          <StudentPortalFoundation
            onLogout={signOut}
            onReady={onDashboardReady}
            studentId={session.studentId}
          />
        </Suspense>
      ) : (
        <LocalLoginScreen
          error={authError}
          onClearError={() => setAuthError("")}
          onSubmit={signIn}
        />
      )}
      <StatusBar style={statusBarTheme === "dark" ? "light" : "dark"} />
    </View>
  );
}

function SupabasePortalPending({
  onSignOut,
}: {
  onSignOut: () => Promise<void>;
}) {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        gap: 20,
        padding: 28,
        backgroundColor: "#0a1020",
      }}
    >
      <Text style={{ color: "#f8fafc", fontSize: 24, fontWeight: "700" }}>
        Account verified
      </Text>
      <Text style={{ color: "#cbd5e1", fontSize: 16, lineHeight: 24 }}>
        Shared ERP data is not connected yet. Business records remain local,
        so this account cannot open local demo records.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void onSignOut()}
        style={{
          alignItems: "center",
          borderRadius: 12,
          backgroundColor: "#a5b4fc",
          padding: 14,
        }}
      >
        <Text style={{ color: "#10132a", fontSize: 16, fontWeight: "700" }}>
          Sign out
        </Text>
      </Pressable>
    </View>
  );
}

function PortalLoading() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        backgroundColor: "#0f172a",
      }}
    >
      <ActivityIndicator color="#818cf8" size="large" />
      <Text style={{ color: "#f8fafc", fontSize: 14 }}>
        Loading your portal…
      </Text>
    </View>
  );
}
