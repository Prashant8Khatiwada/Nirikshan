"use server";

import { revalidatePath } from "next/cache";
import { saveAttendance } from "@/lib/actions/attendance";

export type FormState = { error: string | null; saved: boolean };
const noError: FormState = { error: null, saved: true };

export async function saveAttendanceAction(
  sectionId: number,
  date: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const entries = JSON.parse(String(formData.get("entries") ?? "[]"));
  const result = await saveAttendance(sectionId, date, entries);
  if (!result.ok) return { error: result.error, saved: false };
  revalidatePath(`/attendance/${sectionId}/${date}`);
  return noError;
}
