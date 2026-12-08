"use client";

import { createContext, useContext } from "react";

import type { TeacherDemoIdentity } from "../../lib/teacher-data";

export const ActiveTeacherIdentityContext =
  createContext<TeacherDemoIdentity | null>(null);

export function useActiveTeacherIdentity() {
  const identity = useContext(ActiveTeacherIdentityContext);
  if (!identity) {
    throw new Error("An active Teacher demo identity is required.");
  }
  return identity;
}
