"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronsUpDown } from "lucide-react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { FieldMessage } from "./fields";

type Base<T extends FieldValues> = {
  name: FieldPath<T>;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  className?: string;
  control: Control<T>;
};

export type ChoiceOption = { value: string; label: string; hint?: string; group?: string };

/** A small set of choices as one row of buttons (radio group). Clearer than a dropdown for 2–5 options. */
export function SegmentedField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  control,
  options,
}: Base<T> & { options: ChoiceOption[] }) {
  const id = `f-${name}`;
  return (
    <Field className={className} data-invalid={Boolean(error) || undefined}>
      <FieldLabel id={`${id}-label`}>
        {label}
        {required && <span aria-hidden className="text-marker">*</span>}
      </FieldLabel>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <div role="radiogroup" aria-labelledby={`${id}-label`} className="flex flex-wrap gap-1.5">
            {options.map((o) => {
              const active = String(field.value ?? "") === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => field.onChange(o.value)}
                  className={cn(
                    "flex min-h-9 flex-col items-start justify-center rounded-md border px-3 py-1.5 text-start text-sm transition-colors",
                    active
                      ? "border-primary bg-accent text-accent-foreground ring-1 ring-primary"
                      : "border-input bg-card text-foreground hover:bg-muted",
                  )}
                >
                  <span className="font-medium">{o.label}</span>
                  {o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
                </button>
              );
            })}
          </div>
        )}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldMessage id={`${id}-error`} messageKey={error} />
    </Field>
  );
}

/** Searchable picker for long lists (students, groups). Type part of a name to filter. */
export function ComboboxField<T extends FieldValues>({
  name,
  label,
  description,
  error,
  required,
  className,
  control,
  options,
  placeholder,
  onValueChange,
}: Base<T> & { options: ChoiceOption[]; placeholder: string; onValueChange?: (value: string) => void }) {
  const id = `f-${name}`;
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  const groups = [...new Set(options.map((o) => o.group ?? ""))];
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
          const selected = options.find((o) => o.value === field.value);
          return (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  id={id}
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={open}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? `${id}-error` : undefined}
                  className={cn("h-auto min-h-9 w-full justify-between gap-2 px-3 py-1.5 text-start font-normal", !selected && "text-muted-foreground")}
                >
                  <span className="min-w-0 truncate" dir="auto">
                    {selected ? selected.label : placeholder}
                    {selected?.hint && <span className="ms-2 text-xs text-muted-foreground">{selected.hint}</span>}
                  </span>
                  <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
                <Command
                  filter={(value, search) => {
                    const o = options.find((x) => x.value === value);
                    const text = `${o?.label ?? ""} ${o?.hint ?? ""}`.toLowerCase();
                    return text.includes(search.toLowerCase()) ? 1 : 0;
                  }}
                >
                  <CommandInput placeholder={t("typeToSearch")} dir="auto" />
                  <CommandList>
                    <CommandEmpty>{t("noMatches")}</CommandEmpty>
                    {groups.map((g) => (
                      <CommandGroup key={g || "all"} heading={g || undefined}>
                        {options
                          .filter((o) => (o.group ?? "") === g)
                          .map((o) => (
                            <CommandItem
                              key={o.value}
                              value={o.value}
                              onSelect={() => {
                                field.onChange(o.value);
                                onValueChange?.(o.value);
                                setOpen(false);
                              }}
                            >
                              <Check className={cn("size-4", o.value === field.value ? "opacity-100" : "opacity-0")} aria-hidden />
                              <span className="min-w-0 flex-1 truncate" dir="auto">{o.label}</span>
                              {o.hint && <span className="text-xs text-muted-foreground" dir="auto">{o.hint}</span>}
                            </CommandItem>
                          ))}
                      </CommandGroup>
                    ))}
                  </CommandList>
                </Command>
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
