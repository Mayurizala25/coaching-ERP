import * as SecureStore from "expo-secure-store";
import {
  DEMO_ACCOUNT_DEFAULT_PASSWORD,
  DEMO_ACCOUNT_EMAILS,
  DEMO_STUDENT_ADMISSION_NUMBER,
  ensureDemoStudentData,
} from "@coaching-erp/shared";
import { createMobileAdminDataService } from "./admin-data";

export type MobilePortalRole = "admin" | "teacher" | "student";
export type MobileAuthSource = "local-demo";

export interface MobilePortalSession {
  id: string;
  email: string;
  role: MobilePortalRole;
  authSource: MobileAuthSource;
  teacherId?: string;
  studentId?: string;
}

type DemoCredentials = { email: string; password: string };
type StoredSession = { version: 1; role: MobilePortalRole; email: string };

const SESSION_KEY = "coaching-erp-mobile-demo-session-v1";

function getDemoCredentials(): Record<MobilePortalRole, DemoCredentials> {
  return {
    admin: {
      email:
        process.env.EXPO_PUBLIC_DEMO_ADMIN_EMAIL?.trim() ||
        DEMO_ACCOUNT_EMAILS.admin,
      password:
        process.env.EXPO_PUBLIC_DEMO_ADMIN_PASSWORD?.trim() ||
        DEMO_ACCOUNT_DEFAULT_PASSWORD,
    },
    teacher: {
      email:
        process.env.EXPO_PUBLIC_DEMO_TEACHER_EMAIL?.trim() ||
        DEMO_ACCOUNT_EMAILS.teacher,
      password:
        process.env.EXPO_PUBLIC_DEMO_TEACHER_PASSWORD?.trim() ||
        DEMO_ACCOUNT_DEFAULT_PASSWORD,
    },
    student: {
      email:
        process.env.EXPO_PUBLIC_DEMO_STUDENT_EMAIL?.trim() ||
        DEMO_ACCOUNT_EMAILS.student,
      password:
        process.env.EXPO_PUBLIC_DEMO_STUDENT_PASSWORD?.trim() ||
        DEMO_ACCOUNT_DEFAULT_PASSWORD,
    },
  };
}

export function getMobileDemoAccountEmails(): Record<MobilePortalRole, string> {
  const configured = getDemoCredentials();
  return {
    admin: configured.admin.email,
    teacher: configured.teacher.email,
    student: configured.student.email,
  };
}

export function getMobileDemoAccountCredentials(
  role: MobilePortalRole,
): DemoCredentials {
  return getDemoCredentials()[role];
}

function mapLocalIdentity(
  role: MobilePortalRole,
  email: string,
): MobilePortalSession {
  if (role === "admin") {
    return { id: "local-demo-admin", email, role, authSource: "local-demo" };
  }

  const service = createMobileAdminDataService();
  ensureDemoStudentData(service);

  if (role === "teacher") {
    const matches = service.teachers
      .list()
      .filter(
        (teacher) =>
          teacher.id === "22222222-2222-4222-8222-222222222221" ||
          teacher.displayName.trim() === "Riya Teacher",
      );
    if (matches.length !== 1 || matches[0]?.accountState !== "active") {
      throw new Error("The local Teacher demo identity is unavailable or inactive.");
    }
    return {
      id: matches[0].id,
      email,
      role,
      authSource: "local-demo",
      teacherId: matches[0].id,
    };
  }

  const matches = service.students
    .list()
    .filter(
      ({ admissionNumber }) =>
        admissionNumber === DEMO_STUDENT_ADMISSION_NUMBER,
    );
  if (matches.length !== 1 || matches[0]?.accountState !== "active") {
    throw new Error("The local Student demo identity is unavailable or inactive.");
  }
  return {
    id: matches[0].id,
    email,
    role,
    authSource: "local-demo",
    studentId: matches[0].id,
  };
}

function isMobilePortalRole(value: unknown): value is MobilePortalRole {
  return value === "admin" || value === "teacher" || value === "student";
}

async function restoreStoredSession(): Promise<MobilePortalSession | null> {
  const stored = await SecureStore.getItemAsync(SESSION_KEY);
  if (!stored) return null;

  let session: unknown;
  try {
    session = JSON.parse(stored);
  } catch {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return null;
  }

  if (
    typeof session !== "object" ||
    session === null ||
    !("version" in session) ||
    session.version !== 1 ||
    !("role" in session) ||
    !isMobilePortalRole(session.role) ||
    !("email" in session) ||
    typeof session.email !== "string"
  ) {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return null;
  }

  const saved = session as StoredSession;
  const configured = getDemoCredentials()[saved.role];
  if (configured.email.toLowerCase() !== saved.email.toLowerCase()) {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return null;
  }

  try {
    return mapLocalIdentity(saved.role, configured.email);
  } catch (error) {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    throw error;
  }
}

export async function getCurrentPortalSession(): Promise<MobilePortalSession | null> {
  return restoreStoredSession();
}

export async function signInPortalUser(
  email: string,
  password: string,
): Promise<MobilePortalSession> {
  const normalizedEmail = email.trim().toLowerCase();
  const configured = getDemoCredentials();
  const matches = (Object.keys(configured) as MobilePortalRole[]).filter(
    (role) => configured[role].email.toLowerCase() === normalizedEmail,
  );

  if (matches.length === 0) {
    throw new Error("Invalid email or password.");
  }
  if (matches.length > 1) {
    throw new Error("The local demo account configuration is ambiguous.");
  }

  const demoRole = matches[0];
  const credentials = configured[demoRole];
  if (password !== credentials.password) {
    throw new Error("Invalid email or password.");
  }

  const session = mapLocalIdentity(demoRole, credentials.email);
  const storedSession: StoredSession = {
    version: 1,
    role: demoRole,
    email: session.email,
  };
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(storedSession));
  return session;
}

export async function signOutPortalUser(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export function getPortalPath(role: MobilePortalRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "teacher":
      return "/teacher/dashboard";
    case "student":
      return "/student/dashboard";
  }
}
