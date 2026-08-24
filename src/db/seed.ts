import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { sections, settingsWeights } from "./schema";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  }
  const client = postgres(process.env.DATABASE_URL, { max: 1 });
  const db = drizzle(client);

  console.log("Seeding default sections (A, B, C — Class 9)...");
  for (const name of ["A", "B", "C"]) {
    await db
      .insert(sections)
      .values({ name, class: 9 })
      .onConflictDoNothing();
  }

  console.log("Seeding default composite weights...");
  await db
    .insert(settingsWeights)
    .values({ id: 1 })
    .onConflictDoNothing();

  console.log("Seed complete.");
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
