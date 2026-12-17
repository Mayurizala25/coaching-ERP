import {
  DEMO_ACCOUNT_EMAILS,
  DEMO_STUDENT_ADMISSION_NUMBER,
  ensureDemoStudentData,
  getCurrentVerifiedPortalUser,
  signInWithVerifiedPortalRole,
  type PortalRole,
  type VerifiedPortalUser,
} from "@coaching-erp/shared";
import { createBrowserAdminDataService } from "./admin-data";
import { getSupabaseClient } from "./supabase";

export interface WebPortalSession extends VerifiedPortalUser {
  authSource: "local-demo" | "supabase";
  teacherId?: string;
  studentId?: string;
}

const LOCAL_ADMIN_DEMO_SESSION_KEY = "coaching-erp-local-admin-demo-session";
const LOCAL_TEACHER_DEMO_SESSION_KEY = "coaching-erp-local-teacher-demo-session";
const LOCAL_STUDENT_DEMO_SESSION_KEY = "coaching-erp-local-student-demo-session";

function getLocalAdminDemoConfig():
  | { email: string; password: string }
  | null {
  if (process.env.NODE_ENV !== "development") return null;

  const email = process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL?.trim();
  const password = process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD?.trim();
  if (!email || !password) return null;

  return { email, password };
}

function getLocalAdminDemoSession(): WebPortalSession | null {
  if (typeof window === "undefined") return null;
  if (!getLocalAdminDemoConfig()) return null;
  if (window.sessionStorage.getItem(LOCAL_ADMIN_DEMO_SESSION_KEY) !== "active") {
    return null;
  }

  return {
    id: "local-admin-demo",
    email: getLocalAdminDemoConfig()?.email ?? "admin.test@gmail.com",
    role: "admin",
    authSource: "local-demo",
  };
}

function getLocalStudentDemoConfig():
  | { email: string; password: string }
  | null {
  if (process.env.NODE_ENV !== "development") return null;

  const email = process.env.NEXT_PUBLIC_DEMO_STUDENT_EMAIL?.trim();
  const password = process.env.NEXT_PUBLIC_DEMO_STUDENT_PASSWORD?.trim();
  if (!email || !password) return null;

  return { email, password };
}

function getLocalTeacherDemoConfig(): { email: string; password: string } | null {
  if (process.env.NODE_ENV !== "development") return null;
  const email = process.env.NEXT_PUBLIC_DEMO_TEACHER_EMAIL?.trim();
  const password = process.env.NEXT_PUBLIC_DEMO_TEACHER_PASSWORD?.trim();
  if (!email || !password) return null;
  return { email, password };
}

function resolveLocalTeacherIdentity(email: string): WebPortalSession {
  const service = createBrowserAdminDataService();
  const matches = service.teachers.list().filter((teacher) =>
    teacher.id === "22222222-2222-4222-8222-222222222221" ||
    teacher.displayName.trim() === "Riya Teacher",
  );
  if (matches.length !== 1 || matches[0]?.accountState !== "active") {
    throw new Error("The local demo Teacher profile is unavailable or inactive.");
  }
  return {
    id: matches[0].id,
    email,
    role: "teacher",
    authSource: "local-demo",
    teacherId: matches[0].id,
  };
}

function getLocalTeacherDemoSession(): WebPortalSession | null {
  if (typeof window === "undefined" || !getLocalTeacherDemoConfig()) return null;
  if (window.sessionStorage.getItem(LOCAL_TEACHER_DEMO_SESSION_KEY) !== "active") return null;
  const config = getLocalTeacherDemoConfig();
  return config ? resolveLocalTeacherIdentity(config.email) : null;
}

async function getLocalStudentDemoSession(): Promise<WebPortalSession | null> {
  if (typeof window === "undefined") return null;
  if (!getLocalStudentDemoConfig()) return null;
  if (window.sessionStorage.getItem(LOCAL_STUDENT_DEMO_SESSION_KEY) !== "active") {
    return null;
  }

  const email = getLocalStudentDemoConfig()?.email;
  if (!email) return null;

  return resolveLocalIdentity({
    id: "local-student-demo",
    email,
    role: "student",
  });
}

async function signInLocalStudentDemo(
  email: string,
  password: string,
): Promise<WebPortalSession | null> {
  const config = getLocalStudentDemoConfig();
  if (!config) return null;
  if (email.trim().toLowerCase() !== config.email.toLowerCase()) return null;
  if (password !== config.password) {
    throw new Error("Invalid local Student demo credentials.");
  }

  window.sessionStorage.setItem(LOCAL_STUDENT_DEMO_SESSION_KEY, "active");
  return resolveLocalIdentity({
    id: "local-student-demo",
    email: config.email,
    role: "student",
  });
}

async function signInLocalTeacherDemo(email: string, password: string): Promise<WebPortalSession | null> {
  const config = getLocalTeacherDemoConfig();
  if (!config || email.trim().toLowerCase() !== config.email.toLowerCase()) return null;
  if (password !== config.password) throw new Error("Invalid local Teacher demo credentials.");
  const session = resolveLocalTeacherIdentity(config.email);
  window.sessionStorage.setItem(LOCAL_TEACHER_DEMO_SESSION_KEY, "active");
  return session;
}

