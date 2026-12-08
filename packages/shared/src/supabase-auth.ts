import type { SupabaseClient } from "@supabase/supabase-js";

export type PortalRole = "admin" | "teacher" | "student";

export interface VerifiedPortalUser {
  id: string;
  email: string;
  role: PortalRole;
}

export class PortalAuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PortalAuthorizationError";
  }
}

function roleFromDatabase(value: unknown): PortalRole | null {
  switch (value) {
    case "Admin":
      return "admin";
    case "Teacher":
      return "teacher";
    case "Student":
      return "student";
    default:
      return null;
  }
}

export async function getVerifiedPortalUser(
  client: SupabaseClient,
): Promise<VerifiedPortalUser | null> {
  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();
  if (sessionError) {
    throw new Error("Unable to read your Supabase session. Sign in again.");
  }
  if (!sessionData.session) return null;

  const {
    data: { user },
    error: userError,
  } = await client.auth.getUser();
  if (userError) {
    throw new Error("Unable to validate your Supabase session. Sign in again.");
  }
  if (!user) return null;
  if (!user.email) {
    throw new Error("This Supabase account does not have an email address.");
  }

  const [profileResult, roleResult] = await Promise.all([
    client
      .from("profiles")
      .select("account_state")
      .eq("id", user.id)
      .maybeSingle(),
    client
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (profileResult.error || roleResult.error) {
    throw new Error("Unable to verify your account role. Check your connection and try again.");
  }

  const role = roleFromDatabase(roleResult.data?.role);
  if (profileResult.data?.account_state !== "active" || !role) {
    throw new PortalAuthorizationError(
      "This account is not active or does not have a supported portal role.",
    );
  }

  return { id: user.id, email: user.email, role };
}

export async function getCurrentVerifiedPortalUser(
  client: SupabaseClient,
): Promise<VerifiedPortalUser | null> {
  try {
    return await getVerifiedPortalUser(client);
  } catch (error) {
    if (!(error instanceof PortalAuthorizationError)) throw error;

    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) {
      throw new Error(
        "This account is not authorized and its session could not be cleared.",
        { cause: error },
      );
    }
    throw error;
  }
}

export async function signInWithVerifiedPortalRole(
  client: SupabaseClient,
  email: string,
  password: string,
): Promise<VerifiedPortalUser> {
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(
      error.status === 400
        ? "Invalid email or password."
        : "Unable to reach Supabase Auth. Check your connection and try again.",
    );
  }

  try {
    const user = await getVerifiedPortalUser(client);
    if (!user || user.id !== data.user.id) {
      throw new Error("Unable to verify the signed-in account. Please try again.");
    }
    return user;
  } catch (error) {
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) {
      throw new Error(
        "Sign-in could not be verified and the session could not be cleared.",
        { cause: error },
      );
    }
    throw error;
  }
}
