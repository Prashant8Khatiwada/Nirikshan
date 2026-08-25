"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { addSession, addAssessment, saveWrittenScores, saveVerbalScores } from "@/lib/actions/sessions";

export type FormState = { error: string | null };
const noError: FormState = { error: null };

export async function createSessionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await addSession({
    subjectId: formData.get("subjectId"),
    chapterId: formData.get("chapterId"),
    sectionId: formData.get("sectionId"),
    date: formData.get("date"),
  });
  if (!result.ok) return { error: result.error };
  redirect(`/sessions/${result.id}`);
}

export async function createAssessmentAction(
  sessionId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const type = formData.get("type");

  const input =
    type === "written"
      ? { sessionId, type: "written" as const, maxMarks: formData.get("maxMarks") }
      : {
          sessionId,
          type: "verbal" as const,
          criteria: JSON.parse(String(formData.get("criteria") ?? "[]")),
        };

  const result = await addAssessment(input);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/sessions/${sessionId}`);
  return noError;
}

export async function saveWrittenScoresAction(
  assessmentId: number,
  sessionId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const entries = JSON.parse(String(formData.get("entries") ?? "[]"));
  const result = await saveWrittenScores(assessmentId, entries);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/sessions/${sessionId}`);
  return noError;
}

export async function saveVerbalScoresAction(
  assessmentId: number,
  sessionId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const entries = JSON.parse(String(formData.get("entries") ?? "[]"));
  const result = await saveVerbalScores(assessmentId, entries);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/sessions/${sessionId}`);
  return noError;
}
