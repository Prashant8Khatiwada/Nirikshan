"use client";

import { useActionState, useState } from "react";
import { createAssessmentAction, type FormState } from "../actions";

const initialState: FormState = { error: null };

export function AddAssessmentForm({ sessionId }: { sessionId: number }) {
  const boundAction = createAssessmentAction.bind(null, sessionId);
  const [state, formAction, pending] = useActionState(boundAction, initialState);
  const [type, setType] = useState<"written" | "verbal">("written");
  const [criteria, setCriteria] = useState([{ label: "", maxPoints: "" }]);

  return (
    <form action={formAction} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4">
      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-1">
          <input
            type="radio"
            name="type"
            value="written"
            checked={type === "written"}
            onChange={() => setType("written")}
          />
          Written
        </label>
        <label className="flex items-center gap-1">
          <input
            type="radio"
            name="type"
            value="verbal"
            checked={type === "verbal"}
            onChange={() => setType("verbal")}
          />
          Verbal (checklist)
        </label>
      </div>

      {type === "written" ? (
        <div className="space-y-1">
          <label htmlFor="maxMarks" className="block text-sm font-medium text-neutral-700">
            Max marks
          </label>
          <input
            id="maxMarks"
            name="maxMarks"
            type="number"
            min="1"
            step="0.5"
            required
            className="w-32 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <span className="block text-sm font-medium text-neutral-700">Checklist items</span>
          {criteria.map((c, i) => (
            <div key={i} className="flex gap-2">
              <input
                placeholder="Label (e.g. Explains clearly)"
                value={c.label}
                onChange={(e) => {
                  const next = [...criteria];
                  next[i] = { ...next[i], label: e.target.value };
                  setCriteria(next);
                }}
                className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Max points"
                type="number"
                min="1"
                step="1"
                value={c.maxPoints}
                onChange={(e) => {
                  const next = [...criteria];
                  next[i] = { ...next[i], maxPoints: e.target.value };
                  setCriteria(next);
                }}
                className="w-28 rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
              {criteria.length > 1 && (
                <button
                  type="button"
                  onClick={() => setCriteria(criteria.filter((_, idx) => idx !== i))}
                  className="text-sm text-neutral-400 hover:text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setCriteria([...criteria, { label: "", maxPoints: "" }])}
            className="text-sm text-neutral-600 hover:underline"
          >
            + Add item
          </button>
          <input
            type="hidden"
            name="criteria"
            value={JSON.stringify(
              criteria
                .filter((c) => c.label && c.maxPoints)
                .map((c) => ({ label: c.label, maxPoints: Number(c.maxPoints) })),
            )}
          />
        </div>
      )}

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Adding..." : "Add assessment"}
      </button>
    </form>
  );
}
