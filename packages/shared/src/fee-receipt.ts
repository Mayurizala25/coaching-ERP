export interface FeeReceiptHtmlInput {
  studentName: string;
  description: string;
  amount: string;
  paidAt: string;
  receiptReference: string;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function buildFeeReceiptHtml(input: FeeReceiptHtmlInput) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font-family:Arial,sans-serif;color:#172033;margin:32px}
main{max-width:560px;margin:0 auto;border:1px solid #d0d5dd;border-radius:12px;padding:24px}
h1{font-size:22px;margin:0 0 8px}p{color:#667085;margin:0 0 22px}
dl{margin:0}div{display:flex;justify-content:space-between;gap:16px;border-top:1px solid #e5eaf1;padding:13px 0}
dt{color:#667085}dd{font-weight:600;margin:0;text-align:right;overflow-wrap:anywhere}
</style></head><body><main>
<h1>Payment receipt</h1><p>Coaching Institute ERP</p>
<dl>
<div><dt>Student</dt><dd>${escapeHtml(input.studentName)}</dd></div>
<div><dt>Fee</dt><dd>${escapeHtml(input.description)}</dd></div>
<div><dt>Amount</dt><dd>₹${escapeHtml(input.amount)}</dd></div>
<div><dt>Receipt reference</dt><dd>${escapeHtml(input.receiptReference)}</dd></div>
<div><dt>Payment confirmed</dt><dd>${escapeHtml(new Date(input.paidAt).toLocaleDateString("en-IN"))}</dd></div>
</dl></main></body></html>`;
}
