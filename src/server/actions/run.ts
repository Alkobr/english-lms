import "server-only";
import type { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { fieldErrorsFrom } from "@/lib/validation";
import { requireStaff, type CurrentStaff } from "@/server/auth/session";

/**
 * Every mutating server action goes through here:
 * 1. re-checks the session and staff access on the server,
 * 2. re-validates input with the same Zod schema the form used,
 * 3. runs the business logic.
 */
export async function runAction<S extends z.ZodType, R>(
  schema: S,
  input: unknown,
  handler: (data: z.output<S>, staff: CurrentStaff) => Promise<ActionResult<R>>,
): Promise<ActionResult<R>> {
  const staff = await requireStaff();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("invalidInput", fieldErrorsFrom(parsed.error));
  return handler(parsed.data, staff);
}
