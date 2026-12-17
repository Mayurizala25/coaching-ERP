import type { AdminDataService, FeeRecord } from "./admin-data";
import { getFeeNetAmount, getFeeOutstandingAmount, getFeePaidAmount } from "./fee-calculations";

export type StudentFeeView = Pick<
  FeeRecord,
  "id" | "description" | "amount" | "status" | "createdAt" | "paidAt"
> & {
  netAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  receiptReference: string | null;
};

export function buildStudentFees(
  service: AdminDataService,
  studentId: string,
): StudentFeeView[] {
  const student = service.students.get(studentId);
  if (student.accountState !== "active") {
    throw new Error("The Student account is not active.");
  }

  return service.fees.listForStudent(studentId).map((fee) => ({
    id: fee.id,
    description: fee.description,
    amount: fee.amount,
    status: fee.status,
    createdAt: fee.createdAt,
    paidAt: fee.paidAt,
    netAmount: getFeeNetAmount(fee),
    paidAmount: getFeePaidAmount(fee),
    outstandingAmount: getFeeOutstandingAmount(fee),
    receiptReference:
      fee.status === "paid" && fee.paidAt
        ? fee.payments.map(({ receiptNumber }) => receiptNumber).join(", ")
        : null,
  }));
}
