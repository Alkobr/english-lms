"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/data/confirm-button";
import { StatusBadge } from "@/components/data/status-badge";
import { SelectField, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RELATIONSHIPS } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { cn } from "@/lib/utils";
import { linkContact, makePrimaryContact, searchContacts, unlinkContact, type ContactSearchResult } from "./actions";
import { contactLinkSchema } from "./schemas";

export type ContactLink = {
  id: string;
  relationship: string;
  is_primary: boolean;
  contact: { id: string; full_name: string; phone: string | null; email: string | null; social_handle: string | null };
  otherStudents: { id: string; full_name: string }[];
};

export function ContactsCard({ studentId, links }: { studentId: string; links: ContactLink[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <section className="rounded-lg border bg-card p-5" aria-labelledby="contacts-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="contacts-heading" className="panel-title text-[15px] leading-[22px] font-semibold">{t("contacts.title")}</h2>
        <AddContactDialog studentId={studentId} hasPrimary={links.some((l) => l.is_primary)} />
      </div>
      {links.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{t("contacts.empty")}</p>
      ) : (
        <ul className="mt-3 divide-y">
          {links.map((l) => (
            <li key={l.id} className="flex flex-wrap items-start gap-3 py-3 text-sm">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span dir="auto">{l.contact.full_name}</span>
                  <span className="text-xs font-normal text-muted-foreground">{t(`enums.relationship.${l.relationship}`)}</span>
                  {l.is_primary && <StatusBadge tone="brand">{t("contacts.primary")}</StatusBadge>}
                </p>
                <p className="flex flex-wrap gap-x-3 text-muted-foreground" dir="ltr">
                  {[l.contact.phone, l.contact.email, l.contact.social_handle].filter(Boolean).map((v) => (
                    <span key={v}>{v}</span>
                  ))}
                </p>
                {l.otherStudents.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {t("contacts.sharedWith", { names: "" })}
                    {l.otherStudents.map((s, i) => (
                      <span key={s.id}>
                        {i > 0 && (locale === "ar" ? "، " : ", ")}
                        <Link href={`/students/${s.id}`} className="underline-offset-4 hover:underline" dir="auto">
                          {s.full_name}
                        </Link>
                      </span>
                    ))}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                {!l.is_primary && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const r = await makePrimaryContact(l.id);
                        if (r.ok) router.refresh();
                        else toast.error(t(`errors.${r.error}`));
                      })
                    }
                  >
                    <Star aria-hidden />
                    {t("contacts.makePrimary")}
                  </Button>
                )}
                <ConfirmButton
                  variant="ghost"
                  label={t("contacts.unlink")}
                  title={t("contacts.unlinkTitle")}
                  description={t("contacts.unlinkBody")}
                  confirmLabel={t("contacts.unlink")}
                  action={() => unlinkContact(l.id)}
                  successMessage={t("toast.removed")}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AddContactDialog({ studentId, hasPrimary }: { studentId: string; hasPrimary: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ContactSearchResult[]>([]);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: contactLinkSchema,
    defaultValues: {
      student_id: studentId,
      contact_id: null,
      full_name: "",
      phone: "",
      email: "",
      social_handle: "",
      relationship: "guardian",
      is_primary: !hasPrimary,
    },
    action: linkContact,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      setOpen(false);
      form.reset();
      setQuery("");
      setResults([]);
      router.refresh();
    },
  });
  const selectedId = form.watch("contact_id");

  useEffect(() => {
    if (mode !== "existing" || query.trim().length < 2) return;
    const id = setTimeout(async () => setResults(await searchContacts(query)), 250);
    return () => clearTimeout(id);
  }, [query, mode]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus aria-hidden />
          {t("contacts.add")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("contacts.add")}</DialogTitle>
            <DialogDescription className="sr-only">{t("contacts.title")}</DialogDescription>
          </DialogHeader>

          <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1 text-sm">
            {(["new", "existing"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => {
                  setMode(m);
                  form.setValue("contact_id", null);
                }}
                className={cn("rounded px-3 py-1.5", mode === m ? "bg-background font-medium shadow-sm" : "text-muted-foreground")}
              >
                {m === "new" ? t("contacts.modeNew") : t("contacts.modeExisting")}
              </button>
            ))}
          </div>

          {mode === "new" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField register={form.register} name="full_name" label={t("contacts.fields.fullName")} required error={errorOf("full_name")} className="sm:col-span-2" />
              <TextField register={form.register} name="phone" type="tel" label={t("students.fields.phone")} error={errorOf("phone")} />
              <TextField register={form.register} name="email" type="email" label={t("students.fields.email")} error={errorOf("email")} />
              <TextField register={form.register} name="social_handle" dir="ltr" label={t("students.fields.socialHandle")} error={errorOf("social_handle")} className="sm:col-span-2" />
            </div>
          ) : (
            <div className="space-y-2">
              <Input
                type="search"
                dir="auto"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("contacts.searchExisting")}
                aria-label={t("contacts.searchExisting")}
              />
              <ul className="max-h-56 divide-y overflow-y-auto rounded-md border" role="listbox" aria-label={t("contacts.modeExisting")}>
                {results.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted-foreground">{t("contacts.noMatches")}</li>
                ) : (
                  results.map((c) => (
                    <li key={c.id} role="option" aria-selected={selectedId === c.id}>
                      <button
                        type="button"
                        onClick={() => form.setValue("contact_id", c.id)}
                        className={cn("w-full px-3 py-2 text-start text-sm hover:bg-muted", selectedId === c.id && "bg-accent")}
                      >
                        <span className="font-medium" dir="auto">{c.full_name}</span>
                        {c.phone && <span className="ms-2 text-muted-foreground" dir="ltr">{c.phone}</span>}
                        {c.sharedWith.length > 0 && (
                          <span className="block text-xs text-muted-foreground">{t("contacts.sharedWith", { names: c.sharedWith.join(locale === "ar" ? "، " : ", ") })}</span>
                        )}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField control={form.control} name="relationship" label={t("contacts.fields.relationship")} required options={enumOptions(t, "relationship", RELATIONSHIPS)} />
            <div className="flex items-center gap-2 pt-6">
              <Checkbox
                id="is_primary"
                checked={form.watch("is_primary")}
                onCheckedChange={(v) => form.setValue("is_primary", v === true)}
              />
              <Label htmlFor="is_primary">{t("contacts.fields.isPrimary")}</Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit" disabled={pending || (mode === "existing" && !selectedId)}>
              {pending ? t("actions.saving") : t("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
