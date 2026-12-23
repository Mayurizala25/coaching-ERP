import {
  DEMO_ACCOUNT_DEFAULT_PASSWORD,
  DEMO_ACCOUNT_EMAILS,
  DEMO_STUDENT_ADMISSION_NUMBER,
  ensureDemoStudentData,
  type PortalRole,
  type VerifiedPortalUser,
} from "@coaching-erp/shared";
import { createBrowserAdminDataService } from "./admin-data";

export interface WebPortalSession extends VerifiedPortalUser {
  authSource: "local-demo";
  teacherId?: string;
  studentId?: string;
}

type StoredLocalSession = {
  version: 1;
  role: PortalRole;
  email: string;
};

type DemoCredentials = {
  email: string;
  password: string;
};

const LOCAL_SESSION_STORAGE_KEY = "coaching-erp-local-session-v1";
const LEGACY_SESSION_KEYS = [
  "coaching-erp-local-admin-demo-session",
  "coaching-erp-local-teacher-demo-session",
  "coaching-erp-local-student-demo-session",
] as const;

function isPortalRole(value: unknown): value is PortalRole {
  return value === "admin" || value === "teacher" || value === "student";
}

function getDemoCredentialsMap(): Record<PortalRole, DemoCredentials> {
  return {
    admin: {
      email:
        process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL?.trim() ||
        DEMO_ACCOUNT_EMAILS.admin,
      password:
        process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD?.trim() ||
        DEMO_ACCOUNT_DEFAULT_PASSWORD,
    },
    teacher: {
      email:
        process.env.NEXT_PUBLIC_DEMO_TEACHER_EMAIL?.trim() ||
        DEMO_ACCOUNT_EMAILS.teacher,
      password:
        process.env.NEXT_PUBLIC_DEMO_TEACHER_PASSWORD?.trim() ||
        DEMO_ACCOUNT_DEFAULT_PASSWORD,
    },
    student: {
      email:
        process.env.NEXT_PUBLIC_DEMO_STUDENT_EMAIL?.trim() ||
        DEMO_ACCOUNT_EMAILS.student,
      password:
        process.env.NEXT_PUBLIC_DEMO_STUDENT_PASSWORD?.trim() ||
        DEMO_ACCOUNT_DEFAULT_PASSWORD,
    },
  };
}

export function getLocalDemoAccountCredentials(role: PortalRole): DemoCredentials {
  return getDemoCredentialsMap()[role];
}

function clearLegacySessionStorage(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of LEGACY_SESSION_KEYS) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors when clearing legacy keys.
  }
}

function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  clearLegacySessionStorage();
  try {
    window.localStorage.removeItem(LOCAL_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors during sign-out cleanup.
  }
}

function writeStoredSession(session: StoredLocalSession): void {
  if (typeof window === "undefined") return;
  clearLegacySessionStorage();
  window.localStorage.setItem(
    LOCAL_SESSION_STORAGE_KEY,
    JSON.stringify(session),
  );
}

function readStoredSession(): StoredLocalSession | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LOCAL_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }

  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    clearStoredSession();
    return null;
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("version" in parsed) ||
    parsed.version !== 1 ||
    !("role" in parsed) ||
    !isPortalRole(parsed.role) ||
    !("email" in parsed) ||
    typeof parsed.email !== "string"
  ) {
    clearStoredSession();
    return null;
  }

  const expected = getDemoCredentialsMap()[parsed.role];
  if (parsed.email.trim().toLowerCase() !== expected.email.toLowerCase()) {
    clearStoredSession();
    return null;
  }

  return {
    version: 1,
    role: parsed.role,
    email: expected.email,
  };
}

function resolveLocalIdentity(
  role: PortalRole,
  email: string,
): WebPortalSession {
  if (role === "admin") {
    return {
      id: "local-admin-demo",
      email,
      role: "admin",
      authSource: "local-demo",
    };
  }

  const service = createBrowserAdminDataService();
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
    role: "student",
    authSource: "local-demo",
    studentId: matches[0].id,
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

export async function getCurrentPortalSession(): Promise<WebPortalSession | null> {
  const stored = readStoredSession();
  if (!stored) return null;

  try {
    return resolveLocalIdentity(stored.role, stored.email);
  } catch (error) {
    clearStoredSession();
    throw error;
  }
}

export async function signInPortalUser(
  email: string,
  password: string,
): Promise<WebPortalSession> {
  const normalizedEmail = email.trim().toLowerCase();
  const credentials = getDemoCredentialsMap();
  const matchingRoles = (Object.keys(credentials) as PortalRole[]).filter(
    (role) => credentials[role].email.toLowerCase() === normalizedEmail,
  );

  if (matchingRoles.length === 0) {
    throw new Error("Invalid email or password.");
  }
  if (matchingRoles.length > 1) {
    throw new Error("The local demo account configuration is ambiguous.");
  }

  const role = matchingRoles[0];
  const account = credentials[role];
  if (password !== account.password) {
    throw new Error("Invalid email or password.");
  }

  const session = resolveLocalIdentity(role, account.email);
  writeStoredSession({
    version: 1,
    role,
    email: account.email,
  });
  return session;
}

export async function signOutPortalUser(): Promise<void> {
  clearStoredSession();
}
