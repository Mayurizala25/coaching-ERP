import type { AttendanceRecord, FeeRecord } from "./admin-data";

export interface AdminDashboardSummarySource {
  attendanceRecords: readonly AttendanceRecord[];
  feeRecords: readonly FeeRecord[];
}

export interface AdminDashboardSummary {
  fees: {
    paid: { count: number; amount: string };
    unpaid: { count: number; amount: string };
  };
  attendance: {
    presentCount: number;
    absentCount: number;
  };
}

function sumExactAmounts(amounts: readonly string[]) {
  const decimalPlaces = Math.max(
    0,
    ...amounts.map((amount) => amount.split(".")[1]?.length ?? 0),
  );
  const scale = BigInt(10) ** BigInt(decimalPlaces);
  const total = amounts.reduce((sum, amount) => {
    const [whole, fraction = ""] = amount.split(".");
    return (
      sum +
      BigInt(whole) * scale +
      BigInt(fraction.padEnd(decimalPlaces, "0") || "0")
    );
  }, BigInt(0));
  const whole = (total / scale).toString();
  const fraction = (total % scale)
    .toString()
    .padStart(decimalPlaces, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

export function getAdminDashboardSummary(
  source: AdminDashboardSummarySource,
): AdminDashboardSummary {
  const feeSummary = (status: FeeRecord["status"]) => {
    const records = source.feeRecords.filter((fee) => fee.status === status);
    return {
      count: records.length,
      amount: sumExactAmounts(records.map((fee) => fee.amount)),
    };
  };

  return {
    fees: {
      paid: feeSummary("paid"),
      unpaid: feeSummary("unpaid"),
    },
    attendance: {
      presentCount: source.attendanceRecords.filter(
        (record) => record.status === "present",
      ).length,
      absentCount: source.attendanceRecords.filter(
        (record) => record.status === "absent",
      ).length,
    },
  };
}
