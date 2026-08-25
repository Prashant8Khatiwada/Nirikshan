import { getSubjectsWithChapters } from "@/lib/data/catalog";
import { getSections, sectionLabel } from "@/lib/data/sections";
import { NewSessionForm } from "./form";

export default async function NewSessionPage() {
  const [subjects, sections] = await Promise.all([getSubjectsWithChapters(), getSections()]);

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-semibold">New session</h1>
      {subjects.length === 0 ? (
        <p className="text-sm text-neutral-600">
          Create a subject and at least one chapter first, under Subjects.
        </p>
      ) : (
        <NewSessionForm
          subjects={subjects.map((s) => ({
            id: s.id,
            name: s.name,
            chapters: s.chapters.map((c) => ({ id: c.id, name: c.name })),
          }))}
          sections={sections.map((s) => ({ id: s.id, label: sectionLabel(s) }))}
        />
      )}
    </div>
  );
}
