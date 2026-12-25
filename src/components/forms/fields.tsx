"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { CalendarDays, Clock, X } from "lucide-react";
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
  minDate,
}: BaseProps<T> & {
  control: Control<T>;
  /** Show month and year dropdowns over this range (for birth dates). */
  yearRange?: [number, number];
  /** Earliest date that can be picked (YYYY-MM-DD). */
  minDate?: string;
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
                  disabled={minDate ? { before: isoToDate(minDate) } : undefined}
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

const HOURS = Array.from({ length: 24 - 6 }, (_, i) => 6 + i);
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Time of day as "HH:MM" (24-hour, Western digits). A grid of quarter hours, one row per hour, in a
 * popover: quicker to scan than a long list, and the same in both languages. Times before
 * `minTime` (for example, earlier today) are shown but cannot be picked.
 */
export function TimeField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  control,
  minTime,
  takenBy,
}: BaseProps<T> & {
  control: Control<T>;
  minTime?: string;
  /** Who already has this start time (at the chosen length), so it can't be picked. */
  takenBy?: (time: string) => string | undefined;
}) {
  const id = `f-${name}`;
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
          const value = typeof field.value === "string" ? field.value.slice(0, 5) : "";
          const tooEarly = Boolean(value && minTime && value < minTime);
          return (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  id={id}
                  type="button"
                  variant="outline"
                  className={cn("h-9 w-full justify-start gap-2 px-3 font-normal tabular-nums sm:w-36", !value && "text-muted-foreground")}
                  aria-invalid={Boolean(error) || tooEarly || undefined}
                  aria-describedby={error ? `${id}-error` : undefined}
                >
                  <Clock aria-hidden className="text-muted-foreground" />
                  <span dir="ltr">{value || tc("pickTime")}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <div
                  className="max-h-80 overflow-y-auto p-2"
                  dir="ltr"
                  role="listbox"
                  aria-label={label}
                  ref={(el) => {
                    const target = el?.querySelector<HTMLElement>('[aria-selected="true"], button:not(:disabled)');
                    target?.scrollIntoView({ block: "center" });
                  }}
                >
                  {HOURS.map((h) => (
                    <div key={h} className="flex items-center gap-1 py-0.5">
                      <span className="w-8 shrink-0 text-end text-[11px] text-muted-foreground tabular-nums">{pad(h)}</span>
                      {[0, 15, 30, 45].map((m) => {
                        const t = `${pad(h)}:${pad(m)}`;
                        const selected = t === value;
                        const past = Boolean(minTime && t < minTime);
                        const owner = past ? undefined : takenBy?.(t);
                        const disabled = past || Boolean(owner);
                        return (
                          <button
                            key={t}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            disabled={disabled}
                            title={owner ? tc("takenBy", { who: owner }) : undefined}
                            aria-label={owner ? `${t} · ${tc("takenBy", { who: owner })}` : undefined}
                            onClick={() => {
                              field.onChange(t);
                              setOpen(false);
                            }}
                            className={cn(
                              "h-8 w-14 rounded-md text-sm tabular-nums transition-colors hover:bg-accent disabled:opacity-30",
                              past && "disabled:pointer-events-none",
                              owner && "cursor-not-allowed bg-danger-soft text-danger line-through decoration-1 opacity-70 hover:bg-danger-soft",
                              selected && "bg-primary text-primary-foreground hover:bg-primary",
                            )}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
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