async function signInLocalAdminDemo(
  email: string,
  password: string,
): Promise<WebPortalSession | null> {
  const config = getLocalAdminDemoConfig();
  if (!config) return null;
  if (email.trim().toLowerCase() !== config.email.toLowerCase()) return null;
  if (password !== config.password) {
    throw new Error("Invalid local Admin demo credentials.");
  }

  window.sessionStorage.setItem(LOCAL_ADMIN_DEMO_SESSION_KEY, "active");
  return {
    id: "local-admin-demo",
    email: config.email,
    role: "admin",
    authSource: "local-demo",
  };
}

export function getPortalPath(role: PortalRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "teacher":
      return "/teacher/dashboard";
    case "student":
      return "/student/dashboard";
  }
}

async function mapLocalIdentity(
  user: VerifiedPortalUser,
): Promise<WebPortalSession> {
  if (user.role === "admin") return { ...user, authSource: "local-demo" };

  const service = createBrowserAdminDataService();
  if (process.env.NODE_ENV === "development") ensureDemoStudentData(service);

  if (user.role === "teacher") {
    if (user.email.toLowerCase() !== DEMO_ACCOUNT_EMAILS.teacher.toLowerCase()) {
      throw new Error("This Teacher account is not configured for the local demo portal.");
    }
    const matches = service.teachers
      .list()
      .filter((teacher) => teacher.displayName.trim() === "Riya Teacher");
    if (matches.length !== 1 || matches[0]?.accountState !== "active") {
      throw new Error("The signed-in Teacher has no active local portal identity.");
    }
    return {
      ...user,
      authSource: "local-demo",
      teacherId: matches[0].id,
    };
  }

  if (user.email.toLowerCase() !== DEMO_ACCOUNT_EMAILS.student.toLowerCase()) {
    throw new Error("This Student account is not configured for the local demo portal.");
  }
  const matches = service.students
    .list()
    .filter(({ admissionNumber }) => admissionNumber === DEMO_STUDENT_ADMISSION_NUMBER);
  if (matches.length !== 1 || matches[0]?.accountState !== "active") {
    throw new Error("The local Student demo identity is unavailable or inactive.");
  }
  return {
    ...user,
    authSource: "local-demo",
    studentId: matches[0].id,
  };
}

async function resolveLocalIdentity(
  user: VerifiedPortalUser,
): Promise<WebPortalSession> {
  try {
    return await mapLocalIdentity(user);
  } catch (error) {
    const { error: signOutError } = await getSupabaseClient().auth.signOut();
    if (signOutError) {
      throw new Error(
        "The portal identity could not be verified and the session could not be cleared.",
        { cause: error },
      );
    }
    throw error;
  }
}

export async function getCurrentPortalSession(): Promise<WebPortalSession | null> {
  const localDemoSession = getLocalAdminDemoSession();
  if (localDemoSession) return localDemoSession;
  const localTeacherDemoSession = getLocalTeacherDemoSession();
  if (localTeacherDemoSession) return localTeacherDemoSession;
  const localStudentDemoSession = await getLocalStudentDemoSession();
  if (localStudentDemoSession) return localStudentDemoSession;

  const user = await getCurrentVerifiedPortalUser(getSupabaseClient());
  return user ? { ...user, authSource: "supabase" } : null;
}

export async function signInPortalUser(
  email: string,
  password: string,
): Promise<WebPortalSession> {
  const localDemoSession = await signInLocalAdminDemo(email, password);
  if (localDemoSession) return localDemoSession;
  const localTeacherDemoSession = await signInLocalTeacherDemo(email, password);
  if (localTeacherDemoSession) return localTeacherDemoSession;
  const localStudentDemoSession = await signInLocalStudentDemo(email, password);
  if (localStudentDemoSession) return localStudentDemoSession;

  const user = await signInWithVerifiedPortalRole(
    getSupabaseClient(),
    email,
    password,
  );
  return { ...user, authSource: "supabase" };
}

export async function signOutPortalUser(): Promise<void> {
  if (typeof window !== "undefined") {
    const isLocalAdminDemo = window.sessionStorage.getItem(
      LOCAL_ADMIN_DEMO_SESSION_KEY,
    ) === "active";
    const isLocalStudentDemo = window.sessionStorage.getItem(
      LOCAL_STUDENT_DEMO_SESSION_KEY,
    ) === "active";
    const isLocalTeacherDemo = window.sessionStorage.getItem(
      LOCAL_TEACHER_DEMO_SESSION_KEY,
    ) === "active";
    window.sessionStorage.removeItem(LOCAL_ADMIN_DEMO_SESSION_KEY);
    window.sessionStorage.removeItem(LOCAL_TEACHER_DEMO_SESSION_KEY);
    window.sessionStorage.removeItem(LOCAL_STUDENT_DEMO_SESSION_KEY);
    if (isLocalAdminDemo || isLocalTeacherDemo || isLocalStudentDemo) return;
  }

  const { error } = await getSupabaseClient().auth.signOut();
  if (error) throw new Error("Unable to sign out. Please try again.");
}
