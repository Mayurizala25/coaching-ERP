import type { ExamResultRecord } from "./admin-data";

export interface StudentResultNotification {
  id: string;
  category: "result";
  title: string;
  message: string;
  channel: "in-app";
  status: "available";
  publishedAt: string;
}

/** Projects each published result into one Student-only in-app update. */
export function getStudentResultNotifications(
  results: readonly ExamResultRecord[],
): StudentResultNotification[] {
  const seen = new Set<string>();
  return results.flatMap((result) => {
    if (
      result.status !== "published" ||
      !result.publishedAt ||
      seen.has(result.id)
    ) {
      return [];
    }
    seen.add(result.id);
    return [{
      id: result.id,
      category: "result" as const,
      title: "Result published",
      message: "Your published result is available in Test Results.",
      channel: "in-app" as const,
      status: "available" as const,
      publishedAt: result.publishedAt,
    }];
  });
}
