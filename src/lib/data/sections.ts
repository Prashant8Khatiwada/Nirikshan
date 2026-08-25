import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { sections } from "@/db/schema";

export async function getSections() {
  return db.select().from(sections).orderBy(asc(sections.class), asc(sections.name));
}

export function sectionLabel(section: { name: string; class: number }) {
  return `${section.name} (Class ${section.class})`;
}
