import { notFound } from "next/navigation";

import TeacherWorkspace from "../../../components/teacher/TeacherWorkspace";
import { getTeacherModule } from "../../../lib/teacher-modules";

export default async function TeacherModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: slug } = await params;
  const module = getTeacherModule(slug);
  if (!module) notFound();

  return <TeacherWorkspace module={module} />;
}
