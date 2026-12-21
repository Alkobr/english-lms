"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { z } from "zod";
import type { ActionResult } from "@/lib/action-result";

/**
 * React Hook Form + Zod on the client, the same schema re-checked by the server action.
 * Server field errors are mapped back onto the form; other errors show as a toast.
 */
export function useActionForm<S extends z.ZodType<FieldValues, FieldValues>, R>({
  schema,
  defaultValues,
  action,
  onSuccess,
  onError,
  successMessage,
}: {
  schema: S;
  defaultValues: DefaultValues<z.input<S>>;
  action: (values: z.output<S>) => Promise<ActionResult<R>>;
  onSuccess?: (data: R | undefined) => void;
  /** Return true to suppress the default error toast. */
  onError?: (error: string) => boolean | void;
  successMessage?: string;
}) {
  const t = useTranslations("errors");
  const [pending, startTransition] = useTransition();
  const form = useForm<z.input<S>, unknown, z.output<S>>({
    resolver: zodResolver(schema as never) as never,
    defaultValues,
    mode: "onBlur",
  });

  const onSubmit = form.handleSubmit((values) =>
    new Promise<void>((resolve) => {
      startTransition(async () => {
        const result = await action(values);
        if (result.ok) {
          if (successMessage) toast.success(successMessage);
          onSuccess?.(result.data);
        } else {
          if (result.fieldErrors) {
            for (const [field, key] of Object.entries(result.fieldErrors)) {
              form.setError(field as Path<z.input<S>>, { type: "server", message: key });
            }
          }
          if (!onError?.(result.error)) toast.error(t.has(result.error) ? t(result.error) : t("generic"));
        }
        resolve();
      });
    }),
  );

  /** Translation key of a field's current error, if any. */
  const errorOf = (name: string): string | undefined => {
    const parts = name.split(".");
    let node: unknown = form.formState.errors;
    for (const p of parts) node = (node as Record<string, unknown> | undefined)?.[p];
    const message = (node as { message?: unknown } | undefined)?.message;
    return typeof message === "string" ? message : undefined;
  };

  return { form, onSubmit, pending: pending || form.formState.isSubmitting, errorOf };
}
