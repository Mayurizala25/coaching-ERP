import type { FeeRecord } from "./admin-data";

function toCents(value: string | number) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

export function getFeeNetAmount(fee: Pick<FeeRecord, "amount" | "discount">) {
  return Math.max(0, toCents(fee.amount) - toCents(fee.discount)) / 100;
}

export function getFeePaidAmount(fee: Pick<FeeRecord, "payments">) {
  return fee.payments.reduce((total, payment) => total + toCents(payment.amount), 0) / 100;
}

export function getFeeOutstandingAmount(
  fee: Pick<FeeRecord, "amount" | "discount" | "payments">,
) {
  const netCents = Math.max(0, toCents(fee.amount) - toCents(fee.discount));
  const paidCents = fee.payments.reduce(
    (total, payment) => total + toCents(payment.amount),
    0,
  );
  return Math.max(0, netCents - paidCents) / 100;
}
