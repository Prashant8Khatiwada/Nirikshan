import { ImportForm } from "./form";

export default function ImportStudentsPage() {
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">Import students from CSV</h1>
      <p className="text-sm text-neutral-600">
        Columns required: <code className="rounded bg-neutral-100 px-1">name</code>,{" "}
        <code className="rounded bg-neutral-100 px-1">roll_no</code>,{" "}
        <code className="rounded bg-neutral-100 px-1">section_name</code>. Any other column is kept as
        extra info on the student. The section must already exist.
      </p>
      <ImportForm />
    </div>
  );
}
