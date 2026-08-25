import { getSections, sectionLabel } from "@/lib/data/sections";
import { redirect } from "next/navigation";

async function goToAttendance(formData: FormData) {
  "use server";
  const sectionId = formData.get("sectionId");
  const date = formData.get("date") || new Date().toISOString().slice(0, 10);
  redirect(`/attendance/${sectionId}/${date}`);
}

export default async function AttendanceIndexPage() {
  const sections = await getSections();

  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-xl font-semibold">Attendance</h1>
      <form action={goToAttendance} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6">
        <div className="space-y-1">
          <label htmlFor="sectionId" className="block text-sm font-medium text-neutral-700">
            Section
          </label>
          <select
            id="sectionId"
            name="sectionId"
            required
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          >
            <option value="">Select a section</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {sectionLabel(s)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="date" className="block text-sm font-medium text-neutral-700">
            Date
          </label>
          <input
            id="date"
            name="date"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Go
        </button>
      </form>
    </div>
  );
}
