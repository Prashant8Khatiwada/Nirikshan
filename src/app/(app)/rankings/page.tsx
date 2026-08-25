import { redirect } from "next/navigation";
import { getSections, sectionLabel } from "@/lib/data/sections";

async function goToRankings(formData: FormData) {
  "use server";
  redirect(`/rankings/${formData.get("sectionId")}`);
}

export default async function RankingsIndexPage() {
  const sections = await getSections();

  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-xl font-semibold">Rankings</h1>
      <form action={goToRankings} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6">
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
        <button
          type="submit"
          className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          View rankings
        </button>
      </form>
    </div>
  );
}
