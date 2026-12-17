"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  getCurrentPortalSession,
  getPortalPath,
  signOutPortalUser,
} from "../../lib/portal-auth";

type StudentDataAccess =
  | "checking"
  | "local-demo"
  | "shared-data-unavailable"
  | "error";

export default function StudentLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const [access, setAccess] = useState<StudentDataAccess>("checking");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getCurrentPortalSession()
      .then((session) => {
        if (!active) return;
        if (!session) {
          router.replace("/login");
          return;
        }
        if (session.role !== "student") {
          router.replace(getPortalPath(session.role));
          return;
        }
        setAccess(
          session.authSource === "supabase"
            ? "shared-data-unavailable"
            : "local-demo",
        );
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(
          caught instanceof Error
            ? caught.message
            : "Unable to verify your Student session.",
        );
        setAccess("error");
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function signOut() {
    try {
      await signOutPortalUser();
      router.replace("/login");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to sign out.",
      );
    }
  }

  if (access === "local-demo") return children;

  return (
    <main
      role={access === "error" ? "alert" : "status"}
      style={{
        display: "grid",
        minHeight: "100dvh",
        alignContent: "center",
        justifyItems: "center",
        gap: "1rem",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      {access === "checking" ? (
        <p>Checking Student session…</p>
      ) : access === "shared-data-unavailable" ? (
        <>
          <h1>Account verified</h1>
          <p>
            Shared Student records are not connected yet. This account cannot
            open the local demo data.
          </p>
          {error && <p role="alert">{error}</p>}
          <button onClick={() => void signOut()} type="button">
            Sign out
          </button>
        </>
      ) : (
        <p>{error}</p>
      )}
    </main>
  );
}
