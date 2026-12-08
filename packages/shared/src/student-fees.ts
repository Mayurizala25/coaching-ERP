import type { AdminDataService, FeeRecord } from "./admin-data";

export type StudentFeeView = Pick<
  FeeRecord,
  "id" | "description" | "amount" | "status" | "createdAt" | "paidAt"
> & {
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
    receiptReference:
      fee.status === "paid" && fee.paidAt ? fee.id : null,
  }));
}
