"use client";

import { useParams } from "next/navigation";

import AdminCreateRecord from "../../../../../components/admin/AdminCreateRecord";

export default function EditStudentPage() {
  const { recordId } = useParams<{ recordId: string }>();
  return <AdminCreateRecord kind="student" recordId={recordId} />;
}
