import Link from "next/link";
import { getSections, sectionLabel } from "@/lib/data/sections";
import { listStudents } from "@/lib/data/students";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const { section } = await searchParams;
  const sectionId = section ? Number(section) : undefined;

  const [sections, allStudents] = await Promise.all([getSections(), listStudents(sectionId)]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Students</h1>
        <div className="flex gap-2">
          <Link
            href="/students/import"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100"
          >
            Import CSV
          </Link>
          <Link
            href="/students/new"
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800"
          >
            Add student
          </Link>
        </div>
      </div>

      <form className="flex items-center gap-2 text-sm">
        <label htmlFor="section" className="text-neutral-600">
          Section
        </label>
        <select
          id="section"
          name="section"
          defaultValue={sectionId ?? ""}
          className="rounded-md border border-neutral-300 px-2 py-1"
        >
          <option value="">All sections</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {sectionLabel(s)}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md border border-neutral-300 px-3 py-1 hover:bg-neutral-100">
          Filter
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2 font-medium">Roll No</th>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Section</th>
            </tr>
          </thead>
          <tbody>
            {allStudents.map((s) => (
              <tr key={s.id} className="border-t border-neutral-100 hover:bg-neutral-50">
                <td className="px-4 py-2">{s.rollNo}</td>
                <td className="px-4 py-2">
                  <Link href={`/students/${s.id}`} className="text-neutral-900 hover:underline">
                    {s.name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-neutral-600">
                  {s.sectionName} (Class {s.sectionClass})
                </td>
              </tr>
            ))}
            {allStudents.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-neutral-400">
                  No students yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
