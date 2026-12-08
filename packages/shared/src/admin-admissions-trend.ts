import type { AccountState, StudentRecord } from "./admin-data";

const accountStates: AccountState[] = ["active", "invited", "suspended"];

export interface AdminAdmissionsTrendMonth {
  month: string;
  total: number;
  statusCounts: Record<AccountState, number>;
}

function getValidDateKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return value;
}

export function getAdminAdmissionsTrend(
  students: readonly Pick<StudentRecord, "joinDate" | "accountState">[],
  referenceDate = new Date(),
): AdminAdmissionsTrendMonth[] {
  const todayKey = [
    referenceDate.getFullYear(),
    String(referenceDate.getMonth() + 1).padStart(2, "0"),
    String(referenceDate.getDate()).padStart(2, "0"),
  ].join("-");
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() - 11 + index,
      1,
    );
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      month,
      total: 0,
      statusCounts: {
        active: 0,
        invited: 0,
        suspended: 0,
      },
    };
  });
  const monthByKey = new Map(months.map((item) => [item.month, item]));

  for (const student of students) {
    const joinDate = getValidDateKey(student.joinDate);
    if (!joinDate || joinDate > todayKey) continue;

    const month = joinDate.slice(0, 7);
    const trendMonth = monthByKey.get(month);
    if (!trendMonth) continue;

    trendMonth.total += 1;
    trendMonth.statusCounts[student.accountState] += 1;
  }

  return months;
}

export { accountStates as ADMIN_ADMISSION_TREND_ACCOUNT_STATES };
