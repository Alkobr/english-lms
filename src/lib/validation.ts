import { z } from "zod";

/**
 * Shared Zod building blocks. Error messages are translation keys under "validation.*".
 * Empty optional inputs become null so the database stores NULL, never "".
 */

const emptyToNull = (v: unknown) => (v === undefined || (typeof v === "string" && v.trim() === "") ? null : v);

export const requiredText = (max = 200) =>
  z.string({ error: "required" }).trim().min(1, { error: "required" }).max(max, { error: "tooLong" });

export const optionalText = (max = 2000) =>
  z.preprocess(
    emptyToNull,
    z.string().trim().max(max, { error: "tooLong" }).nullable(),
  ) as unknown as z.ZodType<string | null, string | null | undefined>;

export const optionalEmail = z.preprocess(
  emptyToNull,
  z.email({ error: "invalidEmail" }).nullable(),
) as unknown as z.ZodType<string | null, string | null | undefined>;

export const optionalPhone = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(40, { error: "tooLong" })
    .regex(/^[+\d][\d\s\-()]*$/, { error: "invalidPhone" })
    .nullable(),
) as unknown as z.ZodType<string | null, string | null | undefined>;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const requiredDate = z.string({ error: "required" }).regex(ISO_DATE, { error: "invalidDate" });

export const optionalDate = z.preprocess(
  emptyToNull,
  z.string().regex(ISO_DATE, { error: "invalidDate" }).nullable(),
) as unknown as z.ZodType<string | null, string | null | undefined>;

export const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : typeof v === "string" ? Number(v) : v),
    z
      .number({ error: "invalidNumber" })
      .int({ error: "invalidNumber" })
      .min(min, { error: "outOfRange" })
      .max(max, { error: "outOfRange" })
      .nullable(),
  ) as unknown as z.ZodType<number | null, number | string | null | undefined>;

export const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(emptyToNull, z.enum(values, { error: "invalid" }).nullable()) as unknown as z.ZodType<
    T[number] | null,
    T[number] | "" | null | undefined
  >;

export const uuid = z.uuid({ error: "invalid" });
export const optionalUuid = z.preprocess(emptyToNull, z.uuid({ error: "invalid" }).nullable()) as unknown as z.ZodType<
  string | null,
  string | null | undefined
>;

/** Flattens Zod issues to { "field.path": "messageKey" } (first issue per field). */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = known.has(issue.message) ? issue.message : "invalid";
  }
  return out;
}

const known = new Set([
  "required",
  "tooLong",
  "invalidEmail",
  "invalidPhone",
  "invalidDate",
  "invalidNumber",
  "outOfRange",
  "invalid",
  "endBeforeStart",
  "contactRequired",
  "codeFormat",
  "invalidTime",
  "invalidUrl",
  "pastTime",
  "pastDate",
  "invalidAmount",
  "billingDay",
  "futureDate",
  "overpay",
]);
