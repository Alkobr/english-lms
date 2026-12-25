"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { CalendarDays, X } from "lucide-react";
import { format } from "date-fns";
import { ar as arLocale, enGB } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Locale } from "@/i18n/config";
import { dateToIso, formatDate, isoToDate } from "@/lib/dates";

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
        dir={dir ?? (type === "email" || type === "tel" || type === "url" ? "ltr" : type === "number" || type === "date" ? undefined : "auto")}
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
            value={field.value !== null && field.value !== undefined && field.value !== "" ? String(field.value) : allowEmpty ? NONE : ""}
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
        <h2 className="text-[22px] leading-7 font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="grid gap-x-4 gap-y-5 rounded-lg border bg-card p-5 shadow-[0_1px_0_oklch(0_0_0/0.03)] sm:grid-cols-2">{children}</div>
    </section>
  );
}


/**
 * Date field with a calendar that speaks the user's language and direction (Western digits).
 * Stores "YYYY-MM-DD". Replaces the browser date input, whose format follows the OS, not the app.
 */
export function DateField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  control,
  yearRange,
}: BaseProps<T> & {
  control: Control<T>;
  /** Show month and year dropdowns over this range (for birth dates). */
  yearRange?: [number, number];
}) {
  const id = `f-${name}`;
  const locale = useLocale();
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);
  return (
    <Field className={className} data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span aria-hidden className="text-marker">*</span>}
      </FieldLabel>
      <Controller
        control={control}
        name={name}
        render={({ field }) => {
          const value = typeof field.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(field.value) ? field.value : null;
          return (
            <Popover open={open} onOpenChange={setOpen}>
              <div className="flex w-full items-center gap-1 sm:w-56">
                <PopoverTrigger asChild>
                  <Button
                    id={id}
                    type="button"
                    variant="outline"
                    className={cn("h-9 flex-1 justify-start gap-2 px-3 font-normal tabular-nums", !value && "text-muted-foreground")}
                    aria-invalid={Boolean(error) || undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    onBlur={field.onBlur}
                  >
                    <CalendarDays aria-hidden className="text-muted-foreground" />
                    {value ? formatDate(value, locale as Locale, "long") : tc("pickDate")}
                  </Button>
                </PopoverTrigger>
                {value && !required && (
                  <Button type="button" variant="ghost" size="icon" className="size-9" aria-label={tc("clearDate")} onClick={() => field.onChange("")}>
                    <X aria-hidden />
                  </Button>
                )}
              </div>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  dir={locale === "ar" ? "rtl" : "ltr"}
                  locale={locale === "ar" ? arLocale : enGB}
                  numerals="latn"
                  formatters={locale === "ar" ? { formatWeekdayName: (d) => format(d, "EEEEE", { locale: arLocale }) } : undefined}
                  selected={value ? isoToDate(value) : undefined}
                  defaultMonth={value ? isoToDate(value) : yearRange ? new Date(yearRange[1] - 10, 0, 1) : undefined}
                  captionLayout={yearRange ? "dropdown" : "label"}
                  startMonth={yearRange ? new Date(yearRange[0], 0) : undefined}
                  endMonth={yearRange ? new Date(yearRange[1], 11) : undefined}
                  onSelect={(d) => {
                    if (d) field.onChange(dateToIso(d));
                    setOpen(false);
                  }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
          );
        }}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldMessage id={`${id}-error`} messageKey={error} />
    </Field>
  );
}

const QUARTER_HOURS = Array.from({ length: (24 - 6) * 4 }, (_, i) => {
  const minutes = 6 * 60 + i * 15;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

/**
 * Time of day as "HH:MM" (24-hour, Western digits), picked from quarter hours. A list instead of the
 * browser time input, whose 12/24-hour format and direction follow the OS rather than the app.
 */
export function TimeField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  control,
}: BaseProps<T> & { control: Control<T> }) {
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
        render={({ field }) => {
          const value = typeof field.value === "string" ? field.value.slice(0, 5) : "";
          const options = value && !QUARTER_HOURS.includes(value) ? [...QUARTER_HOURS, value].sort() : QUARTER_HOURS;
          return (
            <Select value={value} onValueChange={field.onChange}>
              <SelectTrigger
                id={id}
                dir="ltr"
                className="w-full tabular-nums sm:w-32"
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onBlur={field.onBlur}
              >
                <SelectValue placeholder="--:--" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {options.map((o) => (
                  <SelectItem key={o} value={o} className="tabular-nums">
                    {o}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        }}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldMessage id={`${id}-error`} messageKey={error} />
    </Field>
  );
}
