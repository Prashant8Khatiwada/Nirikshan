"use client";

import { useActionState } from "react";
import { importStudentsAction, type ImportStudentsState } from "../actions";

const initialState: ImportStudentsState = { results: null, error: null };

export function ImportForm() {
  const [state, formAction, pending] = useActionState(importStudentsAction, initialState);

  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-3 rounded-lg border border-neutral-200 bg-white p-6">
        <input
          type="file"
          name="file"
          accept=".csv,text/csv"
          required
          className="block w-full text-sm"
        />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {pending ? "Importing..." : "Import"}
        </button>
      </form>

      {state.results && (
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-4 py-2 font-medium">Row</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody>
              {state.results.map((r) => (
                <tr key={r.row} className="border-t border-neutral-100">
                  <td className="px-4 py-2">{r.row}</td>
                  <td className={`px-4 py-2 ${r.ok ? "text-green-700" : "text-red-600"}`}>
                    {r.ok ? "Added" : "Failed"}
                  </td>
                  <td className="px-4 py-2 text-neutral-600">{r.ok ? r.name : r.error}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
