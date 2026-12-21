"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TextareaField, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { businessToday } from "@/lib/dates";
import { addMember, endMembership } from "./actions";
import { addMemberSchema, endMembershipSchema } from "./schemas";

/** Mohammed confirms the placement and its start date. Nothing is assigned automatically. */
export function AddMemberDialog({
  groupId,
  enrollmentId,
  studentName,
  defaultDate,
}: {
  groupId: string;
  enrollmentId: string;
  studentName: string;
  defaultDate?: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: addMemberSchema,
    defaultValues: { group_id: groupId, enrollment_id: enrollmentId, joined_on: defaultDate ?? businessToday() },
    action: addMember,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      setOpen(false);
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">{t("groups.addToGroup")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("groups.addMember")}</DialogTitle>
            <DialogDescription dir="auto">{studentName}</DialogDescription>
          </DialogHeader>
          <TextField register={form.register} name="joined_on" type="date" required label={t("groups.fields.joinedOn")} error={errorOf("joined_on")} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : t("actions.confirm")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EndMembershipDialog({ membershipId, studentName }: { membershipId: string; studentName: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: endMembershipSchema,
    defaultValues: { membership_id: membershipId, left_on: businessToday(), leave_reason: "" },
    action: endMembership,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      setOpen(false);
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">{t("groups.endMembership")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("groups.endTitle")}</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground" dir="auto">{studentName}</span>. {t("groups.endBody")}
            </DialogDescription>
          </DialogHeader>
          <TextField register={form.register} name="left_on" type="date" required label={t("groups.fields.leftOn")} error={errorOf("left_on")} />
          <TextareaField register={form.register} name="leave_reason" label={t("groups.fields.leaveReason")} error={errorOf("leave_reason")} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : t("groups.endMembership")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
