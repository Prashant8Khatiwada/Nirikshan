import { getSections, sectionLabel } from "@/lib/data/sections";
import { NewStudentForm } from "./form";

export default async function NewStudentPage() {
  const sections = await getSections();
  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-semibold">Add student</h1>
      <NewStudentForm sections={sections.map((s) => ({ id: s.id, label: sectionLabel(s) }))} />
    </div>
  );
}
