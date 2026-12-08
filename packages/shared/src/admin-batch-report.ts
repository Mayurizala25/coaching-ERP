import type { AdminDataState } from "./admin-data";

export type AdminBatchReportSource = Pick<
  AdminDataState,
  "batches" | "courses" | "enrollments"
>;

export interface AdminBatchReportRow {
  id: string;
  name: string;
  code: string;
  courseName: string;
  startDate: string;
  endDate: string;
  capacity: number;
  enrolledCount: number;
  capacityUtilizationPercent: number | null;
}

export function buildAdminBatchReportRows(
  source: AdminBatchReportSource,
  filteredBatchIds: readonly string[],
): AdminBatchReportRow[] {
  const visibleBatchIds = new Set(filteredBatchIds);
  const courseNames = new Map(
    source.courses.map((course) => [course.id, course.name]),
  );
  const enrollmentCounts = new Map<string, number>();

  for (const enrollment of source.enrollments) {
    if (!visibleBatchIds.has(enrollment.batchId)) continue;
    enrollmentCounts.set(
      enrollment.batchId,
      (enrollmentCounts.get(enrollment.batchId) ?? 0) + 1,
    );
  }

  return source.batches
    .filter(({ id }) => visibleBatchIds.has(id))
    .map((batch) => {
      const enrolledCount = enrollmentCounts.get(batch.id) ?? 0;
      return {
        id: batch.id,
        name: batch.name,
        code: batch.code,
        courseName: courseNames.get(batch.courseId) ?? "Unknown course",
        startDate: batch.startDate,
        endDate: batch.endDate,
        capacity: batch.capacity,
        enrolledCount,
        capacityUtilizationPercent:
          batch.capacity > 0
            ? Math.round((enrolledCount / batch.capacity) * 100)
            : null,
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}
