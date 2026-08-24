import "server-only";
import bcrypt from "bcryptjs";

export async function verifyCredentials(username: string, password: string): Promise<boolean> {
  const expectedUsername = process.env.TEACHER_USERNAME;
  const expectedHash = process.env.TEACHER_PASSWORD_HASH;

  if (!expectedUsername || !expectedHash) {
    throw new Error("TEACHER_USERNAME / TEACHER_PASSWORD_HASH are not set. See .env.example.");
  }

  if (username !== expectedUsername) {
    // Still run a bcrypt compare against the real hash so username enumeration
    // isn't distinguishable from a wrong password by response timing.
    await bcrypt.compare(password, expectedHash);
    return false;
  }

  return bcrypt.compare(password, expectedHash);
}
