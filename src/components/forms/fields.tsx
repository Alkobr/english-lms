"use client";

import { Controller, type Control, type FieldPath, type FieldValues, type UseFormRegister } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Shows a translated validation message (keys under "validation.*"). */
export function FieldMessage({ id, messageKey }: { id: string; messageKey?: string }) {
  const t = useTranslations("validation");
  if (!messageKey) return null;
  return (
    <p id={id} role="alert" className="text-sm text-danger">
      {t.has(messageKey) ? t(messageKey) : t("invalid")}
    </p>
  );
}

type BaseProps<T extends FieldValues> = {
  name: FieldPath<T>;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  className?: string;
};

export function TextField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  register,
  type = "text",
  dir,
  autoComplete,
  inputMode,
  placeholder,
}: BaseProps<T> & {
  register: UseFormRegister<T>;
  type?: "text" | "email" | "tel" | "date" | "number" | "url";
  dir?: "ltr" | "rtl" | "auto";
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
}) {
  const id = `f-${name}`;
  return (
    <Field className={className} data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span aria-hidden className="text-marker">*</span>}
      </FieldLabel>
      <Input
        id={id}
        type={type}
        dir={dir ?? (type === "email" || type === "tel" || type === "url" ? "ltr" : "auto")}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-required={required || undefined}
        className={cn(type === "date" && "w-full sm:w-48")}
        {...register(name)}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldMessage id={`${id}-error`} messageKey={error} />
    </Field>
  );
}

export function TextareaField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  register,
  rows = 3,
}: BaseProps<T> & { register: UseFormRegister<T>; rows?: number }) {
  const id = `f-${name}`;
  return (
    <Field className={className} data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span aria-hidden className="text-marker">*</span>}
      </FieldLabel>
      <Textarea
        id={id}
        dir="auto"
        rows={rows}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...register(name)}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldMessage id={`${id}-error`} messageKey={error} />
    </Field>
  );
}

export type Option = { value: string; label: string };

const NONE = "__none__";

export function SelectField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  control,
  options,
  placeholder,
  allowEmpty,
  emptyLabel,
}: BaseProps<T> & {
  control: Control<T>;
  options: Option[];
  placeholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
}) {
  const id = `f-${name}`;
  return (
    <Field className={className} data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span aria-hidden className="text-marker">*</span>}
      </FieldLabel>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select
            value={field.value ? String(field.value) : allowEmpty ? NONE : ""}
            onValueChange={(v) => field.onChange(v === NONE ? null : v)}
          >
            <SelectTrigger
              id={id}
              className="w-full"
              aria-invalid={Boolean(error) || undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onBlur={field.onBlur}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {allowEmpty && <SelectItem value={NONE}>{emptyLabel ?? "—"}</SelectItem>}
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldMessage id={`${id}-error`} messageKey={error} />
    </Field>
  );
}

/** A form section: the heading sits beside its fields on wide screens and above them on phones. */
export function FormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t pt-6 first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] md:gap-8">
      <div className="space-y-1">
        <h2 className="text-xl leading-tight font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="grid gap-x-4 gap-y-5 rounded-lg border bg-card p-5 shadow-[0_1px_0_oklch(0_0_0/0.03)] sm:grid-cols-2">{children}</div>
    </section>
  );
}
