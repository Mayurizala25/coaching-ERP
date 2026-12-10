import { redirect } from "next/navigation";

export default function NewInquiryPage(): never {
  redirect("/admin/inquiries");
}
